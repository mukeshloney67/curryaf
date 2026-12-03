/**
 * The exam hall: answers save as they're picked, a paper is marked once however it's handed in,
 * the clock is enforced, ranks and aura come from first sittings, and the free plan's limits hold.
 */
import { answerKey, backdate, db, freshDb, pool, rejects, student, t, wrong } from "./helpers";
import assert from "node:assert/strict";
import { after, before, describe, test } from "node:test";
import { and, eq } from "drizzle-orm";
import { listMocks, report, saveAnswer, startMock, submitMock } from "../src/server/services/mocks";

before(freshDb);
after(() => pool.end());

/** Sits `mockId` and answers: the first `right` correctly, the next `bad` wrongly, the rest skipped. */
async function sit(s: Awaited<ReturnType<typeof student>>, mockId: string, right: number, bad = 0) {
  const paper = await startMock(s, mockId);
  const key = await answerKey(paper.questions.map((q) => q.id));
  for (let i = 0; i < right + bad; i++) {
    await saveAnswer(s, paper.attemptId, { n: i + 1, pick: i < right ? key[i] : wrong(key[i]) });
  }
  return { paper, key, report: await submitMock(s, paper.attemptId) };
}

describe("a sitting", () => {
  test("answers are saved, can change, and are marked +1 / −0.25", async () => {
    const s = await student();
    const paper = await startMock(s, "patwari-full-01");
    const key = await answerKey(paper.questions.map((q) => q.id));
    await saveAnswer(s, paper.attemptId, { n: 1, pick: key[0] });
    await saveAnswer(s, paper.attemptId, { n: 2, pick: wrong(key[1]) });
    await saveAnswer(s, paper.attemptId, { n: 3, pick: wrong(key[2]) });
    await saveAnswer(s, paper.attemptId, { n: 3, pick: key[2] }); // changed their mind
    await saveAnswer(s, paper.attemptId, { n: 4, pick: key[3] });
    await saveAnswer(s, paper.attemptId, { n: 4, pick: null }); // cleared it
    // Coming back mid-paper shows the same answers.
    const again = await startMock(s, "patwari-full-01");
    assert.equal(again.attemptId, paper.attemptId, "carries on the open sitting");
    assert.deepEqual(again.answers, { 1: key[0], 2: wrong(key[1]), 3: key[2] });

    const r = await submitMock(s, paper.attemptId);
    assert.deepEqual([r.right, r.wrong, r.skipped, r.score], [2, 1, paper.questions.length - 3, 1.75]);
    assert.equal(r.aura, 9, "5 aura per mark, rounded");
    assert.deepEqual(r.rows.slice(0, 4).map((x) => x.status), ["ok", "bad", "ok", "skip"]);
  });

  test("two submits at the same moment mark the paper once", async () => {
    const s = await student();
    const paper = await startMock(s, "patwari-full-01");
    const key = await answerKey(paper.questions.map((q) => q.id));
    for (let i = 0; i < 5; i++) await saveAnswer(s, paper.attemptId, { n: i + 1, pick: key[i] });
    const before = await db.select({ answered: t.questions.answered }).from(t.questions).where(eq(t.questions.id, paper.questions[0].id));
    const [a, b] = await Promise.all([submitMock(s, paper.attemptId), submitMock(s, paper.attemptId)]);
    assert.deepEqual([a.score, b.score, a.aura, b.aura], [5, 5, 25, 25]);
    const [after] = await db.select({ answered: t.questions.answered }).from(t.questions).where(eq(t.questions.id, paper.questions[0].id));
    assert.equal(after.answered, before[0].answered + 1, "question stats counted once");
    await rejects(() => saveAnswer(s, paper.attemptId, { n: 6, pick: "a" }), 409, "finished");
  });

  test("after the bell nothing more is saved, and the paper is marked as it stood", async () => {
    const s = await student();
    const paper = await startMock(s, "patwari-full-01");
    const key = await answerKey(paper.questions.map((q) => q.id));
    await saveAnswer(s, paper.attemptId, { n: 1, pick: key[0] });
    await saveAnswer(s, paper.attemptId, { n: 2, pick: key[1] });
    await backdate(paper.attemptId, 41); // a 40-minute paper, plus the grace period
    await rejects(() => saveAnswer(s, paper.attemptId, { n: 3, pick: key[2] }), 409, "time_up");
    await listMocks(s); // any visit to the mock list collects abandoned papers
    const r = await report(s, paper.attemptId);
    assert.deepEqual([r.right, r.timeUp], [2, true]);
    assert.ok(r.seconds <= 40 * 60, "time used stops at the bell");
  });

  test("someone else's sitting can't be read or written", async () => {
    const [owner, other] = [await student(), await student()];
    const paper = await startMock(owner, "patwari-full-01");
    await rejects(() => saveAnswer(other, paper.attemptId, { n: 1, pick: "a" }), 404);
    await rejects(() => submitMock(other, paper.attemptId), 404);
    await rejects(() => report(other, paper.attemptId), 404);
    await rejects(() => report(owner, "not-a-uuid"), 404);
  });
});

describe("ranks and aura", () => {
  test("ranks count other students' first sittings, and retakes earn no aura", async () => {
    const [zoya, bilal] = [await student({ name: "Zoya" }), await student({ name: "Bilal" })];
    const first = await sit(zoya, "naib-tehsildar-full-01", 5);
    assert.deepEqual([first.report.first, first.report.rank], [true, { rank: 1, of: 1 }]);
    assert.equal(first.report.aura, 25);

    const retake = await sit(zoya, "naib-tehsildar-full-01", 20);
    assert.equal(retake.report.first, false);
    assert.equal(retake.report.aura, 0, "a retake from memory pays nothing");
    assert.deepEqual(retake.report.rank, { rank: 1, of: 1 }, "her own first sitting isn't counted against her");

    const b = await sit(bilal, "naib-tehsildar-full-01", 7);
    assert.deepEqual(b.report.rank, { rank: 1, of: 2 }, "Bilal's 7 beats Zoya's first-try 5, not her retake's 20");
    const zoyaNow = await report(zoya, first.paper.attemptId);
    assert.deepEqual(zoyaNow.rank, { rank: 2, of: 2 });

    const [{ aura }] = await db.select({ aura: t.attempts.aura }).from(t.attempts).where(eq(t.attempts.id, retake.paper.attemptId));
    assert.equal(aura, 0, "nothing reaches the league");
  });
});

describe("the free plan", () => {
  test("one full mock a month; retaking the same one doesn't use another", async () => {
    const s = await student();
    await sit(s, "patwari-full-01", 3);
    await sit(s, "patwari-full-01", 4);
    await rejects(() => startMock(s, "patwari-full-02"), 402, "plan_limit");
    const list = await listMocks(s);
    const states = Object.fromEntries(list.mocks.map((m) => [m.id, m.state]));
    assert.equal(states["patwari-full-01"], "done");
    assert.equal(states["patwari-full-02"], "limit");
  });

  test("Pro mocks stay locked", async () => {
    const s = await student();
    await rejects(() => startMock(s, "junior-assistant-full-01"), 402, "plan_required");
    const n = await db.$count(t.attempts, and(eq(t.attempts.userId, s.user.id), eq(t.attempts.kind, "mock")));
    assert.equal(n, 0);
  });

  test("an unknown mock is a 404", async () => {
    const s = await student();
    await rejects(() => startMock(s, "no-such-mock"), 404);
  });
});
