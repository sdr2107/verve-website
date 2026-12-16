// Only full days that have arrived are set side by side (the founder, 16 December 2026: "Till then how do you plan to
// fix the phone days that are not counted?", and of the plan, "Yes, build it"). On his Wednesday the phone had sent part
// of Monday and nothing since, and the page set that against three whole days. Every figure here is invented. `npm test`.
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { derivePerson } from "../src/my-health/derive/person.ts";
import { addDays } from "../src/my-health/derive/format.ts";
import { twelveWeeksFrom } from "../src/my-health/horizon/fiveSteps.ts";
import { EVENING_HOUR, comparedDays, countedLine, countedTo, lastFullDay, lastSent } from "../src/my-health/horizon/sentDays.ts";
import { DONE_KEYS, weekDone, weekEnded } from "../src/my-health/horizon/weekDone.ts";
import { endedWeekGraph, pastGraph, pastWeekGraph, thisWeekGraph } from "../src/my-health/horizon/weekGraphs.ts";
import { leadOf, snapshotOf } from "../src/my-health/horizon/snapshot.ts";

const W1 = "2026-11-30", W2 = "2026-12-07", W3 = "2026-12-14", MON3 = W3, TUE3 = "2026-12-15", WED3 = "2026-12-16", SUN2 = "2026-12-13";
const H = { ...twelveWeeksFrom(W1), title: "Lose weight" };

/**
 * Asha, invented: every day 7,000 steps, 20 / 10 / 5 zone minutes in one walk, and strength for 30 minutes on a Tuesday.
 * Her phone sent on `sent` (a local time), so the days after it are not on file and that day itself holds `part` of a
 * day. `rows` are the app's week rows; `stamp: "weeks"` leaves the day rows without a time, as if none were backed up.
 */
function asha(sent, { part = 1, rows = [], extra = [] } = {}) {
  const day = sent?.slice(0, 10) ?? WED3, signals = [], activities = [...extra];
  for (let d = addDays(W1, -28); d <= day; d = addDays(d, 1)) {
    const f = d === day ? part : 1;
    signals.push({ day: d, steps: 7000 * f, zone1_min: 20 * f, zone2_min: 10 * f, zone3_min: 5 * f, ...(sent ? { updated_at: sent } : {}) });
    if (f === 1) activities.push({ timestamp: `${d}T07:00:00`, activity_name: "Walk", activity_type: "aerobic", intensity_category: "moderate", duration_minutes: 35, met_minutes: 140, zone2_minutes: 10 });
    if (f === 1 && new Date(`${d}T00:00:00`).getDay() === 2) activities.push({ timestamp: `${d}T18:00:00`, activity_name: "Strength", activity_type: "strength", intensity_category: "moderate", duration_minutes: 30, met_minutes: 120 });
  }
  return derivePerson({
    generated_at: WED3, me: { id: "u1", email: "x@y", profile: null, role: null }, people: [], grants_to_me: [],
    person: { id: "p1", owner_id: "u1", account_id: "u1", name: "Asha", born_year: 1981 },
    labs: [], imaging: [], reports: [], files: [], weeks: rows, web_crf: [], web_body: [], app_labs: [], activities, waist: [], app_crf: [],
    profile: { weekly_met_hours_goal: 15, height_cm: 162, sex: "female", age: 45 },
    signals, weights: [], note: null, sharing: [], sharing_pros: [], invites: [], asked: [], requests: [], ai: { summary: null, consent: null },
  });
}
const thisWeek = (p, today) => { const w = weekDone({ horizon: H, person: p, today }); return { w, g: thisWeekGraph({ person: p, today, week: w }) }; };
const deltas = (gains) => DONE_KEYS.map((k) => gains[k]?.delta ?? null);
const snap = (p, today, you = true) => snapshotOf({ horizon: H, person: p, today, you });

// ── the rule ──

test("a day is full when it was over before the app last sent, or when it was sent late that evening", () => {
  assert.equal(EVENING_HOUR, 21);
  assert.equal(lastFullDay(asha(`${WED3}T08:10:00`)), TUE3);
  assert.equal(lastFullDay(asha(`${WED3}T20:59:00`)), TUE3);
  assert.equal(lastFullDay(asha(`${WED3}T21:00:00`)), WED3);
  assert.equal(lastFullDay(asha(`${MON3}T09:00:00`)), SUN2);
});

