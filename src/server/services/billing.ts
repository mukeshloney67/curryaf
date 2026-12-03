/**
 * Razorpay checkout. The server creates the order (so the price can't be changed in the
 * browser), checks Razorpay's signature on the payment, and only then opens the plan.
 * A webhook does the same, so a closed browser tab can't lose a paid plan.
 */
import { createHmac, timingSafeEqual } from "node:crypto";
import { and, desc, eq, gt, isNull, sql } from "drizzle-orm";
import { z } from "zod";
import { db } from "../db";
import { exams, memberships, orders } from "../db/schema";
import { fail, type Student } from "../http";
import { currentPlan, DURATION_DAYS, prices, type Product } from "../plans";

export const razorpayReady = () => !!(process.env.RAZORPAY_KEY_ID && process.env.RAZORPAY_KEY_SECRET);

export const orderInput = z.object({
  product: z.enum(["pro_month", "pro_year", "pack"]),
  exam: z.string().min(1).max(40).optional(),
});

const LABEL: Record<Product, string> = { pro_month: "CurryAF Pro · 1 month", pro_year: "CurryAF Pro · 1 year", pack: "Exam pack" };

async function razorpay<T>(path: string, body?: unknown): Promise<T> {
  const auth = Buffer.from(`${process.env.RAZORPAY_KEY_ID}:${process.env.RAZORPAY_KEY_SECRET}`).toString("base64");
  const res = await fetch(`https://api.razorpay.com/v1${path}`, {
    method: body === undefined ? "GET" : "POST",
    headers: { authorization: `Basic ${auth}`, ...(body === undefined ? {} : { "content-type": "application/json" }) },
    body: body === undefined ? undefined : JSON.stringify(body),
    signal: AbortSignal.timeout(15_000),
  }).catch(() => fail(502, "The payment service didn't respond. Try again in a minute.", "payment_provider"));
  const json = (await res.json().catch(() => ({}))) as T & { error?: { description?: string } };
  if (!res.ok) {
    console.error("Razorpay error", res.status, json.error?.description);
    fail(502, "The payment service didn't respond properly. Try again in a minute.", "payment_provider");
  }
  return json;
}

/** Step 1: a Razorpay order for the chosen plan, at the server's price. */
export async function createOrder(s: Student, input: z.infer<typeof orderInput>) {
  if (!razorpayReady()) fail(503, "Payments aren't switched on yet.", "payments_off");
  const rupees = prices()[input.product];
  if (!rupees) fail(503, "Prices aren't set yet, so checkout is closed.", "no_price");
  let exam: string | null = null;
  if (input.product === "pack") {
    if (!input.exam) fail(400, "Pick the exam for your pack.");
    const [e] = await db.select().from(exams).where(eq(exams.name, input.exam!));
    if (!e || e.name === "Other") fail(400, "Pick an exam from the list.");
    exam = e!.name;
  }
  const amount = rupees! * 100;
  const order = await razorpay<{ id: string; amount: number; currency: string }>("/orders", {
    amount, currency: "INR", receipt: `u_${s.user.id.slice(0, 20)}_${Date.now()}`.slice(0, 40),
    notes: { userId: s.user.id, product: input.product, exam: exam ?? "" },
  });
  await db.insert(orders).values({ id: order.id, userId: s.user.id, product: input.product, exam, amount, currency: "INR" });
  return {
    orderId: order.id, amount, currency: "INR", keyId: process.env.RAZORPAY_KEY_ID!,
    name: "CurryAF", description: exam ? `${exam} pack` : LABEL[input.product],
    prefill: { contact: s.user.phoneNumber ?? undefined, name: s.user.name },
  };
}

const sign = (payload: string, secret: string) => createHmac("sha256", secret).update(payload).digest("hex");

function sameHex(a: string, b: string) {
  const x = Buffer.from(a, "hex");
  const y = Buffer.from(b, "hex");
  return x.length === y.length && x.length > 0 && timingSafeEqual(x, y);
}

/** Opens the plan for a paid order. Safe to call twice (browser and webhook): the second does nothing. */
async function activate(orderId: string, paymentId: string, method: string | null) {
  return db.transaction(async (tx) => {
    const [o] = await tx.select().from(orders).where(eq(orders.id, orderId)).for("update");
    if (!o) fail(404, "We don't know that order.", "not_found");
    if (o!.status === "paid" || !o!.userId) return o!;
    // One activation at a time per student, so two payments landing together still stack.
    await tx.execute(sql`select pg_advisory_xact_lock(hashtext(${o!.userId}))`);
    const product = o!.product as Product;
    const tier = product === "pack" ? "pack" : "pro";
    // Paying again before the plan ends extends it instead of overlapping. Packs extend per exam.
    const [running] = await tx.select().from(memberships)
      .where(and(
        eq(memberships.userId, o!.userId), eq(memberships.tier, tier), gt(memberships.endsAt, new Date()),
        tier === "pack" ? (o!.exam ? eq(memberships.exam, o!.exam) : isNull(memberships.exam)) : undefined,
      ))
      .orderBy(desc(memberships.endsAt)).limit(1);
    const startsAt = running ? running.endsAt : new Date();
    const endsAt = new Date(startsAt.getTime() + DURATION_DAYS[product] * 86400_000);
    await tx.insert(memberships).values({
      userId: o!.userId, tier, billing: product === "pro_year" ? "year" : product === "pro_month" ? "month" : "exam",
      exam: o!.exam, startsAt, endsAt, orderId: o!.id,
    }).onConflictDoNothing();
    const [paid] = await tx.update(orders).set({ status: "paid", paymentId, method, paidAt: new Date() }).where(eq(orders.id, o!.id)).returning();
    return paid;
  });
}

