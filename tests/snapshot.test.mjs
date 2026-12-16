// The Snapshot (the founder, 16 December 2026: "should we lead the horizon with the snapshot page ... snapshot becomes
// the default page where each user lands"; approved with "yes, build it, website first and then the email"): what has
// been added up, the climb across the weeks, and how far ahead of the start that is. Every figure is invented. `npm test`.
import { test } from "node:test";
import assert from "node:assert/strict";
import { derivePerson } from "../src/my-health/derive/person.ts";
import { addDays } from "../src/my-health/derive/format.ts";
import { twelveWeeksFrom } from "../src/my-health/horizon/fiveSteps.ts";
import { doneBetween, weekDone } from "../src/my-health/horizon/weekDone.ts";
import { pastGraph } from "../src/my-health/horizon/weekGraphs.ts";
import { DAYS_FOR_A_WEEK, SUM_KEYS, leadOf, placeOf, snapshotOf, weeksBefore, windowOf } from "../src/my-health/horizon/snapshot.ts";

const W1 = "2026-11-30", W2 = "2026-12-07", W3 = "2026-12-14", WED3 = "2026-12-16", BEFORE = addDays(W1, -28);
const H = { ...twelveWeeksFrom(W1), title: "Gain muscle and build fitness" };   // set on a Monday: that day is day 1
const SAT = { ...twelveWeeksFrom("2026-11-28"), title: "Lose weight" };          // set on a Saturday: two days before week 1

/**
 * Asha, invented. A week is { monday, steps a day, z1, z2, z3 (minutes a day, seven), strength: [day, minutes], rhr, hrv,
 * sleep, shown }: `shown` days of it have arrived. Each day with zone minutes is one logged walk of that length. `sent`
 * is when the app last sent her days, a local time: from nine in the evening that day counts as whole.
 */
function person(weeks, { source = "Band", rows = [], sent = null } = {}) {
  const activities = [], signals = [];
  for (const w of weeks) for (let i = 0; i < (w.shown ?? 7); i++) {
    const day = addDays(w.monday, i), z = [w.z1?.[i] ?? 0, w.z2?.[i] ?? 0, w.z3?.[i] ?? 0], min = z[0] + z[1] + z[2];
    signals.push({ day, ...(sent ? { updated_at: sent } : {}), steps: w.steps, zone1_min: z[0], zone2_min: z[1], zone3_min: z[2], ...(w.rhr ? { resting_hr: w.rhr } : {}), ...(w.hrv ? { hrv_night_ms: w.hrv, hrv_source: w.source ?? source, hrv_method: "rmssd" } : {}), ...(w.sleep ? { sleep_minutes: w.sleep } : {}) });
    if (min) activities.push({ timestamp: `${day}T07:00:00`, activity_name: "Walk", activity_type: "aerobic", intensity_category: "moderate", duration_minutes: min, met_minutes: min * 5, zone2_minutes: z[1] });
  }
  for (const w of weeks) for (const [i, m] of w.strength ?? []) activities.push({ timestamp: `${addDays(w.monday, i)}T18:00:00`, activity_name: "Strength", activity_type: "strength", intensity_category: "moderate", duration_minutes: m, met_minutes: m * 4 });
  return derivePerson({
    generated_at: WED3, me: { id: "u1", email: "x@y", profile: null, role: null }, people: [], grants_to_me: [],
    person: { id: "p1", owner_id: "u1", account_id: "u1", name: "Asha", born_year: 1981 },
    labs: [], imaging: [], reports: [], files: [], weeks: rows, web_crf: [], web_body: [], app_labs: [], activities, waist: [], app_crf: [],
    profile: { weekly_met_hours_goal: 15, height_cm: 162, sex: "female", age: 45 },
    signals, weights: [], note: null, sharing: [], sharing_pros: [], invites: [], asked: [], requests: [], ai: { summary: null, consent: null },
  });
}
const on = (pairs) => Array.from({ length: 7 }, (_, i) => pairs[i] ?? 0);
// the four weeks before: 7,000 steps a day, 60 / 48 / 14 minutes, one strength session
const before = (over = {}) => [0, 1, 2, 3].map((k) => ({ monday: addDays(BEFORE, 7 * k), steps: 7000, z1: on({ 1: 30, 4: 30 }), z2: on({ 1: 24, 4: 24 }), z3: on({ 4: 14 }), strength: [[2, 25]], rhr: 61, hrv: 38, sleep: 400, ...over }));
const ONE = { monday: W1, steps: 8000, z1: on({ 1: 40, 5: 40 }), z2: on({ 1: 30, 5: 42 }), z3: on({ 5: 18 }), strength: [[0, 30], [3, 32]], rhr: 59, hrv: 38, sleep: 396 };
const TWO = { monday: W2, steps: 8600, z1: on({ 0: 40, 5: 40 }), z2: on({ 0: 44, 5: 44 }), z3: on({ 0: 6, 5: 20 }), strength: [[1, 34], [4, 37]], rhr: 57, hrv: 37, sleep: 398 };
const THREE = { monday: W3, steps: 8800, z1: on({ 0: 25 }), z2: on({ 0: 34, 2: 22 }), z3: on({ 0: 9, 2: 6 }), strength: [[1, 36]], shown: 3 };
const ASHA = (sent = `${WED3}T21:30:00`) => person([...before(), ONE, TWO, THREE], { sent });
const at = (p, today, h = H, you = true) => snapshotOf({ horizon: h, person: p, today, you });
const sum = (s, k) => s.sums.find((x) => x.key === k);