test("the moment is the later of the day rows' and the app's own week rows'; a row the website wrote is not a send", () => {
  const row = (source, synced_at) => ({ week_start: W3, source, synced_at });
  assert.equal(lastSent(asha(null)), null);
  assert.equal(lastSent(asha(null, { rows: [row("sync", `${TUE3}T09:00:00`)] })).getTime(), new Date(`${TUE3}T09:00:00`).getTime());
  assert.equal(lastFullDay(asha(`${WED3}T09:00:00`, { rows: [row("sync", `${MON3}T09:00:00`)] })), TUE3);
  assert.equal(lastFullDay(asha(`${MON3}T09:00:00`, { rows: [row("sync", `${WED3}T09:00:00`)] })), TUE3);
  assert.equal(lastSent(asha(null, { rows: [row("import", `${TUE3}T09:00:00`)] })), null);
});

test("with no phone to wait for, the days are whole once they are over", () => {
  const p = asha(null);
  assert.deepEqual([lastFullDay(p), countedTo(p, WED3)], [null, WED3]);
  assert.deepEqual(comparedDays(p, W3, WED3, WED3), { to: TUE3, days: "Mon to Tue", by: "by Tue" });
  assert.deepEqual(comparedDays(p, W2, SUN2), { to: SUN2, days: null, by: null }, "a week that is over");
  assert.equal(countedLine(p, WED3, WED3, true), null);
});

test("the days compared are named where they are fewer than the stretch, and there are none until one is full", () => {
  const p = asha(`${TUE3}T09:00:00`);
  assert.deepEqual(comparedDays(p, W3, WED3, WED3), { to: MON3, days: "Monday", by: "by Mon" });
  assert.deepEqual(comparedDays(asha(`${MON3}T09:00:00`), W3, WED3, WED3), { to: null, days: null, by: null });
  assert.deepEqual(comparedDays(asha(`${WED3}T22:00:00`), W3, WED3, WED3), { to: WED3, days: null, by: null });
});

test("the line: only when the phone is more than a day behind, and the reader is asked for their own phone alone", () => {
  assert.equal(countedLine(asha(`${MON3}T09:00:00`), WED3, WED3, true), "Counted up to Monday 14 December. Open Verve on your phone to add the rest.");
  assert.equal(countedLine(asha(`${MON3}T09:00:00`), WED3, WED3, false), "Counted up to Monday 14 December.");
  assert.equal(countedLine(asha(`${TUE3}T09:00:00`), WED3, WED3, true), null, "one day behind is an ordinary morning");
  assert.equal(countedLine(asha(`${WED3}T00:05:00`), WED3, WED3, true), null);
  // a horizon that is over is counted to its own end, whatever has not been sent since
  const ended = addDays(H.ends_on, 10);
  assert.equal(countedLine(asha(`${addDays(H.ends_on, 1)}T09:00:00`), ended, H.ends_on, true), null);
  assert.match(countedLine(asha(`${addDays(H.ends_on, -2)}T09:00:00`), ended, H.ends_on, true), /^Counted up to Friday 19 February\./);
  // a session that came another way on a later day has arrived, so the counting reaches it
  const extra = [{ timestamp: `${TUE3}T07:00:00`, activity_name: "Walk", activity_type: "aerobic", intensity_category: "moderate", duration_minutes: 20, met_minutes: 80 }];
  assert.equal(countedTo(asha(`${MON3}T09:00:00`, { extra }), WED3), TUE3);
});

// ── this week ──

test("his Wednesday: part of Monday and nothing since is set beside nothing, the total stays, and the days not sent are not noughts", () => {
  const { w, g } = thisWeek(asha(`${MON3}T09:00:00`, { part: 0.2 }), WED3);
  assert.equal(w.rows.find((r) => r.key === "steps").figure, "1,400", "what arrived is counted");
  assert.deepEqual(w.rows.map((r) => r.compare), [null, null, null, null, null, null]);
  assert.deepEqual(deltas(g.gains), [null, null, null, null, null, null]);
  assert.deepEqual([g.climb.delta, g.dose.delta, g.dose.before, g.waits], [null, null, null, true]);
  assert.deepEqual([g.days.shown, g.today], [1, 2], "Tuesday and Wednesday are still to come, not None");
  assert.equal(g.climb.before.length, 7, "last week is still the dashed line");
});

