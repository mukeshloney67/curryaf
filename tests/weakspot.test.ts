/**
 * Weak spot mocks: the clock starts when the student presses start, a mock left running is marked
 * with what was saved (not zeroed), cooked mocks nobody starts are cleared, and answers stay hidden
 * until the paper is over.
 */
import { answerKey, backdate, db, freshDb, pool, rejects, student, t, wrong } from "./helpers";
import assert from "node:assert/strict";
import { after, before, describe, test } from "node:test";
import { eq, sql } from "drizzle-orm";
import { pyqSearch } from "../src/server/services/mocks";
import { startQuiz } from "../src/server/services/quiz";
import { beginWeakSpot, builder, getWeakSpot, pickAnswer, startWeakSpot, submitWeakSpot } from "../src/server/services/weakspot";

before(freshDb);
after(() => pool.end());

type Config = Parameters<typeof startWeakSpot>[1];
const exam: Config = { topic: "Dogra rulers and their treaties", subject: "jk", n: 10, heat: "exam", neg: true, reveal: "end" };

/** Cooks a mock (clock not started yet). */
async function cook(s: Awaited<ReturnType<typeof student>>, cfg: Config = exam) {
  const cooked = await startWeakSpot(s, cfg);
  assert.ok(!cooked.finished, "a new mock isn't finished");
  return cooked;
}

/** Cooks a mock and starts its clock. */
async function begun(s: Awaited<ReturnType<typeof student>>, cfg: Config = exam) {
  const cooked = await cook(s, cfg);
  const view = await beginWeakSpot(s, cooked.id);
  assert.ok(!view.finished && view.begun);
  return { id: cooked.id, view, key: await answerKey(view.questions.map((q) => q.id)) };
}

describe("cooking and starting", () => {
  test("a cooked mock waits, with no clock and no questions sent, until it's started", async () => {
    const s = await student();
    const cooked = await cook(s);
    assert.ok(!cooked.finished && !cooked.begun);
    assert.equal(cooked.questions.length, 0, "questions stay on the server");
    const [row] = await db.select().from(t.attempts).where(eq(t.attempts.id, cooked.id));
    assert.equal(row.deadlineAt, null);
    await rejects(() => pickAnswer(s, cooked.id, { idx: 0, pick: "a" }), 409, "not_started");
    await rejects(() => submitWeakSpot(s, cooked.id), 409, "not_started");
    assert.equal((await builder(s)).open?.id, cooked.id, "the builder offers to carry on");

    const first = await beginWeakSpot(s, cooked.id);
    const second = await beginWeakSpot(s, cooked.id);
    assert.ok(!first.finished && first.begun && !second.finished && second.begun);
    assert.equal(first.questions.length, 10);
    assert.equal(first.durationSec, 10 * 60, "10 questions get 10 minutes");
    assert.ok(Math.abs((second.secondsLeft ?? 0) - (first.secondsLeft ?? 0)) <= 1, "starting twice doesn't reset the clock");
  });

  test("a cooked mock nobody starts for a day is cleared", async () => {
    const s = await student();
    const cooked = await cook(s, { ...exam, n: 5 });
    await db.execute(sql`update attempts set started_at = now() - interval '25 hours' where id = ${cooked.id}`);
    const b = await builder(s);
    assert.equal(b.open, null);
    await rejects(() => getWeakSpot(s, cooked.id), 404);
  });

  test("other students can't see or touch it", async () => {
    const [owner, other] = [await student(), await student()];
    const cooked = await cook(owner, { ...exam, n: 5 });
    await rejects(() => getWeakSpot(other, cooked.id), 404);
    await rejects(() => beginWeakSpot(other, cooked.id), 404);
    await rejects(() => pickAnswer(other, cooked.id, { idx: 0, pick: "a" }), 404);
  });
});

