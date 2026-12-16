/**
 * The learning loop: onboarding, the journey and its locks, finishing lessons, practice and
 * speaking, revision by spaced repetition, daily challenges, badges, the weekly league,
 * conversations (scripted, as no AI is connected in tests), and the account.
 */
import { db, freshDb, learner, pool, reload, rejects, t } from "./helpers";
import assert from "node:assert/strict";
import { after, before, describe, test } from "node:test";
import { and, eq, sql } from "drizzle-orm";
import { me, onboard, setSaved, savedList, unlinkGoogle, updateLearner } from "../src/server/learn/account";
import { practiceSession, recordSpeech } from "../src/server/learn/activity";
import { auraTotal } from "../src/server/learn/aura";
import { listBadges } from "../src/server/learn/badges";
import { finishConversation, startConversation, takeTurn } from "../src/server/learn/conversation";
import { completeTask, daily } from "../src/server/learn/daily";
import { journey } from "../src/server/learn/journey";
import { joinLeague, leagueView } from "../src/server/learn/league";
import { completeLesson, lessonDetail } from "../src/server/learn/lessons";
import { homePage, progressPage } from "../src/server/learn/pages";
import { grade, INTERVALS, revision } from "../src/server/learn/review";
import { streakOf } from "../src/server/learn/stats";
import type { LessonStep } from "../src/server/db/schema";
import type { Viewer } from "../src/server/http";
import { addDays, istDay, weekStart } from "../src/server/time";

before(freshDb);
after(() => pool.end());

/** Answers every graded step of a lesson: right, or wrong at the given step indexes. */
async function play(l: Awaited<ReturnType<typeof learner>>, id: string, wrongAt: number[] = []) {
  const d = await lessonDetail(l, id);
  const steps = d.steps as LessonStep[];
  const results = steps.map((s, i) => ({ s, i })).filter(({ s }) => s.t !== "intro" && s.t !== "card").map(({ i }) => ({ step: i, correct: !wrongAt.includes(i) }));
  return completeLesson(l, id, { results, seconds: 240 });
}

describe("onboarding and the journey", () => {
  test("onboarding makes a learner once, with a handle and the joining bonus", async () => {
    const l = await learner({ name: "Maya Rao" });
    assert.equal(l.learner.handle, "maya.rao");
    assert.equal(await auraTotal(l.user.id), 50);
    // Running it again only updates the answers.
    await onboard(l, { accent: "us", exploreAll: true, goal: "work", level: "beginner", minutes: 15 });
    const again = await reload(l);
    assert.deepEqual([again.learner.accent, again.learner.dailyMinutes, again.learner.handle], ["us", 15, "maya.rao"]);
    assert.equal(await auraTotal(l.user.id), 50, "the bonus is paid once");
    const twin = await learner({ name: "Maya Rao" });
    assert.notEqual(twin.learner.handle, "maya.rao", "handles are unique");
  });

  test("a beginner starts at the first lesson; the next three are open; the rest locked", async () => {
    const l = await learner({ accent: "uk", level: "beginner" });
    const j = await journey(l, "uk");
    const all = j.units.flatMap((u) => u.lessons);
    assert.equal(j.current?.id, "uk-1-1");
    assert.deepEqual(all.slice(0, 5).map((x) => x.status), ["current", "next", "next", "next", "locked"]);
    assert.equal((await lessonDetail(l, "uk-1-5")).access, "locked");
    assert.equal((await lessonDetail(l, "uk-1-5")).steps.length, 0, "a locked lesson's steps aren't sent");
  });

  test("an advanced learner starts in the last unit, with earlier units open to dip into", async () => {
    const l = await learner({ accent: "au", level: "advanced" });
    const j = await journey(l, "au");
    assert.equal(j.current?.id, "au-5-1");
    assert.equal((await lessonDetail(l, "au-1-1")).access, "open");
    assert.equal((await lessonDetail(l, "au-5-6")).access, "locked");
  });

  test("Plus lessons need Plus", async () => {
    const l = await learner({ accent: "uk", level: "advanced" });
    const plus = (await journey(l, "uk")).units.flatMap((u) => u.lessons).find((x) => x.plus)!;
    assert.ok(plus, "there are Plus lessons");
    await db.update(t.lessons).set({ plus: true }).where(eq(t.lessons.id, "uk-5-1"));
    assert.equal((await lessonDetail(l, "uk-5-1")).access, "plus");
    await rejects(() => completeLesson(l, "uk-5-1", { results: [], seconds: 10 }), 402, "plus_needed");
    await db.update(t.lessons).set({ plus: false }).where(eq(t.lessons.id, "uk-5-1"));
  });

  test("every seeded lesson has steps that point at real items", async () => {
    const lessons = await db.select().from(t.lessons);
    const items = new Set((await db.select({ id: t.items.id }).from(t.items)).map((r) => r.id));
    assert.equal(lessons.length, 150);
    for (const l of lessons) {
      const steps = l.steps as LessonStep[];
      assert.ok(steps.length >= 3, `${l.id} has steps`);
      for (const s of steps) {
        const refs = "items" in s ? s.items : "item" in s && s.item ? [s.item] : [];
        for (const r of refs) assert.ok(items.has(r), `${l.id} → ${r} exists`);
        if ("options" in s) assert.ok(s.answer >= 0 && s.answer < s.options.length, `${l.id}: the answer is one of the options`);
      }
    }
  });
});

