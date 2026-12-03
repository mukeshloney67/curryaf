/**
 * Accounts and limits: the district can move once a league season, usernames are unique, the free
 * plan's daily practice limit holds, Google can't be the last sign-in to go, and the rate limiter
 * can't be slipped past by sending requests all at once.
 */
import { db, freshDb, pool, reload, rejects, student, t } from "./helpers";
import assert from "node:assert/strict";
import { after, before, describe, test } from "node:test";
import { eq, sql } from "drizzle-orm";
import { HttpError, limit } from "../src/server/http";
import { seasonOf } from "../src/server/services/league";
import { completeSignup, deleteAccount, districtLock, profilePatch, unlinkGoogle, updateProfile } from "../src/server/services/profile";
import { startQuiz } from "../src/server/services/quiz";
import { istDayStart } from "../src/server/time";

before(freshDb);
after(() => pool.end());

describe("profile", () => {
  test("the district can move once a season, and nothing else is held back", async () => {
    const s = await student({ district: "Doda" });
    await updateProfile(s, { district: "Kathua" });
    const moved = await reload(s);
    assert.equal(moved.profile.district, "Kathua");
    assert.ok(districtLock(moved.profile.districtChangedAt), "locked for the rest of the season");

    await rejects(() => updateProfile(moved, { district: "Jammu" }), 409, "district_locked");
    await rejects(() => completeSignup(moved, { name: "Same", avatar: "#FF6A2B", district: "Jammu", exam: "Patwari", goal: "serious" }), 409, "district_locked");
    // Saving the whole form again with the same district is fine, and so is changing the rest.
    await updateProfile(moved, { district: "Kathua", name: "Tariq", goal: "chill" });
    assert.equal((await reload(s)).profile.goal, "chill");

    // A move made before this season started doesn't hold the next one back.
    await db.update(t.profiles).set({ districtChangedAt: new Date(istDayStart(seasonOf().start).getTime() - 1000) }).where(eq(t.profiles.userId, s.user.id));
    await updateProfile(await reload(s), { district: "Jammu" });
    assert.equal((await reload(s)).profile.district, "Jammu");
  });

  test("usernames are unique, whatever the case", async () => {
    const [a, b] = [await student(), await student()];
    // Through the same checks the API runs on the request body.
    await updateProfile(a, profilePatch.parse({ username: "zoya.sgr" }));
    await rejects(() => updateProfile(b, profilePatch.parse({ username: "zoya.sgr" })), 409, "username_taken");
    await rejects(() => updateProfile(b, profilePatch.parse({ username: "Zoya.SGR" })), 409, "username_taken");
  });

  test("an exam that isn't on the list is refused", async () => {
    const s = await student();
    await rejects(() => updateProfile(s, { exam: "Made-up Exam" }), 400);
  });

  test("Google can't be disconnected when it's the only way in", async () => {
    const s = await student();
    await db.update(t.user).set({ phoneNumber: null, phoneNumberVerified: null }).where(eq(t.user.id, s.user.id));
    await db.insert(t.account).values({ id: `acc-${s.user.id}`, accountId: "google-sub-1", providerId: "google", userId: s.user.id, createdAt: new Date(), updatedAt: new Date() });
    await rejects(async () => unlinkGoogle(await reload(s)), 409, "last_sign_in");
    const left = await db.$count(t.account, eq(t.account.userId, s.user.id));
    assert.equal(left, 1);
  });

  test("deleting the account removes everything tied to it", async () => {
    const s = await student();
    await startQuiz(s, { mode: "practice", set: "jk" });
    await deleteAccount(s);
    assert.equal(await db.$count(t.user, eq(t.user.id, s.user.id)), 0);
    assert.equal(await db.$count(t.profiles, eq(t.profiles.userId, s.user.id)), 0);
    assert.equal(await db.$count(t.attempts, eq(t.attempts.userId, s.user.id)), 0);
  });
});

describe("limits", () => {
  test("the free plan gets 10 practice sets a day", async () => {
    const s = await student();
    for (let i = 0; i < 10; i++) await startQuiz(s, { mode: "practice", set: i % 2 ? "jk" : "static" });
    await rejects(() => startQuiz(s, { mode: "practice", set: "jk" }), 402, "plan_limit");
  });

  test("the rate limiter holds when every request arrives at once", async () => {
    const key = `burst-${process.pid}`;
    const results = await Promise.allSettled(Array.from({ length: 25 }, () => limit(key, 10, 60)));
    const passed = results.filter((r) => r.status === "fulfilled").length;
    const refused = results.filter((r) => r.status === "rejected" && r.reason instanceof HttpError && r.reason.status === 429).length;
    assert.deepEqual([passed, refused], [10, 15]);
  });

  test("a rate-limit window starts over once it has passed", async () => {
    const key = `window-${process.pid}`;
    for (let i = 0; i < 3; i++) await limit(key, 3, 60);
    await rejects(() => limit(key, 3, 60), 429, "rate_limited");
    await db.execute(sql`update rate_limit set last_request = last_request - 61000 where key = ${`api:${key}`}`);
    await limit(key, 3, 60);
  });
});
