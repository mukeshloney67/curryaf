/**
 * The admin panel's server side: content editing with validation, safe deletes, lesson steps
 * that must point at real items, roles, payments, messages, AI settings and the overview.
 */
import { db, freshDb, learner, pool, rejects, t } from "./helpers";
import assert from "node:assert/strict";
import { after, before, describe, test } from "node:test";
import { eq } from "drizzle-orm";
import { createItem, deleteItem, getItem, getLesson, listItems, listUnits, updateItem, updateLesson, updateUnit } from "../src/server/admin/content";
import { overview } from "../src/server/admin/overview";
import { listLearners, listMessages, listOrders, setHandled, setRole } from "../src/server/admin/people";
import { aiPage, saveAI } from "../src/server/admin/ai";
import { recentLog } from "../src/server/admin/log";
import { aiSettings, DEFAULT_SETTINGS } from "../src/server/ai";
import { contentBundle } from "../src/server/learn/content";
import { setSaved } from "../src/server/learn/account";
import type { Viewer } from "../src/server/http";

before(freshDb);
after(() => pool.end());

/** An admin, as requireAdmin would hand one over. */
async function admin() {
  const l = await learner({ name: "Ada Admin" });
  await db.update(t.user).set({ role: "admin" }).where(eq(t.user.id, l.user.id));
  return { ...l, isAdmin: true } as Viewer;
}

const word = { word: "gobsmacked", ipa: "/ˈɡɒbsmækt/", meaning: "Utterly astonished.", example: "I was gobsmacked by the price.", set: "Feelings" };

describe("library items", () => {
  test("a new item is validated, gets a readable id, and shows to learners at once", async () => {
    const a = await admin();
    const before = (await contentBundle()).words.length;
    const it = await createItem(a, { type: "word", accent: "uk", data: word, plus: false, published: true });
    assert.equal(it.id, "word:gobsmacked");
    assert.equal(it.title, "gobsmacked");
    assert.equal((await contentBundle()).words.length, before + 1, "the cache is cleared");
    const again = await createItem(a, { type: "word", accent: "uk", data: word, plus: false, published: true });
    assert.equal(again.id, "word:gobsmacked-2", "a clash gets a number, never overwrites");
  });

  test("bad data is refused with the fields named", async () => {
    const a = await admin();
    await assert.rejects(createItem(a, { type: "word", accent: "uk", data: { ...word, meaning: "" }, plus: false, published: true }), /meaning/);
    await rejects(() => createItem(a, { type: "word", accent: null, data: word, plus: false, published: true }), 422, "invalid");
    await assert.rejects(
      createItem(a, { type: "grammar", accent: null, data: { topic: "x", prompt: "y ___", options: ["a", "b"], answer: 5, why: "z" }, plus: false, published: true }),
      /answer/,
    );
  });

  test("updates keep the type, and unpublishing hides an item from learners", async () => {
    const a = await admin();
    const it = await createItem(a, { type: "word", accent: "us", data: { ...word, word: "bummed", meaning: "Disappointed." }, plus: false, published: true });
    await rejects(() => updateItem(a, it.id, { type: "phrase", accent: "us", data: it.data, plus: false, published: true }), 422, "invalid");
    await updateItem(a, it.id, { type: "word", accent: "us", data: it.data, plus: false, published: false });
    assert.ok(!(await contentBundle()).words.some((w) => w.id === it.id));
    assert.equal((await listItems({ type: "word", q: "bummed", status: "draft", page: 1 })).total, 1);
  });

  test("items in a lesson or a learner's history can't be deleted, unused ones can", async () => {
    const a = await admin();
    await rejects(() => deleteItem(a, "word:knackered"), 409, "in_use");
    const it = await createItem(a, { type: "word", accent: "uk", data: { ...word, word: "chuffed to bits" }, plus: false, published: true });
    const l = await learner();
    await setSaved(l.user.id, it.id, true);
    await rejects(() => deleteItem(a, it.id), 409, "in_use");
    const spare = await createItem(a, { type: "word", accent: "uk", data: { ...word, word: "spare word" }, plus: false, published: true });
    assert.deepEqual(await deleteItem(a, spare.id), { deleted: true });
    await rejects(() => getItem(spare.id), 404);
  });
});