// ── where it stands ──

test("the strip: day 17 of 84, two weeks full and the third part-way", () => {
  const p = placeOf(H, WED3);
  assert.deepEqual([p.day, p.days, p.week, p.weeks, p.ends, p.begins, p.over], [17, 84, 3, 12, "Ends 21 February", null, false]);
  assert.deepEqual(p.fills.slice(0, 4), [1, 1, 3 / 7, 0]);
  assert.equal(p.fills.length, 12);
  assert.equal(placeOf(H, W1).day, 1);
  const last = placeOf(H, "2027-02-21"), after = placeOf(H, "2027-03-03");
  assert.deepEqual([last.day, last.over, last.ends], [84, false, "Ends 21 February"]);
  assert.deepEqual([after.day, after.week, after.over, after.ends], [84, null, true, "Ended 21 February"]);
});

test("before the first Monday no day is counted, and the page says when week 1 starts", () => {
  const p = placeOf(SAT, "2026-11-29");
  assert.deepEqual([p.day, p.week, p.begins], [null, null, "Week 1 starts on Monday 30 November"]);
  assert.ok(p.fills.every((f) => f === 0));
});

// ── added up ──

test("added up is the weeks of the page added up: each finished week as Past weeks reads it, and this week as This week does", () => {
  const p = ASHA(), s = at(p, WED3), g = pastGraph({ horizon: H, person: p, today: WED3 }), w = weekDone({ horizon: H, person: p, today: WED3 });
  const weeks = [...g.weeks.filter((x) => x.finished).map((x) => x.done), doneBetween(p, W3, addDays(W3, 7), true)];
  const of = { steps: (d) => d.stepsTotal, dose: (d) => d.dose, strength: (d) => d.strengthMin, zone1: (d) => d.zone1, zone2: (d) => d.zone2, zone3: (d) => d.zone3 };
  for (const k of SUM_KEYS) assert.equal(sum(s, k).total, weeks.reduce((t, d) => t + of[k](d), 0), k);
  assert.deepEqual([sum(s, "steps").total, sum(s, "strength").total, sum(s, "strength").sub, sum(s, "zone2").total], [56000 + 60200 + 26400, 169, "5 sessions", 216]);
  // what this week added is this week's own figure on the next tab
  assert.equal(sum(s, "steps").add, `+${w.rows.find((r) => r.key === "steps").figure} this week`);
  assert.equal(sum(s, "zone2").add, `+${w.rows.find((r) => r.key === "zone2").figure} this week`);
  assert.deepEqual([s.phase, s.title, s.line], ["weeks", "Added up since you started", null]);
});

test("a week that has added nothing yet says so in grey, and takes nothing away", () => {
  const s = at(person([...before(), ONE, TWO]), W3);
  for (const k of SUM_KEYS) assert.deepEqual([sum(s, k).add, sum(s, k).added], ["None this week", false], k);
  assert.equal(sum(s, "steps").total, 56000 + 60200);
});

test("day 1: counting from today, a nought is a beginning and not a None, and no figure is said twice", () => {
  const s = at(person([...before(), { monday: W1, steps: 3240, shown: 1 }]), W1);
  assert.deepEqual([s.phase, s.title], ["day-one", "Counting from today"]);
  assert.deepEqual([sum(s, "steps").total, sum(s, "steps").add, sum(s, "steps").added], [3240, "so far today", true]);
  for (const k of ["dose", "strength", "zone1", "zone2", "zone3"]) assert.deepEqual([sum(s, k).total, sum(s, k).add], [0, null], k);
  assert.equal(sum(s, "strength").sub, "", "no '0 sessions'");
  assert.deepEqual([s.climbTitle, s.climb.total, s.climb.delta, s.climb.all], ["Your climb starts here", 0, null, [0]]);
});