describe("finishing lessons", () => {
  test("first finish pays the lesson's aura (plus a perfect bonus), moves the journey on and counts the day", async () => {
    const l = await learner();
    const d = await lessonDetail(l, "uk-1-1");
    const before = await auraTotal(l.user.id);
    const out = await play(l, "uk-1-1");
    assert.equal(out.first, true);
    assert.equal(out.stars, 3);
    assert.equal(out.aura, d.lesson.aura + 10);
    assert.equal(await auraTotal(l.user.id), before + d.lesson.aura + 10);
    assert.equal(out.streak, 1);
    assert.ok(out.badges.some((b) => b.id === "first-words"), "first lesson badge");
    const j = await journey(l, "uk");
    assert.equal(j.current?.id, "uk-1-2");
    assert.equal(j.units[0].lessons[0].status, "done");
    assert.ok(out.learned.length > 0, "words from the lesson count as learned");
  });

  test("a replay the same day pays a little, once", async () => {
    const l = await learner();
    await play(l, "uk-1-1");
    const second = await play(l, "uk-1-1");
    const third = await play(l, "uk-1-1");
    assert.deepEqual([second.first, second.aura, third.aura], [false, 5, 0]);
    const [p] = await db.select().from(t.lessonProgress).where(and(eq(t.lessonProgress.userId, l.user.id), eq(t.lessonProgress.lessonId, "uk-1-1")));
    assert.equal(p.completions, 3);
  });

  test("mistakes go into revision, due tomorrow", async () => {
    const l = await learner();
    const d = await lessonDetail(l, "uk-1-1");
    const steps = d.steps as LessonStep[];
    const wrongAt = steps.map((s, i) => ({ s, i })).filter(({ s }) => s.t === "choice" || s.t === "match").map(({ i }) => i);
    const out = await play(l, "uk-1-1", wrongAt);
    assert.ok(out.stars < 3);
    const rows = await db.select().from(t.reviews).where(eq(t.reviews.userId, l.user.id));
    assert.ok(rows.length > 0, "wrong items are queued");
    assert.ok(rows.every((r) => r.box === 0 && r.dueOn === addDays(istDay(), 1)));
  });

  test("a locked lesson can't be finished", async () => {
    const l = await learner();
    await rejects(() => completeLesson(l, "uk-3-3", { results: [], seconds: 10 }), 403, "locked");
  });
});