test("sent this morning: today is in the figure and not in the comparison, and both say which days they are", () => {
  const { w, g } = thisWeek(asha(`${WED3}T08:00:00`, { part: 0.1 }), WED3);
  assert.deepEqual(w.compared, { to: TUE3, days: "Mon to Tue", by: "by Tue" });
  const steps = w.rows.find((r) => r.key === "steps");
  assert.deepEqual([steps.figure, steps.compare], ["14,700", "Same in total as last week, Mon to Tue · the same a day"]);
  // like for like: two days that were the same as last week's are the same, however early in the day it is read
  assert.deepEqual(deltas(g.gains), [0, 0, 0, 0, 0, 0]);
  assert.deepEqual([g.gains.steps.now, g.climb.delta, g.dose.delta, g.days.shown], [14000, 0, 0, 3]);
  assert.deepEqual([g.beside, g.than, g.by, g.waits], ["Last week, Mon to Tue", "last week by Tue", "by Tue", false]);
});

test("sent late in the evening: today is compared too, and no day needs naming", () => {
  const { g } = thisWeek(asha(`${WED3}T22:00:00`), WED3);
  assert.deepEqual(deltas(g.gains), [0, 0, 0, 0, 0, 0]);
  assert.deepEqual([g.gains.steps.now, g.beside, g.than, g.by], [21000, "The same days last week", "this time last week", null]);
});

test("a Sunday: the whole of last week only once Sunday is full", () => {
  const morning = thisWeek(asha(`${SUN2}T09:00:00`, { part: 0.1 }), SUN2), night = thisWeek(asha(`${SUN2}T21:30:00`), SUN2);
  assert.deepEqual([morning.w.whole, morning.g.beside, morning.g.gains.steps.delta], [false, "Last week, Mon to Sat", 0]);
  assert.deepEqual([night.w.whole, night.g.beside, night.g.gains.steps.delta], [true, "Last week", 0]);
});

test("the figures are the days that arrived, whenever they were sent: the rule touches comparisons alone", () => {
  const figures = (p) => weekDone({ horizon: H, person: p, today: WED3 }).rows.map((r) => [r.figure, r.unit, r.extra]);
  const sums = (p) => snap(p, WED3).sums.map((s) => s.total);
  const a = asha(`${WED3}T08:00:00`), b = asha(`${WED3}T22:00:00`);
  assert.deepEqual(figures(a), figures(b));
  assert.deepEqual(sums(a), sums(b));
});

// ── a week that is over ──

test("a finished week the phone did not send to its end is compared by its full days, on the page and in Monday's email alike", () => {
  // last sent on Sunday afternoon; read on Monday morning
  const p = asha(`${SUN2}T15:00:00`, { part: 0.5 }), e = weekEnded({ horizon: H, person: p, weekStart: W2 }), g = endedWeekGraph({ horizon: H, person: p, weekStart: W2 });
  assert.deepEqual([e.whole, e.compared], [true, { to: "2026-12-12", days: "Mon to Sat", by: "by Sat" }]);
  const steps = e.rows.find((r) => r.key === "steps");
  assert.deepEqual([steps.figure, steps.compare], ["45,500", "Same in total as the week before, Mon to Sat · the same a day"]);
  assert.deepEqual(deltas(g.gains), [0, 0, 0, 0, 0, 0]);
  assert.deepEqual([g.climb.delta, g.days.shown], [0, 7]);
  const v = pastWeekGraph({ horizon: H, person: p, week: pastGraph({ horizon: H, person: p, today: W3 }).weeks[1] });
  assert.deepEqual([v.beside, v.by], ["Week before, Mon to Sat", "by Sat"]);
  // the week before it arrived long ago, so it is beside the whole of the one before
  const older = pastWeekGraph({ horizon: H, person: p, week: pastGraph({ horizon: H, person: p, today: W3 }).weeks[0] });
  assert.deepEqual([older.beside, older.by, older.gains.steps.now], ["The week before", null, 49000]);
  // once the phone has sent since, the whole week is beside the whole week
  const after = weekEnded({ horizon: H, person: asha(`${MON3}T07:00:00`), weekStart: W2 });
  assert.deepEqual([after.compared.to, after.rows.find((r) => r.key === "steps").compare], [SUN2, "Same in total as last week · the same a day"]);
});

test("a nought of the full days under a figure that has some is not a loss: the row has no bar", () => {
  // strength on Tuesdays only, and the phone last sent on that Tuesday's evening before nine
  const p = asha(`2026-12-08T19:00:00`), g = endedWeekGraph({ horizon: H, person: p, weekStart: W2 });
  assert.equal(g.ended.rows.find((r) => r.key === "strength").figure, "1");
  assert.equal(g.gains.strength, null);
  assert.equal(g.days.shown, 2, "Wednesday to Sunday were never sent");
});

