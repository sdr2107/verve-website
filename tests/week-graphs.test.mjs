// "This week" and "Past weeks" drawn (the founder, 5 December 2026: "can we make it like a graph or a chart thats easy
// to understand at a glance ... visually picking it rather than reading it"). The bars are the lines of words they
// replaced: every figure and every comparison is weekDone.ts, asked for the same stretches. Every figure here is
// invented. `npm test`.
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { derivePerson } from "../src/my-health/derive/person.ts";
import { addDays } from "../src/my-health/derive/format.ts";
import PLAN_RULES from "../src/data/plan-rules.ts";
import ASCENT from "../src/data/weekly-ascent.ts";
import { twelveWeeksFrom } from "../src/my-health/horizon/fiveSteps.ts";
import { HORIZON_WEEK_GRAPHS } from "../src/my-health/horizon/pages.ts";
import { DONE_KEYS, NONE, doneBetween, weekDone, weekEnded } from "../src/my-health/horizon/weekDone.ts";
import { DAYS_AGREE_WITHIN, DAY_KEYS, climbOf, drawnOf, endedWeekGraph, gainLabel, gainOf, goalOf, leftOutLine, pastGraph, pastWeekGraph, stripOf, thisWeekGraph, weekDays } from "../src/my-health/horizon/weekGraphs.ts";

// Set on Saturday 28 November 2026: a short first week of two days, then twelve weeks from Monday 30 November.
const H = { ...twelveWeeksFrom("2026-11-28"), title: "Lose weight" };
const W0 = "2026-11-23", W1 = "2026-11-30", W2 = "2026-12-07", THU2 = "2026-12-10", SUN2 = "2026-12-13", W3 = "2026-12-14";

/**
 * An invented person, Asha. A session is [date, name, kind, minutes, zone 2 minutes or null]. A day of signals is
 * [date, steps, zone 1, zone 2, zone 3 minutes]; a zone left out is a day the app sent no split for. `sent` is when the
 * app last sent her days, a local time: from nine in the evening that day counts as whole (tests/sent-days.test.mjs).
 */
function person({ sessions = [], days = [], weeks = [], sent = null } = {}) {
  const activities = sessions.map(([date, name, kind, min, z2]) => ({ timestamp: `${date}T07:00:00`, activity_name: name, activity_type: kind, intensity_category: "moderate", duration_minutes: min, met_minutes: min * 5, ...(z2 != null ? { zone2_minutes: z2 } : {}) }));
  const signals = days.map(([day, steps, z1, z2, z3]) => ({ day, steps, ...(z1 != null ? { zone1_min: z1 } : {}), ...(z2 != null ? { zone2_min: z2 } : {}), ...(z3 != null ? { zone3_min: z3 } : {}), ...(sent ? { updated_at: sent } : {}) }));
  return derivePerson({
    generated_at: THU2, me: { id: "u1", email: "x@y", profile: null, role: null }, people: [], grants_to_me: [],
    person: { id: "p1", owner_id: "u1", account_id: "u1", name: "Asha", born_year: 1981 },
    labs: [], imaging: [], reports: [], files: [], weeks, web_crf: [], web_body: [], app_labs: [], activities, waist: [], app_crf: [],
    profile: { weekly_met_hours_goal: 15, height_cm: 162, sex: "female", age: 45 },
    signals, weights: [], note: null, sharing: [], sharing_pros: [], invites: [], asked: [], requests: [], ai: { summary: null, consent: null },
  });
}
const week = (monday, steps, z1, z2, z3) => z2.map((_, i) => [addDays(monday, i), steps, z1, z2[i], z3[i]]);
// The week it was set in, week 1, and week 2 to Thursday: the same pattern of days, a little more each week.
const DAYS0 = week(W0, 5000, 10, [20, 0, 10, 0, 0, 30, 0], [0, 0, 5, 0, 0, 0, 0]);
const DAYS1 = week(W1, 6000, 20, [20, 0, 10, 0, 0, 30, 0], [10, 0, 10, 0, 0, 20, 0]);
const DAYS2 = week(W2, 6400, 30, [32, 0, 0, 24], [8, 0, 0, 6]);
const SESS0 = [[W0, "Walk", "aerobic", 30, 20], [addDays(W0, 2), "Walk", "aerobic", 30, 10], [addDays(W0, 5), "Cycle", "aerobic", 40, 30]];
const SESS1 = [[W1, "Walk", "aerobic", 30, 20], [addDays(W1, 1), "Strength", "strength", 25, null], [addDays(W1, 2), "Walk", "aerobic", 30, 10], [addDays(W1, 5), "Cycle", "aerobic", 40, 30]];
const SESS2 = [[W2, "Walk", "aerobic", 40, 32], [addDays(W2, 1), "Strength", "strength", 30, null], [addDays(W2, 3), "Strength", "strength", 20, null], [addDays(W2, 3), "Walk", "aerobic", 35, 24]];
const THU_EVENING = `${THU2}T21:30:00`, SUN_EVENING = `${SUN2}T21:30:00`;
const ASHA = () => person({ sessions: [...SESS0, ...SESS1, ...SESS2], days: [...DAYS0, ...DAYS1, ...DAYS2], sent: THU_EVENING });
const graphAt = (p, today, h = H) => { const w = weekDone({ horizon: h, person: p, today }); return { w, g: thisWeekGraph({ person: p, today, week: w }) }; };