describe("revision (spaced repetition)", () => {
  test("right answers wait longer each time; a miss starts again", async () => {
    const l = await learner();
    const item = "word:knackered";
    await db.insert(t.reviews).values({ userId: l.user.id, itemId: item, box: 0, dueOn: istDay(), misses: 1 });
    const r1 = await grade(l, item, true);
    assert.deepEqual([r1.box, r1.dueOn], [1, addDays(istDay(), INTERVALS[1])]);
    await db.update(t.reviews).set({ dueOn: istDay() }).where(eq(t.reviews.userId, l.user.id));
    const r2 = await grade(l, item, true);
    assert.equal(r2.box, 2);
    const r3 = await grade(l, item, false);
    assert.deepEqual([r3.box, r3.dueOn], [0, addDays(istDay(), 1)]);
  });

  test("the revision page shows what's due and the week ahead", async () => {
    const l = await learner();
    await db.insert(t.reviews).values([
      { userId: l.user.id, itemId: "word:quid", box: 0, dueOn: istDay(), misses: 3 },
      { userId: l.user.id, itemId: "word:brolly", box: 2, dueOn: addDays(istDay(), 2), misses: 1, hits: 2 },
    ]);
    const r = await revision(l);
    assert.deepEqual(r.due.map((x) => x.id), ["word:quid"]);
    assert.equal(r.week[0].n, 1);
    assert.equal(r.week[2].n, 1);
    assert.equal(r.weak[0].id, "word:quid");
  });

  test("the free plan has a daily revision limit", async () => {
    const l = await learner();
    const words = (await db.select({ id: t.items.id }).from(t.items).where(eq(t.items.type, "word")).limit(11)).map((r) => r.id);
    await db.insert(t.reviews).values(words.map((itemId) => ({ userId: l.user.id, itemId, box: 0, dueOn: istDay(), misses: 1 })));
    for (const id of words.slice(0, 10)) await grade(l, id, true);
    await rejects(() => grade(l, words[10], true), 402, "plus_needed");
  });
});

describe("practice and speaking", () => {
  test("a practice session logs time, pays aura (capped) and queues misses", async () => {
    const l = await learner();
    const out = await practiceSession(l, {
      skill: "vocabulary", accent: "uk", seconds: 120,
      results: [{ item: "word:quid", correct: true }, { item: "word:skint", correct: false }],
      known: ["word:quid"],
    });
    assert.equal(out.aura, 4);
    assert.equal(out.learned, 1);
    const [rev] = await db.select().from(t.reviews).where(and(eq(t.reviews.userId, l.user.id), eq(t.reviews.itemId, "word:skint")));
    assert.ok(rev, "the miss is in revision");
    // The daily cap holds however many sessions are sent.
    let total = out.aura;
    for (let i = 0; i < 20; i++) total += (await practiceSession(l, { skill: "vocabulary", accent: "uk", seconds: 30, results: Array(10).fill({ correct: true }) })).aura;
    assert.equal(total, 80);
  });

  test("speaking is scored on the server from the transcript", async () => {
    const l = await learner();
    const good = await recordSpeech(l, { accent: "uk", target: "I'm absolutely knackered.", transcript: "I'm absolutely knackered", skill: "speaking" });
    assert.ok(good.score > 0.95);
    assert.equal(good.aura, 3);
    const bad = await recordSpeech(l, { ref: "phrase:knackered", accent: "uk", target: "I'm absolutely knackered.", transcript: "hello", skill: "speaking" });
    assert.ok(bad.score < 0.4);
    assert.equal(bad.aura, 0);
    const [rev] = await db.select().from(t.reviews).where(and(eq(t.reviews.userId, l.user.id), eq(t.reviews.itemId, "phrase:knackered")));
    assert.ok(rev, "a poor try queues the phrase for revision");
  });

  test("a perfect American try earns two badges", async () => {
    const l = await learner({ accent: "us" });
    const out = await recordSpeech(l, { accent: "us", target: "I'm down.", transcript: "I'm down", skill: "speaking" });
    const ids = out.badges.map((b) => b.id);
    assert.ok(ids.includes("mic-drop") && ids.includes("flapped-t"), ids.join(","));
  });
});