type RazorpayPayment = { id: string; order_id: string | null; amount: number; currency: string; status: string; method?: string };

/**
 * Makes sure the money is really in: the payment belongs to this order, for the full amount, and is
 * captured. An authorised-but-uncaptured payment (manual capture in the dashboard) is captured here.
 */
async function settle(orderId: string, amount: number, paymentId: string) {
  const pay = await razorpay<RazorpayPayment>(`/payments/${encodeURIComponent(paymentId)}`);
  if (pay.order_id !== orderId || pay.amount !== amount || pay.currency !== "INR") {
    fail(400, "That payment doesn't match this order. If money left your account, contact us and we'll sort it.", "payment_mismatch");
  }
  if (pay.status === "authorized") {
    const captured = await razorpay<RazorpayPayment>(`/payments/${encodeURIComponent(paymentId)}/capture`, { amount, currency: "INR" });
    return captured.method ?? pay.method ?? null;
  }
  if (pay.status !== "captured") fail(402, "The payment hasn't gone through. Nothing was charged; try again.", "not_captured");
  return pay.method ?? null;
}

export const verifyInput = z.object({
  razorpay_order_id: z.string().min(1).max(64),
  razorpay_payment_id: z.string().min(1).max(64),
  razorpay_signature: z.string().regex(/^[a-f0-9]{64}$/),
});

/** Step 2: the browser reports a payment; we check Razorpay's signature before believing it. */
export async function verifyPayment(s: Student, input: z.infer<typeof verifyInput>) {
  if (!razorpayReady()) fail(503, "Payments aren't switched on yet.", "payments_off");
  const expected = sign(`${input.razorpay_order_id}|${input.razorpay_payment_id}`, process.env.RAZORPAY_KEY_SECRET!);
  if (!sameHex(expected, input.razorpay_signature)) fail(400, "That payment couldn't be verified. If money left your account, contact us and we'll sort it.", "bad_signature");
  const [o] = await db.select().from(orders).where(and(eq(orders.id, input.razorpay_order_id), eq(orders.userId, s.user.id)));
  if (!o) fail(404, "We don't know that order.", "not_found");
  if (o!.status !== "paid") {
    const method = await settle(o!.id, o!.amount, input.razorpay_payment_id);
    await activate(o!.id, input.razorpay_payment_id, method);
  }
  return { plan: await currentPlan(s.user.id) };
}

type WebhookBody = {
  event?: string;
  payload?: { payment?: { entity?: { id?: string; order_id?: string; amount?: number; status?: string; method?: string } } };
};

/** Razorpay's server tells us about payments directly. Signed with the webhook secret. */
export async function webhook(raw: string, signature: string | null) {
  const secret = process.env.RAZORPAY_WEBHOOK_SECRET;
  if (!secret) fail(503, "Webhook secret not set.", "payments_off");
  if (!signature || !sameHex(sign(raw, secret!), signature)) fail(400, "Bad signature.", "bad_signature");
  const body = JSON.parse(raw) as WebhookBody;
  const p = body.payload?.payment?.entity;
  if (!p?.order_id || !p.id) return { ignored: true };
  const [o] = await db.select().from(orders).where(eq(orders.id, p.order_id));
  if (!o) return { ignored: true };
  if (body.event === "payment.failed") {
    if (o.status === "created") await db.update(orders).set({ status: "failed" }).where(eq(orders.id, o.id));
    return { ok: true };
  }
  if ((body.event === "payment.captured" || body.event === "order.paid") && p.amount === o.amount) {
    await activate(o.id, p.id, p.method ?? null);
  } else if (body.event === "payment.authorized" && p.amount === o.amount && o.status !== "paid") {
    // Manual capture: take the money now, then open the plan (the browser may never come back).
    const method = await settle(o.id, o.amount, p.id);
    await activate(o.id, p.id, method);
  }
  return { ok: true };
}

/** The student's payments, newest first, for the plan tab. */
export async function payments(s: Student) {
  const rows = await db.select().from(orders).where(and(eq(orders.userId, s.user.id), eq(orders.status, "paid"))).orderBy(desc(orders.paidAt));
  return rows.map((o) => ({ id: o.id, product: o.product, exam: o.exam, amount: o.amount / 100, method: o.method, paidAt: o.paidAt?.toISOString() ?? null }));
}