test("the rest of week 1 says what today added, since this week is the whole of it", () => {
  const s = at(person([...before(), { ...ONE, shown: 4 }]), addDays(W1, 3));
  assert.deepEqual([s.phase, s.title], ["first-week", "Added up since you started"]);
  assert.equal(sum(s, "steps").add, "+8,000 today");
  assert.equal(sum(s, "strength").add, "+32 today");
  assert.equal(sum(s, "zone2").add, "None today");
});

test("between Start and the first Monday: the week so far, whole, and nothing is counted towards the twelve", () => {
  const p = person([...before().slice(0, 3), { monday: "2026-11-23", steps: 5000, z2: on({ 5: 20 }), shown: 7 }]), s = at(p, "2026-11-29", SAT);
  assert.deepEqual([s.phase, s.title, s.climb], ["before", "This week so far", null]);
  assert.equal(s.line, "Yours to keep. Week 1 starts on Monday 30 November, and the adding up starts with it.");
  assert.equal(sum(s, "steps").total, 35000);
  // and on that Monday the counting begins again from nothing
  assert.equal(sum(at(p, W1, SAT), "steps").total, 0);
});

test("once the weeks are over the totals stand, with nothing added this week", () => {
  const s = at(ASHA("2027-02-28T09:00:00"), "2027-03-01");
  assert.deepEqual([s.phase, s.title, s.climbTitle], ["over", "Added up over your 12 weeks", "Your climb"]);
  for (const x of s.sums) assert.equal(x.add, null);
  assert.match(s.ahead.line, /^An average week of the 12, beside the 4 weeks before you started\.$/);
  // a phone that went quiet in week 3 has sent two whole weeks, and the average is not called the twelve's
  assert.match(at(ASHA(), "2027-03-01").ahead.line, /^An average week so far, /);
});

// ── the climb ──

test("the climb ends at the two zones' totals, and each week at its own figure", () => {
  const s = at(ASHA(), WED3), c = s.climb;
  assert.equal(c.all.length, 17);
  assert.equal(Math.round(c.all[16]), sum(s, "zone2").total + sum(s, "zone3").total);
  assert.equal(Math.round(c.zone2[16]), sum(s, "zone2").total);
  assert.deepEqual(c.shown.map((w) => [w.week, w.minutes, w.now]), [[1, 90, false], [2, 114, false], [3, 71, true], [4, null, false]]);
  assert.equal(Math.round(c.all[6]), 90);
  for (let i = 1; i < c.all.length; i++) assert.ok(c.all[i] >= c.all[i - 1] && c.all[i] >= c.zone2[i], "it never comes down, and zone 2 is inside it");
});

test("the dashed line is an average week before Start, a day at a time, and the gap is beside it", () => {
  const c = at(ASHA(), WED3).climb;
  assert.equal(c.pace, 62 / 7);
  assert.equal(c.delta, 275 - Math.round((62 / 7) * 17));
  assert.equal(c.paceWord, "Your pace before you started");
  assert.ok(c.top >= (62 / 7) * 28 && c.top >= 275, "both fit");
});

test("the chart holds two weeks, then four, then eight, then all of them", () => {
  assert.deepEqual([1, 2, 3, 4, 5, 8, 9, 12].map((w) => windowOf(w, 12)), [2, 2, 4, 4, 8, 8, 12, 12]);
  assert.equal(windowOf(13, 13), 13);
  assert.equal(windowOf(3, 3), 3);
});

test("a week whose days did not arrive in full still ends at its own figure, spread evenly", () => {
  // the app's week row says 100 and 20; only Monday's 30 arrived as a day
  const row = { week_start: W1, source: "sync", synced_at: "2026-12-07T05:00:00Z", zone1_min: 50, zone2_min: 100, zone3_min: 20, strength_sessions: 0, strength_min: 0, dose_met_min: 700, workouts: 4 };
  const c = at(person([...before(), { monday: W1, steps: 6000, z2: on({ 0: 30 }) }], { rows: [row] }), W2).climb;
  assert.equal(c.shown[0].minutes, 120);
  assert.equal(Math.round(c.all[6]), 120);
  assert.ok(Math.abs(c.all[0] - 120 / 7) < 1e-9);
});

