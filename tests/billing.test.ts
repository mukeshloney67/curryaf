/**
 * Payments: the server sets the price, only a real, full, captured payment opens a plan, a plan
 * opens once however many times it's reported, and more time stacks on top instead of overlapping.
 */
import { db, freshDb, pool, rejects, student, t } from "./helpers";
import assert from "node:assert/strict";
import { createHmac } from "node:crypto";
import { after, before, describe, test } from "node:test";
import { eq } from "drizzle-orm";
import { currentPlan, unlocks } from "../src/server/plans";
import { createOrder, verifyPayment, webhook } from "../src/server/services/billing";
import { startMock } from "../src/server/services/mocks";
import { addDays, istDay } from "../src/server/time";

/* ── A stand-in for Razorpay's API: tests decide how each payment looks ── */

type FakePayment = { order_id: string; amount: number; currency: string; status: string; method: string };
const razorpay = { orders: new Map<string, number>(), payments: new Map<string, FakePayment>(), captured: [] as string[] };
let seq = 0;
const realFetch = globalThis.fetch;

function fakeRazorpay(input: RequestInfo | URL, init?: RequestInit) {
  const url = new URL(String(input));
  assert.equal(url.host, "api.razorpay.com", "only Razorpay is called");
  const reply = (status: number, body: unknown) => Promise.resolve(Response.json(body, { status }));
  const path = url.pathname.replace(/^\/v1/, "");
  if (path === "/orders" && init?.method === "POST") {
    const body = JSON.parse(String(init.body)) as { amount: number; currency: string };
    const id = `order_test_${++seq}`;
    razorpay.orders.set(id, body.amount);
    return reply(200, { id, amount: body.amount, currency: body.currency });
  }
  const m = path.match(/^\/payments\/([^/]+)(\/capture)?$/);
  const p = m && razorpay.payments.get(decodeURIComponent(m[1]));
  if (!m || !p) return reply(404, { error: { description: "not found" } });
  if (m[2]) {
    p.status = "captured";
    razorpay.captured.push(m[1]);
  }
  return reply(200, { id: m[1], ...p });
}

/** A payment as Razorpay would hold it, for the whole order amount unless changed. */
function payment(orderId: string, over: Partial<FakePayment> = {}) {
  const id = `pay_test_${++seq}`;
  razorpay.payments.set(id, { order_id: orderId, amount: razorpay.orders.get(orderId)!, currency: "INR", status: "captured", method: "upi", ...over });
  return id;
}

/** What Razorpay's checkout hands the browser, correctly signed with the key secret. */
const signed = (orderId: string, paymentId: string) => ({
  razorpay_order_id: orderId, razorpay_payment_id: paymentId,
  razorpay_signature: createHmac("sha256", "test_key_secret").update(`${orderId}|${paymentId}`).digest("hex"),
});

/** A webhook call, signed with the webhook secret. */
function hook(event: string, orderId: string, paymentId: string, amount = razorpay.orders.get(orderId)!) {
  const raw = JSON.stringify({ event, payload: { payment: { entity: { id: paymentId, order_id: orderId, amount, status: "captured", method: "card" } } } });
  return webhook(raw, createHmac("sha256", "test_webhook_secret").update(raw).digest("hex"));
}

const memberships = async (userId: string) => db.select().from(t.memberships).where(eq(t.memberships.userId, userId)).orderBy(t.memberships.startsAt);
const inDays = (n: number) => addDays(istDay(), n);

before(async () => {
  await freshDb();
  globalThis.fetch = fakeRazorpay as typeof fetch;
});
after(async () => {
  globalThis.fetch = realFetch;
  await pool.end();
});

describe("checkout", () => {
  test("the price comes from the server", async () => {
    const s = await student();
    const o = await createOrder(s, { product: "pro_month" });
    assert.equal(o.amount, 9900, "₹99 in paise, from PRICE_PRO_MONTH");
    const [row] = await db.select().from(t.orders).where(eq(t.orders.id, o.orderId));
    assert.equal(row.amount, 9900);
    assert.equal(row.status, "created");
  });

  test("an exam pack needs an exam from the list", async () => {
    const s = await student();
    await rejects(() => createOrder(s, { product: "pack" }), 400);
    await rejects(() => createOrder(s, { product: "pack", exam: "Made-up Exam" }), 400);
    await rejects(() => createOrder(s, { product: "pack", exam: "Other" }), 400);
    assert.equal((await createOrder(s, { product: "pack", exam: "Patwari" })).amount, 29900);
  });

  test("a forged signature opens nothing", async () => {
    const s = await student();
    const o = await createOrder(s, { product: "pro_month" });
    const pay = payment(o.orderId);
    await rejects(() => verifyPayment(s, { ...signed(o.orderId, pay), razorpay_signature: "0".repeat(64) }), 400, "bad_signature");
    assert.equal((await currentPlan(s.user.id)).tier, "free");
  });

  test("a payment for less than the order, or for another order, opens nothing", async () => {
    const s = await student();
    const o = await createOrder(s, { product: "pro_year" });
    const short = payment(o.orderId, { amount: 100 });
    await rejects(() => verifyPayment(s, signed(o.orderId, short)), 400, "payment_mismatch");
    const other = await createOrder(s, { product: "pro_month" });
    const elsewhere = payment(other.orderId);
    await rejects(() => verifyPayment(s, signed(o.orderId, elsewhere)), 400, "payment_mismatch");
    assert.equal((await currentPlan(s.user.id)).tier, "free");
  });

  test("a payment that hasn't gone through opens nothing", async () => {
    const s = await student();
    const o = await createOrder(s, { product: "pro_month" });
    await rejects(() => verifyPayment(s, signed(o.orderId, payment(o.orderId, { status: "failed" }))), 402, "not_captured");
    assert.equal((await currentPlan(s.user.id)).tier, "free");
  });

  test("someone else's order can't be claimed", async () => {
    const [buyer, other] = [await student(), await student()];
    const o = await createOrder(buyer, { product: "pro_month" });
    await rejects(() => verifyPayment(other, signed(o.orderId, payment(o.orderId))), 404);
    assert.equal((await currentPlan(other.user.id)).tier, "free");
  });
});