test("the switch is on, and the rows of words are kept behind it", () => {
  assert.equal(HORIZON_WEEK_GRAPHS, true);
  const view = readFileSync(new URL("../src/my-health/views/FiveSteps.tsx", import.meta.url), "utf8");
  assert.match(view, /HORIZON_WEEK_GRAPHS/);
  // the old rows and the old list of past weeks are still there, drawn when the switch is off
  assert.match(view, /week\.rows\.map\(\(r\) => <Done r=\{r\} key=\{r\.key\} \/>\)/);
  assert.match(view, /<PastRow key=\{w\.week\}/);
});

test("a week's days are the app's own days: the days so far, a nought where a day had none", () => {
  const d = weekDays(ASHA(), W2, 4);
  assert.deepEqual(DAY_KEYS, ["steps", "zone1", "zone2", "zone3", "strength"]);
  assert.deepEqual([d.shown, d.dates[0], d.dates[6]], [4, W2, SUN2]);
  assert.deepEqual(d.names, ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"]);
  assert.deepEqual(d.values, { steps: [6400, 6400, 6400, 6400], zone1: [30, 30, 30, 30], zone2: [32, 0, 0, 24], zone3: [8, 0, 0, 6], strength: [0, 30, 0, 20] });
  // a whole week is seven of each
  const whole = weekDays(ASHA(), W1, 7);
  assert.deepEqual(whole.values.strength, [0, 25, 0, 0, 0, 0, 0]);
  assert.deepEqual(whole.values.zone3, [10, 0, 10, 0, 0, 20, 0]);
  // nothing on file: seven noughts, never a gap
  assert.deepEqual(weekDays(person(), W1, 7).values.steps, [0, 0, 0, 0, 0, 0, 0]);
});

test("the days add up to the figure beside them, with the app's zone split and without it", () => {
  const sum = (xs) => xs.reduce((t, x) => t + x, 0);
  const upto = addDays(THU2, 1);
  for (const p of [ASHA(), person({ sessions: [...SESS1, ...SESS2], days: [...DAYS1, ...DAYS2].map(([d, s, z1]) => [d, s, z1]) })]) {
    const d = weekDays(p, W2, 4), done = doneBetween(p, W2, upto, false);
    assert.equal(sum(d.values.steps), done.stepsTotal);
    assert.equal(sum(d.values.zone1), done.zone1);
    assert.equal(sum(d.values.zone2), done.zone2);
    assert.equal(sum(d.values.zone3), done.zone3);
    assert.equal(sum(d.values.strength), done.strengthMin);
    assert.equal(d.values.strength.filter((m) => m > 0).length, done.strength);
  }
  // without the split a day's zone 2 is its sessions' zone 2 minutes, and what its training minutes hold above them is zone 3–5
  const plain = weekDays(person({ sessions: SESS2 }), W2, 4);
  assert.deepEqual([plain.values.zone2, plain.values.zone3], [[32, 0, 0, 24], [8, 0, 0, 11]]);
});

test("the climb adds zone 2 and zone 3–5 up day by day, beside the same days of the week before", () => {
  const p = ASHA();
  const c = climbOf(weekDays(p, W2, 4), weekDays(p, W1, 7));
  assert.deepEqual(c.all, [40, 40, 40, 70]);
  assert.deepEqual(c.zone2, [32, 32, 32, 56]);
  assert.deepEqual(c.trained, [true, false, false, true]);
  assert.deepEqual(c.before, [30, 30, 50, 50, 50, 100, 100]);
  // 70 so far against 50 by the same Thursday of last week
  assert.deepEqual([c.total, c.delta], [70, 20]);
  assert.deepEqual(c.flags, [], "no flag before it is passed");
  // the axis follows the week, and last week where that climbed higher: never a goal
  assert.equal(c.top, 120);
  // nothing arrived for the week before: no dashed line, and nothing to set the climb beside
  const alone = climbOf(weekDays(p, W2, 4), null);
  assert.deepEqual([alone.before, alone.delta, alone.top], [null, null, 84]);
  // nothing done yet: the climb is set beside nothing
  assert.equal(climbOf(weekDays(person(), W2, 4), weekDays(p, W1, 7)).delta, null);
});

test("a flag is planted where the climb crosses it, and only once passed; the figures are the app's", () => {
  assert.deepEqual(ASCENT.flags.map((f) => f.minutes), [150, 300, 610]);
  const days = (z2) => ({ dates: [], names: [], shown: z2.length, values: { steps: [], zone1: [], zone2: z2, zone3: z2.map(() => 0), strength: [] } });
  const c = climbOf(days([100, 60, 0, 150, 0, 200, 110]), null);
  assert.deepEqual(c.all, [100, 160, 160, 310, 310, 510, 620]);
  assert.deepEqual(c.flags.map((f) => [f.label, Math.round(f.at * 1000) / 1000]), [["150", 1.833], ["300", 3.933], ["610", 6.909]]);
  assert.deepEqual(climbOf(days([100, 60, 0, 130]), null).flags.map((f) => f.label), ["150"]);
  assert.equal(climbOf(days([149]), null).flags.length, 0);
  // no ceiling: the axis is above the climb however far it goes
  assert.ok(climbOf(days([400, 400, 400]), null).top > 1200);
});

test("a figure is set beside another only where the words were: not on a nought in a week still running", () => {
  assert.deepEqual(gainOf(70, 50, false), { now: 70, before: 50, delta: 20 });
  assert.deepEqual(gainOf(40, 85, false), { now: 40, before: 85, delta: -45 });
  assert.deepEqual(gainOf(60, 60, false), { now: 60, before: 60, delta: 0 });
  assert.deepEqual(gainOf(60, 0, false), { now: 60, before: 0, delta: 60 });
  assert.equal(gainOf(null, 50, false), null);
  assert.equal(gainOf(70, null, false), null);
  assert.equal(gainOf(0, 50, false), null, "a nought in a week still running says Nothing yet, and no fewer under it");
  // a week that is over says its nought, and the bar shows what the week before did
  assert.deepEqual(gainOf(0, 50, true), { now: 0, before: 50, delta: -50 });
  assert.equal(gainOf(0, 0, true), null);
  assert.deepEqual([gainLabel(1180), gainLabel(-45), gainLabel(0), gainLabel(62, " min")], ["+1,180", "−45", "same", "+62 min"]);
});

test("this week: each bar is the line of words its row carried", () => {
  const { w, g } = graphAt(ASHA(), THU2);
  assert.deepEqual([g.from, g.to, g.today, g.days.shown, g.beside, g.line], [W2, SUN2, 3, 4, "The same days last week", "last week"]);
  for (const r of w.rows) {
    const gain = g.gains[r.key];
    if (!r.compare) { assert.equal(gain, null, r.key); continue; }
    const m = /^(?:([\d,]+) (more|fewer)|Same)/.exec(r.compare);
    assert.ok(m, r.compare);
    assert.equal(gain.delta, m[1] ? Number(m[1].replace(/,/g, "")) * (m[2] === "more" ? 1 : -1) : 0, `${r.key}: ${r.compare}`);
  }
  // all six carried a comparison in this week, so all six were held to it
  assert.deepEqual(DONE_KEYS.filter((k) => g.gains[k]), DONE_KEYS);
  assert.deepEqual(g.gains.steps, { now: 25600, before: 24000, delta: 1600 }, "the total, as the figure beside it is");
  assert.deepEqual(g.gains.strength, { now: 2, before: 1, delta: 1 });
  assert.deepEqual([g.climb.total, g.climb.delta], [70, 20]);
});

test("this week: a row that says Nothing yet has no bar, and nothing arrived draws noughts", () => {
  // no strength session this week, one by the same day of last week
  const p = person({ sessions: [...SESS1, SESS2[0]], days: [...DAYS1, ...DAYS2] });
  const { w, g } = graphAt(p, THU2);
  assert.equal(w.rows.find((r) => r.key === "strength").figure, null);
  assert.equal(g.gains.strength, null);
  assert.deepEqual(g.days.values.strength, [0, 0, 0, 0]);
  // nothing at all has arrived for the week
  const none = graphAt(person({ sessions: SESS1, days: DAYS1 }), THU2);
  assert.equal(none.w.arrived, false);
  assert.deepEqual(DONE_KEYS.map((k) => none.g.gains[k]), [null, null, null, null, null, null]);
  assert.deepEqual([none.g.climb.total, none.g.climb.delta, none.g.dose.done, none.g.dose.delta], [0, null, null, null]);
  // last week is still the dashed line
  assert.equal(none.g.climb.before[6], 100);
});

test("the weekly dose is one bar: the app's goal, the guideline's two figures once passed, last week as a tick", () => {
  // counted from the sessions: 375 this week against 300 by the same Thursday; no goal on file, so the guideline's low figure
  const { g } = graphAt(ASHA(), THU2);
  assert.deepEqual(g.dose, { done: 375, before: 300, delta: 75, goal: PLAN_RULES.dose.lowMetMin, marks: [], scale: 500 });
  // the app's own week row carries the dose and the goal
  const row = { week_start: W2, source: "sync", synced_at: "2026-12-10T09:00:00Z", dose_met_min: 1040, dose_goal_met_min: 600, zone1_min: 120, zone2_min: 56, zone3_min: 14, strength_sessions: 2, strength_min: 50, workouts: 4 };
  const withRow = person({ sessions: [...SESS1, ...SESS2], days: [...DAYS1, ...DAYS2], weeks: [row] });
  const d = graphAt(withRow, THU2).g.dose;
  assert.deepEqual([d.done, d.goal, d.marks, d.scale], [1040, 600, [PLAN_RULES.dose.lowMetMin, PLAN_RULES.dose.highMetMin], 1040]);
  assert.deepEqual([PLAN_RULES.dose.lowMetMin, PLAN_RULES.dose.highMetMin], [500, 1000]);
  // a week whose own row has not arrived takes the last complete week's goal
  assert.equal(goalOf(person({ weeks: [{ ...row, week_start: W1 }] }), W2, THU2), 600);
  assert.equal(goalOf(person(), W2, THU2), 500);
  // the bar is as long as the largest of the three, so last week's tick is never off its end
  const less = graphAt(person({ sessions: [...SESS1, [addDays(W1, 3), "Run", "aerobic", 60, 20], SESS2[0]], days: [...DAYS1, ...DAYS2], sent: THU_EVENING }), THU2).g.dose;
  assert.deepEqual([less.done, less.before, less.delta, less.scale], [200, 600, -400, 600]);
});

test("on Sunday the week is whole: seven days, beside the whole of last week", () => {
  const days2 = week(W2, 6400, 30, [32, 0, 0, 24, 0, 0, 0], [8, 0, 0, 6, 0, 0, 0]);
  const p = person({ sessions: [...SESS1, ...SESS2], days: [...DAYS1, ...days2], sent: SUN_EVENING });
  const { w, g } = graphAt(p, SUN2);
  assert.equal(w.whole, true);
  assert.deepEqual([g.days.shown, g.today, g.beside], [7, 6, "Last week"]);
  // 70 in the week against last week's 100
  assert.deepEqual([g.climb.total, g.climb.delta], [70, -30]);
  assert.deepEqual(g.gains.zone2, { now: 56, before: 60, delta: -4 });
});

test("the week a horizon is set in is drawn whole, from its Monday", () => {
  const { w, g } = graphAt(ASHA(), "2026-11-28");
  assert.deepEqual([w.week, w.from], [null, W0]);
  assert.deepEqual([g.from, g.days.shown, g.today], [W0, 6, 5]);
  assert.deepEqual(g.days.values.zone2, [20, 0, 10, 0, 0, 30]);
  assert.equal(g.climb.total, 65);
});

test("past weeks: the numbered weeks in order, the week before week 1 first, the week still running not drawn", () => {
  const p = ASHA();
  const g = pastGraph({ horizon: H, person: p, today: THU2 });
  assert.equal(g.weeks.length, 12);
  assert.deepEqual(g.weeks.slice(0, 3).map((w) => [w.week, w.from, w.dates, w.finished]), [[1, W1, "Mon 30 Nov to Sun 6 Dec", true], [2, W2, "Mon 7 to Sun 13 Dec", false], [3, W3, "Mon 14 to Sun 20 Dec", false]]);
  assert.deepEqual(g.finished, [1]);
  assert.equal(g.weeks[1].done, null, "the week in progress is a place on the strip and nothing more");
  // the hollow first bar is the whole week before week 1: here, the week the horizon was set in
  assert.deepEqual([g.before.zone2, g.before.zone3, g.before.steps], [60, 5, 5000]);
  assert.deepEqual(stripOf(g, "zone2"), { before: 60, weeks: [60, ...Array(11).fill(null)], max: 60 });
  assert.deepEqual(stripOf(g, "strength").weeks.slice(0, 2), [1, null]);
  assert.deepEqual(stripOf(g, "dose").weeks[0], 500);
  // no week is finished on the first Monday
  assert.deepEqual(pastGraph({ horizon: H, person: p, today: W1 }).finished, []);
  // nothing on file for the week before: no hollow bar
  assert.equal(pastGraph({ horizon: H, person: person({ sessions: SESS1, days: DAYS1 }), today: THU2 }).before, null);
});

test("past weeks: a week set aside has no number and no place on the strips", () => {
  const paused = { ...H, ends_on: addDays(H.ends_on, 7), pauses: [W2] };
  const g = pastGraph({ horizon: paused, person: ASHA(), today: "2026-12-23" });
  assert.equal(g.weeks.length, 12);
  assert.deepEqual(g.weeks.slice(0, 2).map((w) => [w.week, w.from]), [[1, W1], [2, W3]]);
  assert.deepEqual(g.finished, [1, 2]);
});

test("a past week, chosen: Monday's email's rows, each beside the whole week before, and its seven days", () => {
  const p = ASHA();
  const g = pastGraph({ horizon: H, person: p, today: THU2 });
  const v = pastWeekGraph({ horizon: H, person: p, week: g.weeks[0] });
  assert.deepEqual(v.rows, weekEnded({ horizon: H, person: p, weekStart: W1 }).rows, "the page and the email say one week alike");
  assert.deepEqual(v.rows.map((r) => [r.key, r.figure, r.unit, r.extra]), [
    ["steps", "42,000", "in total", "6,000 a day"], ["zone1", "140", "min", null], ["zone2", "60", "min", null], ["zone3", "40", "min", null], ["strength", "1", "session", "25 min"], ["dose", "500", "MET-min", null],
  ]);
  assert.deepEqual(v.gains.steps, { now: 42000, before: 35000, delta: 7000 });
  assert.deepEqual(v.gains.zone2, { now: 60, before: 60, delta: 0 });
  assert.deepEqual(v.gains.zone3, { now: 40, before: 5, delta: 35 });
  assert.deepEqual(v.gains.strength, { now: 1, before: 0, delta: 1 });
  assert.deepEqual(v.gains.dose, { now: 500, before: 500, delta: 0 });
  assert.equal(v.days.shown, 7);
  assert.deepEqual([v.climb.total, v.climb.delta, v.climb.before[6]], [100, 35, 65]);
  assert.equal(v.sessions.length, 4);
});

test("a finished week says its nought, and the bar shows what the week before did", () => {
  // week 2 with no strength session, after a week 1 with one
  const days2 = week(W2, 6400, 30, [32, 0, 0, 24, 0, 0, 0], [8, 0, 0, 6, 0, 0, 0]);
  const p = person({ sessions: [...SESS1, SESS2[0], SESS2[3]], days: [...DAYS1, ...days2] });
  const g = pastGraph({ horizon: H, person: p, today: "2026-12-16" });
  assert.deepEqual(g.finished, [1, 2]);
  const v = pastWeekGraph({ horizon: H, person: p, week: g.weeks[1] });
  assert.equal(v.rows.find((r) => r.key === "strength").figure, NONE);
  assert.deepEqual(v.gains.strength, { now: 0, before: 1, delta: -1 });
  // week 1 had nothing arrive for the week before it: every figure stands alone
  const first = pastWeekGraph({ horizon: H, person: p, week: g.weeks[0] });
  assert.deepEqual(DONE_KEYS.map((k) => first.gains[k]), [null, null, null, null, null, null]);
  assert.equal(first.climb.before, null);
});

// ── a finished week, read once for the page and for Monday's email (the founder, 7 December 2026) ──

test("a finished week is read once: Monday's email and the page's opened week are the same reading", () => {
  const p = ASHA();
  const e = endedWeekGraph({ horizon: H, person: p, weekStart: W1 });
  const ended = weekEnded({ horizon: H, person: p, weekStart: W1 });
  assert.deepEqual(e.ended, ended);
  // the page's opened past week is this reading and nothing else
  const v = pastWeekGraph({ horizon: H, person: p, week: pastGraph({ horizon: H, person: p, today: THU2 }).weeks[0] });
  assert.deepEqual([v.rows, v.gains, v.days, v.climb], [e.ended.rows, e.gains, e.days, e.climb]);
  // each bar is the line of words its row carries in the email
  for (const r of ended.rows) {
    const gain = e.gains[r.key];
    if (!r.compare) { assert.equal(gain, null, r.key); continue; }
    const m = /^(?:([\d,]+) (more|fewer)|Same)/.exec(r.compare);
    assert.ok(m, r.compare);
    assert.equal(gain.delta, m[1] ? Number(m[1].replace(/,/g, "")) * (m[2] === "more" ? 1 : -1) : 0, `${r.key}: ${r.compare}`);
  }
  assert.deepEqual([e.days.shown, e.days.dates[0], e.days.values.zone2], [7, W1, [20, 0, 10, 0, 0, 30, 0]]);
  assert.deepEqual([e.climb.total, e.climb.delta, e.climb.before[6]], [100, 35, 65]);
  // the dose the email draws: the week's own, last week's as the tick, the guideline's low figure where the app kept no goal
  assert.deepEqual(e.dose, { done: 500, before: 500, delta: 0, goal: PLAN_RULES.dose.lowMetMin, marks: [PLAN_RULES.dose.lowMetMin], scale: 500 });
});

test("a finished week: the app's own week row gives the dose and the goal of THAT week", () => {
  const row = { week_start: W1, source: "sync", synced_at: "2026-12-07T02:00:00Z", dose_met_min: 790, dose_goal_met_min: 1000, zone1_min: 140, zone2_min: 60, zone3_min: 40, strength_sessions: 1, strength_min: 25, workouts: 4 };
  const later = { ...row, week_start: W2, dose_met_min: 300, dose_goal_met_min: 600 };
  const e = endedWeekGraph({ horizon: H, person: person({ sessions: [...SESS0, ...SESS1], days: [...DAYS0, ...DAYS1], weeks: [row, later] }), weekStart: W1 });
  assert.deepEqual([e.dose.done, e.dose.goal, e.dose.marks, e.dose.scale], [790, 1000, [PLAN_RULES.dose.lowMetMin], 1000]);
});

test("a finished week: the week a horizon was set in is whole from its Monday, and a week it has no day in is null", () => {
  const p = ASHA();
  const e = endedWeekGraph({ horizon: H, person: p, weekStart: W0 });
  assert.deepEqual([e.ended.week, e.ended.from, e.ended.whole, e.days.shown], [null, W0, true, 7]);
  assert.deepEqual(e.days.values.zone2, [20, 0, 10, 0, 0, 30, 0]);
  // nothing arrived for the week before it: every figure stands alone, and the climb has no dashed line
  assert.deepEqual(DONE_KEYS.map((k) => e.gains[k]), [null, null, null, null, null, null]);
  assert.deepEqual([e.climb.total, e.climb.before, e.climb.delta], [65, null, null]);
  assert.equal(endedWeekGraph({ horizon: H, person: p, weekStart: "2026-11-16" }), null);
  assert.equal(endedWeekGraph({ horizon: H, person: p, weekStart: addDays(H.ends_on, 1) }), null);
});

test("a finished week: a short last week is its own days, beside the same days a week earlier", () => {
  // a horizon that ends on a Wednesday: its last stretch is Monday to Wednesday of week 2
  const short = { ...H, ends_on: addDays(W2, 2) };
  const days2 = week(W2, 6400, 30, [32, 0, 0, 24, 0, 0, 0], [8, 0, 0, 6, 0, 0, 0]);
  const p = person({ sessions: [...SESS1, ...SESS2], days: [...DAYS1, ...days2] });
  const e = endedWeekGraph({ horizon: short, person: p, weekStart: W2 });
  assert.deepEqual([e.ended.short, e.ended.whole, e.ended.from, e.ended.to], ["last", false, W2, addDays(W2, 2)]);
  assert.deepEqual([e.days.shown, e.days.values.zone2], [3, [32, 0, 0]]);
  // 40 by Wednesday against 50 by last week's Wednesday; the dashed line is still the whole week before
  assert.deepEqual([e.climb.total, e.climb.delta, e.climb.before.length], [40, -10, 7]);
  assert.deepEqual(e.gains.zone2, { now: 32, before: 30, delta: 2 });
});

test("a finished week: the days agree with the figure beside them when the app sent the week day by day, and say so when they do not", () => {
  // the days are the app's own, and no week row says otherwise: every strip adds up to its figure
  const e = endedWeekGraph({ horizon: H, person: ASHA(), weekStart: W1 });
  assert.deepEqual(e.agree, { steps: true, zone1: true, zone2: true, zone3: true, strength: true });
  // the app's week row says the week's zone minutes, and no day of it carries a split: the days come from the sessions
  // (20 + 10 + 30 of zone 2, and what the sessions hold above it), which is not what the week row says
  const row = { week_start: W1, source: "sync", synced_at: "2026-12-07T02:00:00Z", dose_met_min: 790, dose_goal_met_min: 1000, zone1_min: 140, zone2_min: 85, zone3_min: 0, strength_sessions: 1, strength_min: 25, workouts: 4, steps: 42000 };
  const bare = DAYS1.map(([day, steps]) => [day, steps]);
  const g = endedWeekGraph({ horizon: H, person: person({ sessions: SESS1, days: bare, weeks: [row] }), weekStart: W1 });
  assert.deepEqual(g.ended.rows.filter((r) => ["zone1", "zone2", "zone3"].includes(r.key)).map((r) => r.figure), ["140", "85", NONE]);
  assert.deepEqual(g.agree, { steps: true, zone1: false, zone2: false, zone3: false, strength: true });
  // a rounding apart is still agreement; more is not
  assert.equal(DAYS_AGREE_WITHIN, 3);
  const near = endedWeekGraph({ horizon: H, person: person({ sessions: SESS1, days: DAYS1, weeks: [{ ...row, zone1_min: 138, zone2_min: 62, zone3_min: 44 }] }), weekStart: W1 });
  assert.deepEqual([near.agree.zone1, near.agree.zone2, near.agree.zone3], [true, true, false]);
  // nothing on file for the week: nothing agrees, because there is no figure to agree with
  const empty = endedWeekGraph({ horizon: H, person: person(), weekStart: W1 });
  assert.deepEqual(empty.agree, { steps: false, zone1: false, zone2: false, zone3: false, strength: false });
});

// ── a drawing never contradicts its figure (the founder, 7 December 2026: "Yes, fix the page") ──

const ALL_DRAWN = { steps: true, zone1: true, zone2: true, zone3: true, strength: true };
// the app's own row for a week: its zone minutes are the week's figures, whatever the days say
const ROW1 = { week_start: W1, source: "sync", synced_at: "2026-12-07T02:00:00Z", dose_met_min: 790, dose_goal_met_min: 1000, zone1_min: 140, zone2_min: 85, zone3_min: 0, strength_sessions: 1, strength_min: 25, workouts: 4, steps: 42000 };
const ROW2 = { ...ROW1, week_start: W2, synced_at: "2026-12-10T02:00:00Z", dose_met_min: 400, zone1_min: 120, zone2_min: 90, zone3_min: 30, strength_sessions: 2, strength_min: 50, workouts: 4 };
const stepsOnly = (days) => days.map(([day, steps]) => [day, steps]);

test("the line for what is left out names it, one or several, and is null for none", () => {
  assert.equal(leftOutLine([]), null);
  assert.equal(leftOutLine(["zone2"]), "Shown as a total only: Zone 2. Its days did not reach Verve in full.");
  assert.equal(leftOutLine(["zone2", "zone3"]), "Shown as totals only: Zone 2 and Zone 3–5. Their days did not reach Verve in full.");
  assert.equal(leftOutLine(["zone1", "zone2", "zone3"]), "Shown as totals only: Zone 1, Zone 2 and Zone 3–5. Their days did not reach Verve in full.");
});

test("this week: everything is drawn when the app sent the week day by day, and when nothing has arrived", () => {
  const { g } = graphAt(ASHA(), THU2);
  assert.deepEqual(g.drawn, { strips: ALL_DRAWN, climb: true, left: [], line: null });
  // nothing at all for the week: noughts beside no figure contradict nothing, so the empty week is still drawn
  const none = graphAt(person({ sessions: SESS1, days: DAYS1 }), THU2);
  assert.equal(none.w.arrived, false);
  assert.deepEqual(none.g.drawn, { strips: ALL_DRAWN, climb: true, left: [], line: null });
});

test("this week: a strip whose days do not add up to its row's figure is not drawn, nor the climb, and one line says so", () => {
  // the app's row says the week so far; no day carries a zone split, so the days would come from the sessions
  const p = person({ sessions: [...SESS1, ...SESS2], days: [...stepsOnly(DAYS1), ...stepsOnly(DAYS2)], weeks: [ROW2] });
  const { w, g } = graphAt(p, THU2);
  // the rows say the app's figures
  assert.deepEqual(["zone1", "zone2", "zone3", "strength"].map((k) => w.rows.find((r) => r.key === k).figure), ["120", "90", "30", "2"]);
  // the sessions' days say 56 of zone 2 and 19 above it: not 90 and 30. Zone 1 has no day at all. Steps and strength add up
  assert.deepEqual([g.days.values.zone2, g.days.values.zone3], [[32, 0, 0, 24], [8, 0, 0, 11]]);
  assert.deepEqual(g.drawn.strips, { steps: true, zone1: false, zone2: false, zone3: false, strength: true });
  assert.equal(g.drawn.climb, false);
  assert.deepEqual(g.drawn.left, ["zone1", "zone2", "zone3"]);
  assert.equal(g.drawn.line, "Shown as totals only: Zone 1, Zone 2 and Zone 3–5. Their days did not reach Verve in full.");
  // a zone that is not drawn keeps its figure and loses the bar beside the same days of last week: that bar is counted
  // from the days, which are not the figure's (the sessions say 19 above zone 2 where the row says 30)
  assert.deepEqual([g.gains.zone1, g.gains.zone2, g.gains.zone3], [null, null, null]);
  // steps and strength add up, so their bars stay; and the dose is not one of the five
  assert.ok(g.gains.steps && g.gains.strength);
  // on Sunday the week is whole: every bar is the two weeks' own figures, so a zone left out keeps its bar
  const sun = person({ sessions: [...SESS1, ...SESS2], days: [...stepsOnly(DAYS1), ...stepsOnly(week(W2, 6400, 30, [0, 0, 0, 0, 0, 0, 0], [0, 0, 0, 0, 0, 0, 0]))], weeks: [ROW1, ROW2], sent: SUN_EVENING });
  const whole = graphAt(sun, SUN2);
  assert.equal(whole.w.whole, true);
  assert.equal(whole.g.drawn.strips.zone2, false);
  assert.deepEqual(whole.g.gains.zone2, { now: 90, before: 85, delta: 5 });
});

test("drawnOf: one zone out is the climb out; a rounding apart is still drawn; days beside no figure are not", () => {
  const d = weekDays(ASHA(), W1, 7), done = doneBetween(ASHA(), W1, W2, true);
  assert.deepEqual(drawnOf(d, done), { strips: ALL_DRAWN, climb: true, left: [], line: null });
  const near = drawnOf(d, { ...done, zone2: done.zone2 + DAYS_AGREE_WITHIN });
  assert.equal(near.climb, true);
  const off = drawnOf(d, { ...done, zone3: done.zone3 + DAYS_AGREE_WITHIN + 1 });
  assert.deepEqual([off.strips.zone2, off.strips.zone3, off.climb, off.left], [true, false, false, ["zone3"]]);
  assert.equal(off.line, "Shown as a total only: Zone 3–5. Its days did not reach Verve in full.");
  // bars beside a row that says there is nothing would be a contradiction too
  assert.deepEqual(drawnOf(d, { ...done, zone1: null }).left, ["zone1"]);
  assert.deepEqual(drawnOf(d, null).left, DAY_KEYS);
});

test("a past week, opened: drawn where the email draws it, and an empty week keeps its dashes", () => {
  const g = pastGraph({ horizon: H, person: ASHA(), today: THU2 });
  const v = pastWeekGraph({ horizon: H, person: ASHA(), week: g.weeks[0] });
  assert.deepEqual(v.drawn, { strips: ALL_DRAWN, climb: true, left: [], line: null });
  // the week row says the zones and the days carry no split: the page leaves out what the email leaves out
  const p = person({ sessions: SESS1, days: stepsOnly(DAYS1), weeks: [ROW1] });
  const e = endedWeekGraph({ horizon: H, person: p, weekStart: W1 });
  assert.deepEqual(e.drawn.strips, e.agree);
  assert.deepEqual([e.drawn.climb, e.drawn.left], [false, ["zone1", "zone2", "zone3"]]);
  const opened = pastWeekGraph({ horizon: H, person: p, week: pastGraph({ horizon: H, person: p, today: THU2 }).weeks[0] });
  assert.deepEqual(opened.drawn, e.drawn);
  // nothing on file for the week: the email draws nothing; the page draws its noughts beside "None", as it did
  const empty = endedWeekGraph({ horizon: H, person: person(), weekStart: W1 });
  assert.deepEqual([empty.drawn.strips, empty.drawn.climb, empty.drawn.line], [ALL_DRAWN, true, null]);
});

test("the dashed line is the week before only where THAT week's days add up to its own figures", () => {
  // week 1's row says 85 and 0, and its days come from the sessions (60 and 40): no dashed line under week 2's climb
  const mixed = person({ sessions: [...SESS1, ...SESS2], days: [...stepsOnly(DAYS1), ...DAYS2], weeks: [ROW1] });
  const { g } = graphAt(mixed, THU2);
  assert.deepEqual([g.climb.total, g.climb.before, g.climb.delta], [70, null, null]);
  // this week's own days were sent, so it is drawn
  assert.equal(g.drawn.climb, true);
  // sent alike, the week before is the dashed line, as it was
  const alike = graphAt(ASHA(), THU2).g;
  assert.deepEqual([alike.climb.before[6], alike.climb.delta], [100, 20]);
  // and the same for a finished week: week 2 whole, beside a week 1 whose days do not add up
  const row2 = { ...ROW2, zone2_min: 56, zone3_min: 14, zone1_min: 210 };
  const days2 = week(W2, 6400, 30, [32, 0, 0, 24, 0, 0, 0], [8, 0, 0, 6, 0, 0, 0]);
  const e = endedWeekGraph({ horizon: H, person: person({ sessions: [...SESS1, ...SESS2], days: [...stepsOnly(DAYS1), ...days2], weeks: [ROW1, row2], sent: SUN_EVENING }), weekStart: W2 });
  assert.deepEqual([e.drawn.climb, e.climb.total, e.climb.before, e.climb.delta], [true, 70, null, null]);
  // the bar beside the week before is still the two week rows
  assert.deepEqual(e.gains.zone2, { now: 56, before: 85, delta: -29 });
});

test("the page draws only what `drawn` allows, and says the line for the rest", () => {
  const view = readFileSync(new URL("../src/my-health/views/WeekGraphs.tsx", import.meta.url), "utf8");
  // this week: the climb, each strip, the axis and the line
  assert.match(view, /show=\{g\.drawn\.climb\}/);
  assert.match(view, /g\.drawn\.strips\[k\] \? <DayStrip /);
  assert.match(view, /<LeftOut line=\{g\.drawn\.line\} \/>/);
  // an opened past week: the same
  assert.match(view, /show=\{v\.drawn\.climb\}/);
  assert.match(view, /const strips = DAY_KEYS\.filter\(\(k\) => v\.drawn\.strips\[k\]\)/);
  assert.match(view, /<LeftOut line=\{v\.drawn\.line\} \/>/);
  // the words are the reading's, not the view's
  assert.doesNotMatch(view.replace(/\/\*[\s\S]*?\*\//g, ""), /did not reach Verve/);
});

test("past weeks lead with the weekly dose; an opened week runs steps, the zones, the climb, then strength", () => {
  const view = readFileSync(new URL("../src/my-health/views/WeekGraphs.tsx", import.meta.url), "utf8");
  // the strips across the weeks: the dose first, and every one of weekDone's six, once
  const order = JSON.parse(view.match(/const PAST_ORDER: DoneKey\[\] = (\[[^\]]+\]);/)[1]);
  assert.deepEqual(order, ["dose", "steps", "zone1", "zone2", "zone3", "strength"]);
  assert.deepEqual([...order].sort(), [...DONE_KEYS].sort());
  assert.match(view, /\{PAST_ORDER\.map\(\(k\) => \{/);
  // an opened week: the days before the climb, the climb, the days after it; strength is the one that comes after
  assert.deepEqual(JSON.parse(view.match(/const AFTER_CLIMB: DayKey\[\] = (\[[^\]]+\]);/)[1]), ["strength"]);
  const opened = view.slice(view.indexOf('data-graph="week-open"'));
  const at = (x) => { const i = opened.indexOf(x); assert.ok(i >= 0, x); return i; };
  assert.ok(at("{lead.map(dayRow)}") < at(`<Hero cards={cards} title="The week's climb"`) && at(`<Hero cards={cards} title="The week's climb"`) < at("{after.map(dayRow)}"));
  assert.ok(at("{after.map(dayRow)}") < at("Sessions that week"));
  // with no climb drawn nothing comes after it: the days stay in one block
  assert.match(view, /const after = v\.drawn\.climb \? strips\.filter\(\(k\) => AFTER_CLIMB\.includes\(k\)\) : \[\];/);
});

test("this week runs as past weeks do: the dose, steps and the zones, the climb, then strength", () => {
  const view = readFileSync(new URL("../src/my-health/views/WeekGraphs.tsx", import.meta.url), "utf8");
  const from = view.indexOf("export function ThisWeekGraphs"), to = view.indexOf("export function PastWeekGraphs");
  assert.ok(from > 0 && to > from);
  const week = view.slice(from, to), drawn = week.slice(week.indexOf('data-five="week-graphs"'));
  const at = (x) => { const i = drawn.indexOf(x); assert.ok(i >= 0, x); return i; };
  // top to bottom: the dose in its own box, the rows before the climb, the climb, the rows after it
  assert.ok(at("<Dose ") < at("{block(lead)}"));
  assert.ok(at("{block(lead)}") < at(`<Hero cards={cards} title="This week's climb"`));
  assert.ok(at(`<Hero cards={cards} title="This week's climb"`) < at("{block(after)}"));
  // the dose is not inside the climb's box any more: the climb's box holds the climb alone
  assert.match(drawn, /<Hero cards=\{cards\} title="This week's climb"[^>]*show=\{g\.drawn\.climb\} by=\{g\.by\} \/>/);
  // the same split as an opened past week (AFTER_CLIMB), and one block where the climb is not drawn
  assert.match(week, /const after = g\.drawn\.climb \? DAY_KEYS\.filter\(\(k\) => AFTER_CLIMB\.includes\(k\)\) : \[\];/);
  assert.match(week, /const lead = DAY_KEYS\.filter\(\(k\) => !after\.includes\(k\)\);/);
  // every row keeps its figure, drawn or not: the rows are DAY_KEYS, never only the strips that are drawn
  assert.match(week, /\{keys\.map\(\(k\) => \{/);
  // what is left out is said once, under the last block
  assert.equal(week.split("<LeftOut line={g.drawn.line} />").length - 1, 2);
  assert.match(week, /\{after\.length \? null : <LeftOut line=\{g\.drawn\.line\} \/>\}/);
  // weekDone's own order of the five has strength last, so the two tabs read alike
  assert.deepEqual([...DAY_KEYS], ["steps", "zone1", "zone2", "zone3", "strength"]);
});

test("a day of a strip shows its number: under a mouse, or with a tap, one at a time", () => {
  const view = readFileSync(new URL("../src/my-health/views/WeekGraphs.tsx", import.meta.url), "utf8");
  // both weeks hand their strips the one day on show
  assert.equal((view.match(/hot=\{hot\} onHot=\{setHot\}/g) ?? []).length, 2);
  assert.equal((view.match(/const \[hot, setHot\] = useHot\(\);/g) ?? []).length, 2);
  // a mouse shows it by resting and puts it away by leaving; a finger with a tap; a day still to come shows nothing
  assert.match(view, /onPointerEnter=\{v == null \? undefined : \(e\) => \{ if \(e\.pointerType === "mouse"\) onHot\(\{ k, i \}\); \}\}/);
  assert.match(view, /onPointerLeave=\{v == null \? undefined : \(e\) => \{ if \(e\.pointerType === "mouse"\) onHot\(null\); \}\}/);
  assert.match(view, /onPointerDown=\{v == null \? undefined : \(e\) => \{ if \(e\.pointerType !== "mouse"\) onHot\(on \? null : \{ k, i \}\); \}\}/);
  // the number is the site's row figure, with the day and the unit; a day with none says None
  const tip = view.slice(view.indexOf("function DayTip("), view.indexOf("function DayStrip("));
  assert.match(tip, /<span class="t-figure-row text-text">\{n\(v\)\}<\/span>/);
  assert.match(tip, /\{NONE\}/);
  assert.match(view, /unit = k === "steps" \? "steps" : "min"/);
  // the browser's own slow label is gone from a day: the number is the one above
  assert.doesNotMatch(view.slice(view.indexOf("function DayStrip("), view.indexOf("function DayAxis(")), /title=/);
});

test("no figure to reach is written into the drawing: the flags and the dose's two figures are data", () => {
  const view = readFileSync(new URL("../src/my-health/views/WeekGraphs.tsx", import.meta.url), "utf8").replace(/\/\*[\s\S]*?\*\//g, "").replace(/\/\/.*$/gm, "");
  for (const n of ["150", "300", "610", "500", "1000", "1,000"]) assert.doesNotMatch(view, new RegExp(`(?<![\\d.#])${n}(?![\\d.%])`), n);
  // a figure is one of the site's two figure styles, never a size written by hand
  assert.doesNotMatch(view, /font-mono text-\[/);
  // nothing here is asked: no "of", "short" or "reached", and never "met" for a goal
  assert.doesNotMatch(view, /\breached\b|\bshort of\b|\bgoal met\b/i);
});
