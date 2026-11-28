// A week of the page in five steps, as what was done (the founder, 28 November 2026: "no magic number to reach",
// "Yes, no numbers anywhere"): five figures, each beside the person's own last week. Nothing is asked, so nothing is
// "of", "short" or "reached". Every figure here is invented. `npm test`.
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { derivePerson } from "../src/my-health/derive/person.ts";
import { addDays } from "../src/my-health/derive/format.ts";
import { doneOf } from "../src/my-health/horizon/guidePlan.ts";
import { twelveWeeksFrom } from "../src/my-health/horizon/fiveSteps.ts";
import {
  DONE_KEYS, DONE_KEYS_NARROW, DONE_LABEL, NOTHING_YET, compareWords, doneBetween, pastDone, weekDone,
} from "../src/my-health/horizon/weekDone.ts";

// Set on Saturday 28 November 2026: a short first week of two days, then twelve weeks from Monday 30 November.
const H = { ...twelveWeeksFrom("2026-11-28"), title: "Lose weight" };
const W1 = "2026-11-30", W2 = "2026-12-07", THU2 = "2026-12-10", SUN2 = "2026-12-13";

/**
 * An invented person, Asha. A session is [date, name, kind, minutes, zone 2 minutes or null]. A day of signals is
 * [date, steps, zone 1 minutes or null]. `weeks` are the app's own week rows.
 */
function person({ sessions = [], days = [], weeks = [] } = {}) {
  const activities = sessions.map(([date, name, kind, min, z2]) => ({ timestamp: `${date}T07:00:00`, activity_name: name, activity_type: kind, intensity_category: "moderate", duration_minutes: min, met_minutes: min * 5, ...(z2 != null ? { zone2_minutes: z2 } : {}) }));
  const signals = days.map(([day, steps, z1]) => ({ day, steps, ...(z1 != null ? { zone1_min: z1 } : {}) }));
  return derivePerson({
    generated_at: THU2, me: { id: "u1", email: "x@y", profile: null, role: null }, people: [], grants_to_me: [],
    person: { id: "p1", owner_id: "u1", account_id: "u1", name: "Asha", born_year: 1981 },
    labs: [], imaging: [], reports: [], files: [], weeks, web_crf: [], web_body: [], app_labs: [], activities, waist: [], app_crf: [],
    profile: { weekly_met_hours_goal: 15, height_cm: 162, sex: "female", age: 45 },
    signals, weights: [], note: null, sharing: [], sharing_pros: [], invites: [], asked: [], requests: [], ai: { summary: null, consent: null },
  });
}
// Week 1: four sessions and seven days. Week 2 to Thursday: three sessions and four days.
const WEEK1 = [[W1, "Walk", "aerobic", 30, 20], [addDays(W1, 1), "Strength", "strength", 25, null], [addDays(W1, 2), "Walk", "aerobic", 30, 10], [addDays(W1, 5), "Cycle", "aerobic", 40, 30]];
const WEEK2 = [[W2, "Walk", "aerobic", 40, 32], [addDays(W2, 1), "Strength", "strength", 30, null], [addDays(W2, 3), "Strength", "strength", 20, null]];
const daysOf = (monday, n, steps, z1) => Array.from({ length: n }, (_, i) => [addDays(monday, i), steps, z1]);
const ASHA = () => person({ sessions: [...WEEK1, ...WEEK2], days: [...daysOf(W1, 7, 6000, 20), ...daysOf(W2, 4, 6400, 30)] });
const say = (r) => [r.label, r.figure, r.unit, r.extra, r.compare];

test("a week is five rows, always the same five in the same order", () => {
  assert.deepEqual(DONE_KEYS, ["steps", "zone1", "zone2", "strength", "dose"]);
  assert.deepEqual(DONE_KEYS.map((k) => DONE_LABEL[k]), ["Steps", "Zone 1", "Zone 2", "Strength", "Weekly dose"]);
  const w = weekDone({ horizon: H, person: ASHA(), today: THU2 });
  assert.deepEqual([w.from, w.to, w.week, w.weeks, w.arrived, w.whole, w.line], [W2, SUN2, 2, 12, true, false, null]);
  assert.deepEqual(w.rows.map((r) => r.key), DONE_KEYS);
});