// ── ahead of where it began ──

test("ahead: an average finished week beside an average week of the four before, and only what moved the right way has a row", () => {
  const a = at(ASHA(), WED3).ahead, row = (k) => a.rows.find((r) => r.key === k);
  assert.deepEqual([a.kind, a.title, a.line], ["ahead", "Ahead of where you began", "An average week so far, beside the 4 weeks before you started."]);
  assert.deepEqual(a.rows.map((r) => r.key), ["dose", "steps", "zone1", "zone2", "zone3", "strength", "rhr"]);
  assert.deepEqual([row("steps").figure, row("steps").unit, row("steps").gap], ["8,300", "a day", "+1,300"]);
  assert.deepEqual([row("zone2").now, row("zone2").before, row("zone2").gap], [80, 48, "+32"]);
  assert.deepEqual([row("strength").figure, row("strength").unit, row("strength").gap], ["2", "sessions a week", "+1"]);
  // a lower resting heart rate is the right way
  assert.deepEqual([row("rhr").figure, row("rhr").unit, row("rhr").gap], ["58", "bpm", "−3"]);
  // what is not ahead is named, and given no figure
  assert.equal(a.notYet, "Not ahead yet: heart rate variability, sleep.");
  assert.doesNotMatch(a.notYet, /\d/);
});

test("this week is not in the average until it has finished: three days would read as a poor week", () => {
  const monday = at(person([...before(), ONE, TWO]), W3).ahead, wednesday = at(ASHA(), WED3).ahead;
  assert.deepEqual(wednesday.rows, monday.rows);
});

test("until week 1 has finished the card is where you begin, and says when it turns", () => {
  const a = at(person([...before(), { ...ONE, shown: 4 }]), addDays(W1, 3)).ahead;
  assert.deepEqual([a.kind, a.title, a.rows, a.notYet], ["begin", "Where you begin", [], null]);
  assert.equal(a.line, "An average week of the 4 before you started. From Monday 7 December this shows how far ahead you are.");
  assert.deepEqual(a.begin.map((r) => r.key), ["dose", "steps", "zone1", "zone2", "zone3", "strength", "rhr", "hrv"]);
  assert.deepEqual(a.begin[5], { key: "strength", label: "Strength", figure: "1", unit: "session a week" });
  assert.equal(at(ASHA(), W2).ahead.kind, "ahead", "the first Monday after it");
});

test("before you started is the four whole weeks before the week Start was pressed in, so it never moves", () => {
  const p = ASHA();
  assert.deepEqual(weeksBefore(H, p).map((w) => w.from), [0, 7, 14, 21].map((d) => addDays(BEFORE, d)));
  // set on the Saturday: the week holding that Saturday is on neither side
  assert.deepEqual(weeksBefore(SAT, p).map((w) => w.from), [7, 14, 21].map((d) => addDays(BEFORE, d - 7)), "the fourth week back is not on file");
  assert.equal(at(p, WED3, SAT).ahead.line, "An average week so far, beside the 3 weeks before you started.");
});

test("a week from before with too few days on file is left out: half a week is not a quiet week", () => {
  const thin = before(); thin[0].shown = DAYS_FOR_A_WEEK - 1;
  const p = person([...thin, ONE, TWO, THREE]);
  assert.equal(weeksBefore(H, p).length, 3);
  assert.equal(at(p, WED3).ahead.rows.find((r) => r.key === "zone2").before, 48, "the average is of whole weeks only");
});

test("a person with nothing on file from before: their own first week is the start", () => {
  const one = at(person([{ ...ONE, shown: 4 }]), addDays(W1, 3));
  assert.deepEqual([one.ahead.kind, one.ahead.begin], ["begin", []]);
  assert.equal(one.ahead.line, "Nothing from before you started is on file, so your first week is where you begin. From Monday 14 December this shows how far ahead you are.");
  assert.deepEqual([one.climb.pace, one.climb.delta], [null, null]);
  const two = at(person([ONE, { ...TWO, shown: 2 }]), addDays(W2, 1));
  assert.deepEqual([two.ahead.kind, two.ahead.line], ["begin", "Your first week. From Monday 14 December this shows how far ahead you are."]);
  assert.equal(two.ahead.begin.find((r) => r.key === "zone2").figure, "72");
  assert.equal(two.climb.paceWord, "The pace of your first week");
  const three = at(person([ONE, TWO, THREE]), WED3).ahead;
  assert.equal(three.line, "An average week since, beside your first week.");
  assert.deepEqual([three.rows.find((r) => r.key === "zone2").now, three.rows.find((r) => r.key === "zone2").before], [88, 72], "week 2 beside week 1, and week 1 is not in both");
});