describe("streaks, daily challenges and badges", () => {
  test("streaks count consecutive days, and survive until the end of today", async () => {
    const l = await learner();
    const today = istDay();
    for (const d of [-3, -2, -1]) await db.insert(t.practiceLog).values({ userId: l.user.id, day: addDays(today, d), skill: "lesson", seconds: 300 });
    await db.insert(t.practiceLog).values({ userId: l.user.id, day: addDays(today, -6), skill: "lesson", seconds: 300 });
    assert.deepEqual(await streakOf(l.user.id), { current: 3, best: 3, doneToday: false });
    await db.insert(t.practiceLog).values({ userId: l.user.id, day: today, skill: "lesson", seconds: 300 });
    assert.deepEqual(await streakOf(l.user.id), { current: 4, best: 4, doneToday: true });
  });

  test("all four daily tasks pay a bonus, once", async () => {
    const l = await learner();
    const d = await daily(l);
    assert.ok(d.word && d.phrase && d.clip && d.prompt);
    let aura = 0;
    for (const task of ["word", "slang", "listen", "speak"] as const) aura += (await completeTask(l, task, {})).aura;
    assert.equal(aura, 15 + 15 + 20 + 25 + 60);
    const again = await completeTask(l, "word", {});
    assert.deepEqual([again.aura, again.all], [0, true]);
  });

  test("badge progress counts real activity", async () => {
    const l = await learner();
    for (const id of ["phrase:knackered", "phrase:cheers", "phrase:keen"]) await setSaved(l.user.id, id, true);
    const slang = (await listBadges(l.user.id)).find((b) => b.id === "slang-50")!;
    assert.deepEqual(slang.progress, [3, 50]);
    assert.equal((await savedList(l.user.id)).length, 3);
  });
});

describe("the weekly league", () => {
  test("earning aura joins a group in the bottom tier; groups hold 20", async () => {
    const people = [];
    for (let i = 0; i < 22; i++) people.push(await learner());
    const week = weekStart(istDay());
    const rows = await db.select().from(t.leagueMembers).where(eq(t.leagueMembers.week, week));
    const groups = new Map<number, number>();
    for (const r of rows) groups.set(r.groupNo, (groups.get(r.groupNo) ?? 0) + 1);
    assert.ok([...groups.values()].every((n) => n <= 20), "no group over 20");
    assert.ok(rows.every((r) => r.tier === 0));
    const view = await leagueView(people[0].user.id);
    assert.equal(view.joined, true);
    assert.ok(view.rows.some((r) => r.you));
  });

  test("last week's top three move up a tier", async () => {
    const week = weekStart(istDay());
    const last = addDays(week, -7);
    const crew = [];
    for (let i = 0; i < 9; i++) crew.push(await learner());
    await db.delete(t.leagueMembers).where(sql`${t.leagueMembers.userId} in ${crew.map((c) => c.user.id)}`);
    await db.insert(t.leagueMembers).values(crew.map((c) => ({ week: last, userId: c.user.id, tier: 1, groupNo: 900 })));
    const lastWeekDay = new Date(Date.parse(`${last}T06:00:00Z`));
    await db.insert(t.auraEvents).values(crew.map((c, i) => ({ userId: c.user.id, amount: (9 - i) * 100, reason: "test", key: `test-last-week-${i}`, createdAt: lastWeekDay })));
    const tiers = [];
    for (const c of crew) tiers.push((await joinLeague(c.user.id)).tier);
    assert.deepEqual(tiers, [2, 2, 2, 1, 1, 1, 1, 0, 0], "top three up, bottom two down");
  });

  test("learners who hide from leagues aren't shown to others", async () => {
    const [a, b] = [await learner(), await learner()];
    await updateLearner(b, { prefs: { leaderboard: false } });
    const view = await leagueView(a.user.id);
    assert.ok(!view.rows.some((r) => r.handle === b.learner.handle));
    assert.ok((await leagueView(b.user.id)).rows.some((r) => r.you), "they still see themselves");
  });
});

