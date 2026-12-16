/**
 * Rules everything else leans on: days in India time, levels, and pronunciation scoring.
 * No database needed.
 */
import "./env";
import assert from "node:assert/strict";
import { test } from "node:test";
import { levelFloor, levelOf } from "../src/content/curriculum";
import { scoreSpeech } from "../src/content/scoring";
import { addDays, daysBetween, istDay, istDayStart, weekStart } from "../src/server/time";

test("the day turns over at midnight in India, not in UTC", () => {
  assert.equal(istDay(new Date("2026-12-03T18:29:59Z")), "2026-12-03"); // 23:59:59 IST
  assert.equal(istDay(new Date("2026-12-03T18:30:00Z")), "2026-12-04"); // 00:00 IST
  assert.equal(istDayStart("2026-12-04").toISOString(), "2026-12-03T18:30:00.000Z");
  assert.equal(addDays("2026-12-31", 1), "2027-01-01");
  assert.equal(daysBetween("2026-12-01", "2027-01-01"), 31);
  assert.equal(weekStart("2026-12-06"), "2026-11-30", "weeks start on Monday");
});

test("levels get further apart as they go up", () => {
  assert.deepEqual([1, 2, 3, 4, 5].map(levelFloor), [0, 100, 300, 600, 1000]);
  assert.equal(levelOf(0).level, 1);
  assert.equal(levelOf(99).level, 1);
  assert.equal(levelOf(100).level, 2);
  const l = levelOf(450);
  assert.deepEqual([l.level, l.floor, l.next], [3, 300, 600]);
  assert.equal(l.pct, 0.5);
});

test("speech scoring: right words score high, near misses partly, missing words zero", () => {
  const exact = scoreSpeech("I'm absolutely knackered.", "i'm absolutely knackered");
  assert.ok(exact.score > 0.95, "punctuation and case don't matter");
  const near = scoreSpeech("I'm absolutely knackered.", "I'm absolutely naked");
  assert.ok(near.words[2].score > 0 && near.words[2].score < 0.7, "a near miss gets partial credit");
  assert.ok(near.words[0].score > 0.95, "the words before it still score");
  const missing = scoreSpeech("Could I get a flat white, please?", "could I get a flat white");
  assert.equal(missing.words.at(-1)!.score, 0, "a word not said scores zero");
  assert.ok(missing.words[3].score > 0.95, "one missing word doesn't shift the rest");
  const extra = scoreSpeech("No worries, mate.", "um no worries at all mate");
  assert.ok(extra.score > 0.9, "extra words don't count against you");
  assert.equal(scoreSpeech("Hello there", "").score, 0);
});