test("a new watch is not progress: where the device that wrote the nights changed, none of the three is compared", () => {
  const a = at(person([...before({ source: "Old band" }), ONE, TWO, THREE], { source: "New watch" }), WED3).ahead;
  assert.ok(!a.rows.some((r) => ["rhr", "hrv", "sleep"].includes(r.key)));
  assert.equal(a.notYet, null, "and they are not called behind either");
});

test("longer sleep is ahead only from a start of under 7 hours; enough sleep is not ranked", () => {
  const of = (was, now) => at(person([...before({ sleep: was }), { ...ONE, sleep: now }, { ...TWO, sleep: now }]), W3).ahead;
  const short = of(380, 415).rows.find((r) => r.key === "sleep");
  assert.deepEqual([short.figure, short.unit, short.gap], ["6 h 55", "a night", "+35 min"]);
  assert.ok(!of(440, 480).rows.some((r) => r.key === "sleep"));
  assert.doesNotMatch(of(440, 430).notYet ?? "", /sleep/);
  assert.match(of(440, 400).notYet, /sleep/);
});

test("two quiet weeks: no row claims what is not so, and no figure is set against the person", () => {
  const quiet = (m) => ({ monday: m, steps: 6000, z2: on({ 2: 20 }), rhr: 62, hrv: 36, sleep: 390 });
  const a = at(person([...before(), quiet(W1), quiet(W2)]), W3).ahead;
  assert.deepEqual(a.rows, []);
  assert.equal(a.title, "Beside where you began");
  assert.equal(a.notYet, "Not ahead yet: weekly dose, steps, Zone 1, Zone 2, Zone 3–5, strength, resting heart rate, heart rate variability, sleep.");
});

test("a page read by someone else says the start, not you", () => {
  const s = at(ASHA(), WED3, H, false), words = [s.title, s.climbTitle, s.climb.paceWord, s.ahead.title, s.ahead.line].join(" ");
  assert.doesNotMatch(words, /\byou\b|\byour\b/i);
});

// ── how Monday's email opens ──

test("Monday's email opens with the week's three figures beside the week before, and the same three since the start", () => {
  const p = ASHA(), l = leadOf({ horizon: H, person: p, weekStart: W2 });
  assert.deepEqual(l.week.map((x) => [x.label, x.figure, x.unit, x.gap, x.more]), [["Steps", "60,200", "", "+4,200", true], ["MET-min", "970", "", "+120", true], ["Strength", "71", "min", "+9", true]]);
  assert.deepEqual([l.soFar.done, l.soFar.weeks, l.soFar.line, l.upto], [2, 12, "The same three, added up since 30 November.", null]);
  assert.deepEqual(l.soFar.sums.map((x) => [x.figure, x.unit]), [["116,200", ""], ["1,820", ""], ["133", "min"]]);
  // the totals are the Snapshot's on the morning the email is sent, before that Monday has added anything
  const s = at(person([...before(), ONE, TWO]), W3);
  assert.deepEqual(l.soFar.sums.map((x) => x.figure), ["steps", "dose", "strength"].map((k) => sum(s, k).total.toLocaleString("en-GB")));
});

test("Monday's email after the short first week: the week, and that week 1 starts today", () => {
  const p = person([...before().slice(0, 3), { monday: "2026-11-23", steps: 5000 }]), l = leadOf({ horizon: SAT, person: p, weekStart: "2026-11-23" });
  assert.deepEqual([l.soFar.done, l.soFar.sums, l.soFar.line], [0, [], "Week 1 starts on Monday 30 November."]);
  assert.equal(l.week[0].figure, "35,000");
});

test("Monday's email says how far the week was counted when its last days have not arrived, and opens plainly when none has", () => {
  const p = person([...before(), ONE, { ...TWO, shown: 5 }], { sent: "2026-12-11T21:30:00" });
  assert.equal(leadOf({ horizon: H, person: p, weekStart: W2 }).upto, "Counted up to Friday 11 December.");
  assert.equal(leadOf({ horizon: H, person: person([...before(), ONE]), weekStart: W2 }), null);
  assert.equal(leadOf({ horizon: H, person: ASHA(), weekStart: addDays(BEFORE, 0) }), null, "a week before the horizon");
});