describe("opening the plan", () => {
  test("a paid month opens Pro for 30 days, once, however many times it's reported", async () => {
    const s = await student();
    const o = await createOrder(s, { product: "pro_month" });
    const pay = payment(o.orderId);
    const first = await verifyPayment(s, signed(o.orderId, pay));
    assert.deepEqual([first.plan.tier, first.plan.until], ["pro", inDays(30)]);
    // The webhook and a second browser report change nothing.
    await hook("payment.captured", o.orderId, pay);
    await hook("order.paid", o.orderId, pay);
    await verifyPayment(s, signed(o.orderId, pay));
    assert.equal((await memberships(s.user.id)).length, 1);
    assert.equal((await currentPlan(s.user.id)).until, inDays(30));
  });

  test("an authorised payment is captured before the plan opens", async () => {
    const s = await student();
    const o = await createOrder(s, { product: "pro_month" });
    const pay = payment(o.orderId, { status: "authorized" });
    const { plan } = await verifyPayment(s, signed(o.orderId, pay));
    assert.ok(razorpay.captured.includes(pay), "captured with Razorpay");
    assert.equal(plan.tier, "pro");
  });

  test("the webhook alone opens the plan when the tab was closed", async () => {
    const s = await student();
    const o = await createOrder(s, { product: "pro_month" });
    await hook("payment.captured", o.orderId, payment(o.orderId));
    assert.equal((await currentPlan(s.user.id)).tier, "pro");
  });

  test("a webhook for a manual-capture payment captures it, then opens the plan", async () => {
    const s = await student();
    const o = await createOrder(s, { product: "pro_month" });
    const pay = payment(o.orderId, { status: "authorized" });
    await hook("payment.authorized", o.orderId, pay);
    assert.ok(razorpay.captured.includes(pay));
    assert.equal((await currentPlan(s.user.id)).tier, "pro");
  });

  test("a webhook with a bad signature, or for the wrong amount, opens nothing", async () => {
    const s = await student();
    const o = await createOrder(s, { product: "pro_month" });
    const pay = payment(o.orderId);
    const raw = JSON.stringify({ event: "payment.captured", payload: { payment: { entity: { id: pay, order_id: o.orderId, amount: 9900 } } } });
    await rejects(() => webhook(raw, "f".repeat(64)), 400, "bad_signature");
    await rejects(() => webhook(raw, null), 400, "bad_signature");
    await hook("payment.captured", o.orderId, pay, 100);
    assert.equal((await currentPlan(s.user.id)).tier, "free");
  });
});

describe("more time", () => {
  test("paying again before Pro ends adds the time on top", async () => {
    const s = await student();
    for (const product of ["pro_month", "pro_month"] as const) {
      const o = await createOrder(s, { product });
      await verifyPayment(s, signed(o.orderId, payment(o.orderId)));
    }
    const [a, b] = await memberships(s.user.id);
    assert.equal(b.startsAt.getTime(), a.endsAt.getTime(), "the second month starts when the first ends");
    const plan = await currentPlan(s.user.id);
    assert.equal(plan.until, inDays(60), "the plan shows the whole run");
    assert.equal(plan.since, istDay());
  });

  test("payments landing at the same moment still stack", async () => {
    const s = await student();
    const orders = [];
    for (let i = 0; i < 4; i++) orders.push(await createOrder(s, { product: "pro_month" }));
    // Razorpay's webhooks for each order arrive together.
    await Promise.all(orders.map((o) => hook("payment.captured", o.orderId, payment(o.orderId))));
    const runs = await memberships(s.user.id);
    assert.equal(runs.length, 4);
    for (let i = 1; i < runs.length; i++) assert.equal(runs[i].startsAt.getTime(), runs[i - 1].endsAt.getTime(), `month ${i + 1} follows month ${i}`);
    assert.equal((await currentPlan(s.user.id)).until, inDays(120));
  });

  test("packs for two exams both unlock, and more time on one stacks on that one", async () => {
    const s = await student();
    const buy = async (exam: string) => {
      const o = await createOrder(s, { product: "pack", exam });
      return (await verifyPayment(s, signed(o.orderId, payment(o.orderId)))).plan;
    };
    await buy("Patwari");
    await buy("Naib Tehsildar");
    const plan = await buy("Patwari");
    assert.ok(unlocks(plan, "Patwari") && unlocks(plan, "Naib Tehsildar"), "both exams open");
    assert.ok(!unlocks(plan, "Junior Assistant"), "other exams stay locked");
    assert.deepEqual(
      plan.packs?.map((p) => [p.exam, p.until]),
      [["Patwari", inDays(364)], ["Naib Tehsildar", inDays(182)]],
      "the second Patwari pack starts when the first ends",
    );
    await rejects(() => startMock(s, "junior-assistant-full-01"), 402, "plan_required");
  });

  test("the payments list shows paid orders only, in rupees", async () => {
    const s = await student();
    const paid = await createOrder(s, { product: "pro_year" });
    await verifyPayment(s, signed(paid.orderId, payment(paid.orderId)));
    await createOrder(s, { product: "pro_month" }); // opened, never paid
    const { payments } = await import("../src/server/services/billing");
    const list = await payments(s);
    assert.equal(list.length, 1);
    assert.deepEqual([list[0].product, list[0].amount], ["pro_year", 799]);
  });
});
