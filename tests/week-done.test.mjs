// A week of the page in five steps, as what was done (the founder, 28 November 2026: "no magic number to reach",
// "Yes, no numbers anywhere"): five figures, each beside the person's own last week. Nothing is asked, so nothing is
// "of", "short" or "reached". Every figure here is invented. `npm test`.
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { derivePerson } from "../src/my-health/derive/person.ts";
import { addDays } from "../src/my-health/derive/format.ts";
import { doneOf } from "../src/my-health/horizon/guidePlan.ts";
import { BODY_KEYS } from "../src/my-health/horizon/bodyTargets.ts";
import { sessionRows } from "../src/my-health/horizon/simple.ts";
import { endsWritten, twelveWeeksFrom } from "../src/my-health/horizon/fiveSteps.ts";
import {
  DONE_KEYS, DONE_KEYS_EMAIL, DONE_KEYS_NARROW, DONE_LABEL, FINAL_OPEN, NOTHING_YET, START_KEYS, compareWords, doneBetween, figureWords, finalLine, finalWritten, pastDone, startLines, weekDone, weekEnded,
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

test("the week a horizon is set in is shown whole, from its Monday, sessions before Start too, with no number", () => {
  // set on Saturday 28 November; a walk on Monday 23 November, before Start, counts in this week (the founder, 29 November 2026)
  const asha = person({ sessions: [["2026-11-23", "Walk", "aerobic", 30, 15], ["2026-11-28", "Walk", "aerobic", 30, 20]] });
  const w = weekDone({ horizon: H, person: asha, today: "2026-11-29" });
  assert.deepEqual([w.from, w.to, w.week, w.weeks, w.arrived], ["2026-11-23", "2026-11-29", null, 12, true]);
  assert.equal(w.line, "This week, Mon 23 to Sun 29 Nov, is yours to keep: it shows all you did from Monday, before you pressed Start too. Your twelve weeks begin on Monday 30 November.");
  assert.equal(w.rows[2].figure, "35", "zone 2 of both walks, the one before Start too");
  assert.equal(sessionRows(asha, w.from, addDays(w.to, 1)).length, 2, "the page lists every session of the week");
});

test("the week a horizon is set in reads the app's own week row, as the app shows it", () => {
  const asha = person({ sessions: [["2026-11-24", "Walk", "aerobic", 30, 15]], weeks: [{ week_start: "2026-11-23", source: "sync", synced_at: "2026-11-29T09:02:38Z", dose_met_min: 800, zone1_min: 26, zone2_min: 65, strength_sessions: 0, strength_min: 0, workouts: 1, met_hours: 13.3, minutes: 30 }] });
  const w = weekDone({ horizon: H, person: asha, today: "2026-11-29" });
  const of = (k) => w.rows.find((r) => r.key === k).figure;
  assert.deepEqual([of("zone1"), of("dose")], ["26", "800"]);
});

test("a week with nothing in it is blank, and still says the twelve weeks begin on Monday", () => {
  const w = weekDone({ horizon: H, person: person(), today: "2026-11-29" });
  assert.equal(w.arrived, false);
  for (const r of w.rows) assert.equal(r.figure, null);
  assert.match(w.line, /Your twelve weeks begin on Monday 30 November\.$/);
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

// ── a week that has ended, as Monday's email says it ──

test("Monday's email: a finished week is the page's rows, each beside the whole of the week before", () => {
  const asha = person({ sessions: [...WEEK1, ...WEEK2, [addDays(W2, 5), "Walk", "aerobic", 30, 20]], days: [...daysOf(W1, 7, 6000, 20), ...daysOf(W2, 7, 6400, 30)] });
  const e = weekEnded({ horizon: H, person: asha, weekStart: W2 });
  assert.deepEqual([e.from, e.to, e.week, e.weeks, e.arrived, e.whole, e.short, e.last, e.lastBegins, e.line], [W2, SUN2, 2, 12, true, true, null, false, false, null]);
  // the same rows the page shows for that week once it is past
  const past = pastDone({ horizon: H, person: asha, today: addDays(SUN2, 1) })[0];
  assert.deepEqual(e.rows.map((r) => r.figure), past.cells.map((c) => c.text));
  assert.deepEqual(e.rows.map(say), [
    ["Steps", "6,400", "a day", null, "400 more than last week"],
    ["Zone 1", "210", "min", null, "70 more than last week"],
    ["Zone 2", "52", "min", null, "8 fewer than last week"],
    ["Strength", "2", "sessions", "50 min", "1 more than last week"],
    ["Weekly dose", "350", "MET-min", null, "150 fewer than last week"],
  ]);
});

test("Monday's email says four of the five: the weekly dose is in its part A", () => {
  assert.deepEqual(DONE_KEYS_EMAIL, ["steps", "zone1", "zone2", "strength"]);
  assert.equal(DONE_KEYS_EMAIL.includes("dose"), false);
});

test("Monday's email: nothing is asked of a finished week either", () => {
  const e = weekEnded({ horizon: H, person: ASHA(), weekStart: W1 });
  for (const r of e.rows) assert.doesNotMatch([r.figure, r.unit, r.extra, r.compare].filter(Boolean).join(" "), /\bof\b|short|reach|asked|goal|target/i, r.key);
});

test("Monday's email: the week the horizon was set in is the whole week from its Monday, as the page showed it, beside the week before", () => {
  // set on Saturday 28 November: the week is Monday 23 to Sunday 29 November, days before Start too
  const asha = person({ sessions: [["2026-11-28", "Walk", "aerobic", 30, 20], ["2026-11-21", "Walk", "aerobic", 20, 12]], days: [["2026-11-28", 7000, 20], ["2026-11-29", 5000, 10], ["2026-11-21", 6000, 20], ["2026-11-22", 4000, 20]] });
  const e = weekEnded({ horizon: H, person: asha, weekStart: "2026-11-23" });
  assert.deepEqual([e.from, e.to, e.week, e.whole, e.short, e.last, e.lastBegins], ["2026-11-23", "2026-11-29", null, true, "first", false, false]);
  assert.equal(e.line, "This week, Mon 23 to Sun 29 Nov, was yours to keep: it showed all you did from Monday, before you pressed Start too. Your twelve weeks begin on Monday 30 November.");
  const page = weekDone({ horizon: H, person: asha, today: "2026-11-29" });
  assert.deepEqual(e.rows.map((r) => r.figure), page.rows.map((r) => r.figure), "the email's figures are the page's");
  assert.deepEqual(e.rows.filter((r) => r.figure).map(say).slice(0, 3), [
    ["Steps", "6,000", "a day", null, "1,000 more than last week"],
    ["Zone 1", "30", "min", null, "10 fewer than last week"],
    ["Zone 2", "20", "min", null, "8 more than last week"],
  ]);
});

test("Monday's email: a week the horizon has no day in has no part of it", () => {
  assert.equal(weekEnded({ horizon: H, person: ASHA(), weekStart: "2026-11-16" }), null);        // the week before it was set
  assert.equal(weekEnded({ horizon: H, person: ASHA(), weekStart: addDays(H.ends_on, 1) }), null);   // the week after its last
});

test("Monday's email: the last week is said twice, when it begins and when it has ended", () => {
  const w11 = addDays(W1, 70), w12 = addDays(W1, 77);
  const begins = weekEnded({ horizon: H, person: ASHA(), weekStart: w11 });
  assert.deepEqual([begins.week, begins.last, begins.lastBegins, begins.line], [11, false, true, null]);
  const open = [{ marker: "weight", start_value: 72.4 }, { marker: "waist", start_value: 88 }, { marker: "hip", start_value: 102 }];
  const typed = open.map((x) => ({ ...x, end_value: x.start_value - 1 }));
  assert.equal(finalLine(begins, open), `Week 12, the last, has begun. ${FINAL_OPEN}`);
  assert.equal(finalLine(begins, typed), null);                       // typed on the first morning it could be: nothing left to say
  const ended = weekEnded({ horizon: H, person: ASHA(), weekStart: w12 });
  assert.deepEqual([ended.week, ended.last, ended.lastBegins], [12, true, false]);
  assert.equal(ended.to, H.ends_on);
  assert.equal(ended.line, "These twelve weeks ended on 21 February. This was the last of them.");
  assert.equal(finalLine(ended, open), FINAL_OPEN);
  assert.equal(finalLine(ended, [typed[0], typed[1], open[2]]), FINAL_OPEN);   // one figure still to type
  assert.equal(finalLine(ended, typed), null);                        // every figure at the end is typed
  assert.equal(finalLine(weekEnded({ horizon: H, person: ASHA(), weekStart: W2 }), open), null);   // an ordinary week
  // "typed" is the page's own rule for the Final step being done
  for (const ts of [open, typed, [typed[0], typed[1], open[2]], [], [typed[0]]]) assert.equal(finalWritten(ts), endsWritten(ts) >= BODY_KEYS.length, JSON.stringify(ts));
});

test("Monday's email: the waist and the hip as measured at the start, one plain line each, and never the weight", () => {
  const targets = [{ marker: "weight", start_value: 72.4, target_value: 68 }, { marker: "waist", start_value: 88.4, target_value: 84 }, { marker: "hip", start_value: 102, target_value: 100 }];
  const week = (w) => weekEnded({ horizon: H, person: ASHA(), weekStart: w });
  assert.deepEqual(START_KEYS, ["waist", "hip"]);
  assert.deepEqual(startLines(targets, week(W2)), [
    { key: "waist", label: "Waist", words: "88 cm at the start · measured again in week 12" },
    { key: "hip", label: "Hip", words: "102 cm at the start · measured again in week 12" },
  ]);
  // the Monday the last week begins, and the Monday after it
  assert.deepEqual(startLines(targets, week(addDays(W1, 70))).map((l) => l.words), ["88 cm at the start · measured again this week", "102 cm at the start · measured again this week"]);
  assert.deepEqual(startLines(targets, week(addDays(W1, 77))).map((l) => l.words), ["88 cm at the start · not measured again yet", "102 cm at the start · not measured again yet"]);
  // once the end is typed the line says so, and still shows only the start
  const ended = targets.map((x) => (x.marker === "waist" ? { ...x, end_value: 85 } : x));
  assert.deepEqual(startLines(ended, week(addDays(W1, 77))).map((l) => l.words), ["88 cm at the start · measured again at the end", "102 cm at the start · not measured again yet"]);
  for (const l of startLines(ended, week(addDays(W1, 77)))) assert.doesNotMatch(l.words, /85/);
});

test("Monday's email: a figure that was not measured at the start has no line", () => {
  const e = weekEnded({ horizon: H, person: ASHA(), weekStart: W2 });
  assert.deepEqual(startLines([{ marker: "waist", start_value: null }, { marker: "hip", start_value: 102 }], e).map((l) => l.key), ["hip"]);
  assert.deepEqual(startLines([{ marker: "weight", start_value: 72.4 }], e), []);
  assert.deepEqual(startLines([], e), []);
});

test("Monday's email: a row's figure as one phrase, and none where nothing arrived", () => {
  const asha = person({ sessions: [...WEEK1, ...WEEK2], days: [...daysOf(W1, 7, 6000, 20), ...daysOf(W2, 7, 6400, 30)] });
  const rows = weekEnded({ horizon: H, person: asha, weekStart: W2 }).rows;
  assert.deepEqual(rows.filter((r) => DONE_KEYS_EMAIL.includes(r.key)).map(figureWords), ["6,400 a day", "210 min", "32 min", "2 sessions · 50 min"]);
  assert.equal(figureWords({ key: "zone1", label: "Zone 1", figure: null, unit: "min", extra: null, compare: null }), null);
});