test("Monday's email opens beside the same full days, and names them", () => {
  const p = asha(`${SUN2}T15:00:00`, { part: 0.5 }), l = leadOf({ horizon: H, person: p, weekStart: W2 });
  assert.deepEqual([l.days, l.week.map((w) => w.gap), l.week[0].figure], ["Mon to Sat", ["same", "same", "same"], "45,500"]);
  assert.equal(l.upto, null, "Sunday was counted, in part");
  const all = leadOf({ horizon: H, person: asha(`${MON3}T05:00:00`), weekStart: W2 });
  assert.deepEqual([all.days, all.week.map((w) => w.gap), all.week[0].figure], [null, ["same", "same", "same"], "49,000"]);
});

// ── the Snapshot ──

test("the Snapshot's climb stops where the phone did, and its difference is taken at the last full day", () => {
  const behind = snap(asha(`${MON3}T09:00:00`, { part: 0.2 }), WED3), c = behind.climb;
  assert.deepEqual([c.all.length, c.by], [15, "by Sun"], "fourteen full days and part of Monday");
  assert.equal(c.delta, 0, "two weeks at the pace of the four before");
  assert.equal(Math.round(c.all[14]), c.total);
  const fresh = snap(asha(`${WED3}T22:00:00`), WED3).climb;
  assert.deepEqual([fresh.all.length, fresh.by, fresh.delta], [17, null, 0]);
});

test("a stretch nothing has arrived for says nothing, never None", () => {
  // sent on Sunday, read on Wednesday: nothing of this week is known
  const s = snap(asha(`${SUN2}T22:00:00`), WED3);
  assert.deepEqual(s.sums.map((x) => x.add), [null, null, null, null, null, null]);
  assert.deepEqual(s.climb.shown.slice(0, 3).map((w) => w.minutes), [105, 105, null]);
  // Monday was sent and the two days since were not: what it added is said, and the strength it did not hold is no None
  const part = snap(asha(`${MON3}T09:00:00`), WED3).sums;
  assert.deepEqual([part[0].add, part.find((x) => x.key === "strength").add], ["+7,000 this week", null]);
  assert.equal(snap(asha(`${MON3}T22:00:00`), TUE3).sums.find((x) => x.key === "strength").add, "None this week", "one day behind is an ordinary morning");
  // in week 1 it is today that is added: a day that has not been sent is not a None
  const first = snap(asha(`2026-12-01T22:00:00`), "2026-12-03");
  assert.equal(first.sums[0].add, null);
  assert.equal(snap(asha(`2026-12-03T08:00:00`), "2026-12-03").sums[0].add, "+7,000 today");
});

test("a week joins the average once all of it has arrived, and until week 1 has, the page says what to do", () => {
  const line = (sent, today, you) => snap(asha(sent), today, you).ahead;
  // week 2 ended yesterday and its Sunday has not been sent: the average is week 1's
  const one = line(`${SUN2}T09:00:00`, MON3), two = line(`${MON3}T07:00:00`, MON3);
  assert.deepEqual([one.kind, two.kind, one.line], ["ahead", "ahead", "An average week so far, beside the 4 weeks before you started."]);
  // the first Monday after week 1, before the app is opened
  const wait = line("2026-12-06T09:00:00", W2);
  assert.deepEqual([wait.kind, wait.line], ["begin", "An average week of the 4 before you started. Open Verve on your phone to see how far ahead you are."]);
  assert.match(line("2026-12-06T09:00:00", W2, false).line, /Once the whole of week 1 has arrived this shows how far ahead it is\.$/);
  assert.match(line("2026-12-03T09:00:00", "2026-12-03").line, /From Monday 7 December this shows how far ahead you are\.$/);
  assert.equal(line(`${W2}T07:00:00`, W2).kind, "ahead");
});

// ── the page ──

test("the page says it once, under the tabs, and not over a week that has nothing in it", () => {
  const five = readFileSync(new URL("../src/my-health/views/FiveSteps.tsx", import.meta.url), "utf8"), draw = readFileSync(new URL("../src/my-health/views/WeekGraphs.tsx", import.meta.url), "utf8");
  assert.equal(five.split("data-five=\"counted\"").length, 2);
  assert.match(five, /counted && tab !== "plan" && !\(tab === "now" && week && !week\.arrived\)/);
  // with no bar to explain, one line stands where the legend does
  assert.match(draw, /\{g\.waits \? <p class=\{small\} data-graph="waits">\{WAITS\}<\/p> : <Legend base=\{g\.beside\} \/>\}/);
  assert.match(draw, /const WAITS = "Set beside last week once a full day is in\.";/);
});