describe("units and lessons", () => {
  test("lessons save only with valid steps that point at real items", async () => {
    const a = await admin();
    const units = await listUnits("uk");
    assert.equal(units.length, 5);
    const id = units[0].lessons[0].id;
    const l = await getLesson(id);
    const base = { title: l.title, kind: l.kind, summary: "Hello", learn: ["One"], minutes: 5, aura: 20, plus: false, published: true };
    await rejects(() => updateLesson(a, id, { ...base, steps: [{ t: "intro" }, { t: "card", item: "word:does-not-exist" }] }), 422, "invalid");
    await rejects(() => updateLesson(a, id, { ...base, steps: [{ t: "intro" }, { t: "choice", prompt: "Pick", options: ["a"], answer: 0, why: "" }] }), 422, "invalid");
    const saved = await updateLesson(a, id, { ...base, steps: [{ t: "intro" }, { t: "card", item: "word:knackered" }, { t: "speak", text: "I'm knackered", meaning: "Very tired" }] });
    assert.equal(saved.steps.length, 3);
    assert.equal(saved.summary, "Hello");
    assert.deepEqual(saved.refs.map((r) => r.id), ["word:knackered"]);
  });

  test("units can be renamed", async () => {
    const a = await admin();
    const [u] = await listUnits("au");
    const out = await updateUnit(a, u.id, { title: "G'day basics", blurb: u.blurb, published: true });
    assert.equal(out.title, "G'day basics");
  });
});

describe("people, payments and messages", () => {
  test("learners can be searched and made admin, but you can't demote yourself", async () => {
    const a = await admin();
    const l = await learner({ name: "Zed Searchable" });
    const found = await listLearners({ q: "Searchable", filter: "all", page: 1 });
    assert.equal(found.total, 1);
    assert.equal(found.learners[0].handle, l.learner.handle);
    await setRole(a, l.user.id, "admin");
    assert.equal((await listLearners({ filter: "admins", page: 1 })).learners.some((x) => x.id === l.user.id), true);
    await rejects(() => setRole(a, a.user.id, "student"), 409, "self");
  });

  test("orders list with totals in rupees", async () => {
    const l = await learner();
    await db.insert(t.orders).values({ id: "order_test_1", userId: l.user.id, product: "pro_month", amount: 19900, status: "paid", paidAt: new Date() });
    const o = await listOrders({ status: "paid", page: 1 });
    assert.equal(o.orders[0].rupees, 199);
    assert.equal(o.orders[0].product, "Plus, 1 month");
    assert.ok(o.totals.revenue >= 199);
  });

  test("contact messages can be marked handled", async () => {
    const a = await admin();
    const [m] = await db.insert(t.contactMessages).values({ name: "Priya", contact: "priya@example.com", topic: "A question", message: "How do leagues work?" }).returning();
    assert.equal((await listMessages({ open: "open" })).messages.some((x) => x.id === m.id), true);
    await setHandled(a, m.id, true);
    assert.equal((await listMessages({ open: "open" })).messages.some((x) => x.id === m.id), false);
  });
});

describe("AI settings and the overview", () => {
  test("settings from older versions are ignored, new ones saved", async () => {
    await db.insert(t.settings).values({ key: "ai", value: { mix: 50, model: "opus", cap: 999 } }).onConflictDoNothing();
    const s = await aiSettings();
    assert.equal(s.cap, 999, "a known key carries over");
    assert.equal("mix" in s, false, "an old key is dropped");
    const a = await admin();
    const out = await saveAI(a, { ...DEFAULT_SETTINGS, conversations: false, cap: 2500 });
    assert.equal(out.settings.conversations, false);
    assert.equal((await aiPage()).settings.cap, 2500);
  });

  test("the overview adds up and the log records admin changes", async () => {
    const o = await overview();
    assert.ok(o.kpis.learners > 0);
    assert.equal(o.series.length, 30);
    assert.ok(o.funnel.signed >= o.funnel.onboarded);
    const log = await recentLog(50);
    assert.ok(log.some((x) => x.text.includes("gobsmacked")));
  });
});