describe("marking", () => {
  test("exam mode: answers can change until submit, and two submits mark once", async () => {
    const s = await student();
    const { id, key } = await begun(s);
    for (let i = 0; i < 4; i++) await pickAnswer(s, id, { idx: i, pick: key[i] });
    await pickAnswer(s, id, { idx: 4, pick: wrong(key[4]) });
    await pickAnswer(s, id, { idx: 5, pick: wrong(key[5]) });
    await pickAnswer(s, id, { idx: 5, pick: key[5] });
    const mid = await getWeakSpot(s, id);
    assert.ok(!mid.finished && mid.begun);
    assert.deepEqual(mid.revealed, {}, "no answers shown mid-paper in exam mode");

    const [a, b] = await Promise.all([submitWeakSpot(s, id), submitWeakSpot(s, id)]);
    assert.deepEqual([a.right, a.wrong, a.skipped, a.score], [5, 1, 4, 4.75]);
    assert.equal(b.score, a.score);
    assert.equal(a.aura, 24);
    await rejects(() => pickAnswer(s, id, { idx: 7, pick: "a" }), 409, "finished");
  });

  test("learn mode: the first pick is final and comes back with the answer", async () => {
    const s = await student();
    const { id, key } = await begun(s, { ...exam, n: 5, reveal: "each", neg: false });
    const r = await pickAnswer(s, id, { idx: 0, pick: wrong(key[0]) });
    assert.equal((r as { correct: string }).correct, key[0]);
    await rejects(() => pickAnswer(s, id, { idx: 0, pick: key[0] }), 409, "answered");
  });

  test("a mock left running is marked with what was saved when its time is up", async () => {
    const s = await student();
    const { id, key } = await begun(s, { ...exam, n: 5 });
    await pickAnswer(s, id, { idx: 0, pick: key[0] });
    await pickAnswer(s, id, { idx: 1, pick: wrong(key[1]) });
    await backdate(id, 6); // a 5-minute mock, plus the grace period
    await rejects(() => pickAnswer(s, id, { idx: 2, pick: key[2] }), 409, "time_up");
    const later = await getWeakSpot(s, id);
    assert.ok(later.finished);
    assert.deepEqual([later.report.right, later.report.wrong, later.report.timeUp], [1, 1, true]);
    assert.ok(later.report.seconds <= 5 * 60);
  });

  test("starting a practice set also settles weak spot mocks properly, not as all-skipped", async () => {
    const s = await student();
    const { id, key } = await begun(s, { ...exam, n: 5 });
    await pickAnswer(s, id, { idx: 0, pick: key[0] });
    await backdate(id, 6);
    await startQuiz(s, { mode: "practice", set: "jk" });
    const [row] = await db.select().from(t.attempts).where(eq(t.attempts.id, id));
    assert.ok(row.finishedAt);
    assert.equal(row.right, 1);
  });

  test("the report compares with the last run on the same topic", async () => {
    const s = await student();
    const one = await begun(s, { ...exam, n: 10 });
    for (let i = 0; i < 6; i++) await pickAnswer(s, one.id, { idx: i, pick: one.key[i] });
    const first = await submitWeakSpot(s, one.id);
    assert.equal(first.before, null);
    const two = await begun(s, { ...exam, n: 5, topic: "DOGRA RULERS AND THEIR TREATIES" });
    const second = await submitWeakSpot(s, two.id);
    assert.equal(second.before, 60, "60% last time, matched without caring about case");
  });
});

describe("answers stay hidden mid-paper", () => {
  test("past-paper search holds back the answer of a question on the student's running paper", async () => {
    const s = await student();
    const { id, view } = await begun(s, { ...exam, n: 5 });
    const q = view.questions[0];
    // Make it a past-paper question, so search can find it.
    await db.update(t.questions).set({ source: "pyq", exam: "Patwari", year: "2023" }).where(eq(t.questions.id, q.id));
    const word = q.text.split(/[^A-Za-z]+/).sort((a, b) => b.length - a.length)[0];
    const find = async () => (await pyqSearch(s, word)).hits.find((h) => h.id === q.id);

    const during = await find();
    assert.ok(during, `search finds it by "${word}"`);
    assert.equal(during.locked, false);
    assert.equal(during.answer, null, "no answer while the paper runs");
    const other = await student();
    assert.ok((await pyqSearch(other, word)).hits.find((h) => h.id === q.id)?.answer, "other students still see it");

    await submitWeakSpot(s, id);
    assert.ok((await find())?.answer, "the answer shows once the paper is in");
  });
});