describe("conversations (scripted, no AI in tests)", () => {
  test("a scripted conversation coaches each reply and ends with aura", async () => {
    const l = await learner();
    const c = await startConversation(l, { scenarioId: "scenario:coffee-london" });
    assert.equal(c.mode, "scripted");
    assert.equal(c.messages[0].from, "them");
    assert.ok(c.suggestions.length > 0);
    let turn = await takeTurn(l, c.id, { text: "Could I get a flat white, please?" });
    assert.equal(turn.note.tone, "good");
    turn = await takeTurn(l, c.id, { text: "To go, please." });
    assert.equal(turn.note.tone, "tip", "an American answer in London gets a tip");
    assert.ok(turn.note.better);
    while (!turn.done) turn = await takeTurn(l, c.id, { text: turn.suggestions[0] ?? "Cheers!" });
    const end = await finishConversation(l, c.id);
    assert.equal(end.aura, 35);
    await rejects(() => takeTurn(l, c.id, { text: "hello?" }), 409, "finished");
    assert.equal((await finishConversation(l, c.id)).aura, 0, "aura once");
  });

  test("Plus scenarios and the free daily limit are enforced", async () => {
    const l = await learner();
    await rejects(() => startConversation(l, { scenarioId: "scenario:interview-us" }), 402, "plus_needed");
    for (let i = 0; i < 3; i++) await startConversation(l, { scenarioId: "scenario:coffee-london" });
    await rejects(() => startConversation(l, { scenarioId: "scenario:coffee-london" }), 402, "plus_needed");
  });

  test("you can't reply in someone else's conversation", async () => {
    const [a, b] = [await learner(), await learner()];
    const c = await startConversation(a, { scenarioId: "scenario:coffee-london" });
    await rejects(() => takeTurn(b, c.id, { text: "hi" }), 404);
  });
});

describe("pages and account", () => {
  test("home and progress work for a brand-new learner and after a lesson", async () => {
    const l = await learner();
    const fresh = await homePage(l);
    assert.equal(fresh.fresh, true);
    assert.equal(fresh.continue?.lesson.id, "uk-1-1");
    assert.equal(fresh.tracks.length, 3);
    assert.equal((await progressPage(l)).empty, true);
    await play(l, "uk-1-1");
    const after1 = await homePage(l);
    assert.equal(after1.fresh, false);
    assert.equal(after1.continue?.lesson.id, "uk-1-2");
    assert.ok(after1.today.minutes >= 4);
    const p = await progressPage(l);
    assert.equal(p.totals.lessonsDone, 1);
    assert.equal(p.accents.uk.done, 1);
    assert.ok(p.skills.Vocabulary !== null);
  });

  test("handles are unique, whatever the case", async () => {
    const [a, b] = [await learner(), await learner()];
    await updateLearner(a, { handle: "zoya.talks" });
    await rejects(() => updateLearner(b, { handle: "zoya.talks" }), 409, "handle_taken");
  });

  test("Google can't be disconnected when it's the only way in", async () => {
    const l = await learner();
    await db.insert(t.account).values({ id: `acc-${l.user.id}`, accountId: "google-sub-1", providerId: "google", userId: l.user.id, createdAt: new Date(), updatedAt: new Date() });
    await rejects(async () => unlinkGoogle(await reload(l)), 409, "last_sign_in");
  });

  test("me works signed out and signed in", async () => {
    assert.equal((await me(null)).signedIn, false);
    const l = await learner();
    const m = await me(l as unknown as Viewer);
    assert.equal(m.signedIn, true);
    if (m.signedIn) assert.equal(m.learner?.accent, "uk");
  });
});
