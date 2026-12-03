/**
 * Days, seasons and scoring rules that everything else leans on. No database needed.
 */
import "./env";
import assert from "node:assert/strict";
import { test } from "node:test";
import { mockAura, levelOf } from "../src/server/services/aura";
import { divisionOf, seasonOf } from "../src/server/services/league";
import { districtLock } from "../src/server/services/profile";
import { minutesFor } from "../src/server/services/weakspot";
import { addDays, daysBetween, istDay, istDayStart, weekStart } from "../src/server/time";

test("the day turns over at midnight in India, not in UTC", () => {
  assert.equal(istDay(new Date("2026-12-03T18:29:59Z")), "2026-12-03"); // 23:59:59 IST
  assert.equal(istDay(new Date("2026-12-03T18:30:00Z")), "2026-12-04"); // 00:00 IST
  assert.equal(istDayStart("2026-12-04").toISOString(), "2026-12-03T18:30:00.000Z");
  assert.equal(addDays("2026-12-31", 1), "2027-01-01");
  assert.equal(daysBetween("2026-12-01", "2027-01-01"), 31);
  assert.equal(weekStart("2026-12-06"), "2026-11-30", "weeks start on Monday");
});

test("league seasons are eight weeks, back to back", () => {
  const one = seasonOf("2026-11-30");
  assert.deepEqual([one.n, one.start, one.end], [1, "2026-11-30", "2027-01-25"]);
  const two = seasonOf("2027-01-25");
  assert.deepEqual([two.n, two.start], [2, "2027-01-25"]);
  assert.equal(seasonOf("2027-01-24").n, 1);
});

test("a district move locks until the season ends, and only within that season", () => {
  const season = seasonOf();
  const lock = districtLock(new Date());
  assert.deepEqual(lock, { until: season.end });
  assert.equal(districtLock(new Date(istDayStart(season.start).getTime() - 1)), null, "a move last season doesn't count");
  assert.equal(districtLock(null), null);
});

test("districts sit in the right division", () => {
  assert.equal(divisionOf("Doda"), "jammu");
  assert.equal(divisionOf("Kupwara"), "kashmir");
});

test("aura and levels", () => {
  assert.equal(mockAura(9.75), 49, "5 per mark, rounded");
  assert.equal(mockAura(-3), 0, "never below zero");
  assert.deepEqual(levelOf(0), { level: 1, toNext: 200, pct: 0 });
  assert.deepEqual(levelOf(450), { level: 3, toNext: 150, pct: 25 });
});

test("weak spot clocks fit the length", () => {
  assert.deepEqual([5, 9, 10, 25, 49, 50, 60].map(minutesFor), [5, 5, 10, 15, 25, 30, 30]);
});