test("each row is what was done, with the same days of last week under it", () => {
  const w = weekDone({ horizon: H, person: ASHA(), today: THU2 });
  assert.deepEqual(w.rows.map(say), [
    // 6,400 a day so far against 6,000 a day over the same four days
    ["Steps", "6,400", "a day", null, "400 more than this time last week"],
    // four days of 30 against four days of 20
    ["Zone 1", "120", "min", null, "40 more than this time last week"],
    // 32 against Monday to Thursday of week 1: 20 and 10. Saturday's 30 is not in the comparison
    ["Zone 2", "32", "min", null, "2 more than this time last week"],
    // two sessions, 50 minutes; one by this time last week
    ["Strength", "2", "sessions", "50 min", "1 more than this time last week"],
    // one aerobic session of 40 minutes against two of 30
    ["Weekly dose", "200", "MET-min", null, "100 fewer than this time last week"],
  ]);
});

test("nothing is asked of a week: no row says of, short or reached, and none carries a share or a target", () => {
  for (const today of [addDays(W2, 0), THU2, SUN2, "2026-12-16"]) {
    const w = weekDone({ horizon: H, person: ASHA(), today });
    for (const r of w.rows) {
      assert.doesNotMatch([r.figure, r.unit, r.extra, r.compare].filter(Boolean).join(" "), /\bof\b|short|reach|asked|goal|target/i, `${r.key} on ${today}`);
      assert.deepEqual(Object.keys(r).sort(), ["compare", "extra", "figure", "key", "label", "unit"]);
    }
  }
  const code = readFileSync(new URL("../src/my-health/horizon/weekDone.ts", import.meta.url), "utf8").replace(/\/\*[\s\S]*?\*\//g, "").replace(/\/\/.*$/gm, "");
  assert.doesNotMatch(code, /lightWeekOf|finishedWeekOf|askedOf|target_value|plan-rules/, "a week here reads no target and no rule");
});

test("nothing is counted a second way: a whole week is the plan's own reader", () => {
  const p = ASHA();
  const d = doneBetween(p, W1, addDays(W1, 7), true), own = doneOf(p, W1);
  assert.deepEqual([d.steps, d.zone2, d.strength, d.dose], [own.steps, own.zone2, own.strength, own.dose]);
  assert.deepEqual([d.zone1, d.strengthMin], [140, 25]);
  // and the week in progress shows that reader's figure for the week, not a count of its own
  const w = weekDone({ horizon: H, person: p, today: THU2 }), now = doneOf(p, W2);
  assert.deepEqual([w.rows[0].figure, w.rows[2].figure, w.rows[3].figure, w.rows[4].figure], ["6,400", String(now.zone2), String(now.strength), String(now.dose)]);
});

test("zone 1 and the strength minutes are the app's own week row when it carries them", () => {
  const row = { week_start: W1, source: "sync", synced_at: "2026-12-07T05:00:00Z", zone1_min: 151, zone2_min: 64, zone3_min: 0, strength_sessions: 1, strength_min: 28, dose_met_min: 520, workouts: 4 };
  const p = person({ sessions: WEEK1, days: daysOf(W1, 7, 6000, 20), weeks: [row] });
  const d = doneBetween(p, W1, addDays(W1, 7), true);
  assert.deepEqual([d.zone1, d.zone2, d.strength, d.strengthMin, d.dose], [151, 64, 1, 28, 520]);
  // a row from before the app sent the minutes: the sessions' own minutes, as the page counted them until then
  const older = person({ sessions: WEEK1, days: daysOf(W1, 7, 6000, null), weeks: [{ ...row, strength_min: null, zone1_min: null }] });
  const o = doneBetween(older, W1, addDays(W1, 7), true);
  assert.deepEqual([o.zone1, o.strengthMin], [null, 25]);
});

test("a finished week is set beside the whole of the week before", () => {
  const p = person({ sessions: [...WEEK1, ...WEEK2, [addDays(W2, 5), "Cycle", "aerobic", 40, 30]], days: [...daysOf(W1, 7, 6000, 20), ...daysOf(W2, 7, 6000, 20)] });
  const w = weekDone({ horizon: H, person: p, today: SUN2 });
  assert.equal(w.whole, true);
  assert.deepEqual(w.rows.map((r) => r.compare), ["Same as last week", "Same as last week", "2 more than last week", "1 more than last week", "100 fewer than last week"]);
  assert.equal(compareWords("zone2", 62, 60, true), "2 more than last week");
  assert.equal(compareWords("steps", 6000, 6000, true), "Same as last week");
  assert.equal(compareWords("steps", 7250, 6000, false), "1,250 more than this time last week");
});

test("a figure that has not arrived is left out, never a nought, and carries no comparison", () => {
  // no steps and no zone data this week; one walk with no time in zone 2
  const p = person({ sessions: [...WEEK1, [W2, "Walk", "aerobic", 30, 0]], days: daysOf(W1, 7, 6000, 20) });
  const w = weekDone({ horizon: H, person: p, today: THU2 });
  const by = Object.fromEntries(w.rows.map((r) => [r.key, r]));
  for (const k of ["steps", "zone1", "zone2", "strength"]) assert.deepEqual([by[k].figure, by[k].unit, by[k].compare], [null, "", null], k);
  assert.equal(by.dose.figure, "150");
  assert.equal(NOTHING_YET, "Nothing yet");
  assert.equal(compareWords("zone2", 0, 30, false), null, "a nought this week is not set beside last week");
  assert.equal(compareWords("zone2", 30, null, false), null);
  assert.equal(compareWords("zone2", null, 30, false), null);
});

test("nothing on file for last week: the figures stand alone", () => {
  const p = person({ sessions: WEEK2, days: daysOf(W2, 4, 6400, 30) });
  const w = weekDone({ horizon: H, person: p, today: THU2 });
  assert.deepEqual(w.rows.map((r) => r.compare), [null, null, null, null, null]);
  assert.deepEqual(w.rows.map((r) => r.figure), ["6,400", "120", "32", "2", "200"]);
});

test("before anything has arrived the week says so, and every row is empty", () => {
  const w = weekDone({ horizon: H, person: person(), today: THU2 });
  assert.equal(w.arrived, false);
  for (const r of w.rows) assert.deepEqual([r.figure, r.compare], [null, null]);
});

test("the short first week has no number, and says when week 1 begins", () => {
  const w = weekDone({ horizon: H, person: person({ sessions: [["2026-11-28", "Walk", "aerobic", 30, 20]] }), today: "2026-11-29" });
  assert.deepEqual([w.from, w.to, w.week, w.weeks], ["2026-11-28", "2026-11-29", null, 12]);
  assert.equal(w.line, "A short first week, Sat 28 to Sun 29 Nov. Week 1 begins on Monday 30 November.");
  assert.equal(w.rows[2].figure, "20");
});

test("past its date a horizon shows its last week, finished", () => {
  const w = weekDone({ horizon: H, person: person(), today: "2027-03-01" });
  assert.deepEqual([w.from, w.to, w.week], ["2027-02-15", "2027-02-21", 12]);
  assert.equal(w.line, "These twelve weeks ended on 21 February. This was the last of them.");
});

test("past weeks: each finished week, newest first, with the same five", () => {
  const p = ASHA();
  assert.deepEqual(pastDone({ horizon: H, person: p, today: W1 }), [], "no week is finished on the first Monday");
  const past = pastDone({ horizon: H, person: p, today: "2026-12-16" });
  assert.deepEqual(past.map((w) => [w.week, w.dates]), [[2, "Mon 7 to Sun 13 Dec"], [1, "Mon 30 Nov to Sun 6 Dec"]]);
  assert.deepEqual(past[1].cells.map((c) => [c.key, c.label, c.text, c.extra]), [
    ["steps", "Steps", "6,000", null], ["zone1", "Zone 1", "140", null], ["zone2", "Zone 2", "60", null], ["strength", "Strength", "1", "25 min"], ["dose", "Weekly dose", "500", null],
  ]);
  assert.equal(past[1].sessions.length, 4);
  // a week with nothing on file is listed, with every figure left out
  const empty = pastDone({ horizon: H, person: person(), today: "2026-12-16" });
  assert.deepEqual(empty.map((w) => w.cells.map((c) => c.text)), [[null, null, null, null, null], [null, null, null, null, null]]);
});

test("at a phone's width a past week shows three of the five", () => {
  assert.deepEqual(DONE_KEYS_NARROW, ["steps", "zone2", "strength"]);
  for (const k of DONE_KEYS_NARROW) assert.ok(DONE_KEYS.includes(k));
});
