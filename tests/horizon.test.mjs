// Horizon's arithmetic under node: pace, the words, the plan's adherence, the Guide's draft, the road. `npm test`.
import { test } from "node:test";
import assert from "node:assert/strict";
import { derivePerson } from "../src/my-health/derive/person.ts";
import { addDays } from "../src/my-health/derive/format.ts";
import { actsByDay } from "../src/my-health/derive/activity.ts";
import {
  MARKERS, MARKER_BY_KEY, latestOf, historyOf, paceOf, pacesOf, impliedPace, amountWords, fmtValue,
  adherenceOf, guideDraftPlan, weekOf, daysToGo, roadOf, nextCheckins, checkinInputs, weekFigures, weeklyHistory, dedupeSessions, addMonths, clockOf,
  landedLine, reachedTarget, upTo, horizonMondays, horizonWeeks, outcomeOf, outcomesOf, lastRoadWords, nextSpan,
  swingRead, medicineOf, BLOOD_TARGETS_OPEN, isTargetable, TARGET_MARKERS, FIRST_MARKERS, openTargets, horizonLinesByCard,
  typicalWeek, typicalOf, weekMoves, readingAt, targetKeyOf, ML_PER_MET,
  horizonSpans, spanOf, spanFigures, weekSoFar, fullWeeksSoFar, windowWords, weeksWords, daysWords, weekWords,
  withUnit, listWords, countedLines, linesText, checkinLinesOf, guideView, weekLine, CHECKIN_HEADS, PLAN_NOTHING,
} from "../src/my-health/horizon/derive.ts";

const TODAY = "2026-11-08";                      // a Sunday; the last complete week is 26 October
const H = { starts_on: "2026-09-01", ends_on: "2027-04-18", title: "Boston Marathon" };

/** A synced person's document: eight weeks of sessions, nights, mornings, weighings, two lipid reports, a waist.
 *  The person is invented: the name, the birth year, the age and the height are no one's. Keep it so; this repo is public. */
function document() {
  const activities = [], weeks = [], signals = [], weights = [];
  // weeks from 14 Sep to 2 Nov (eight complete + the current one): two runs, a cycle, one strength session; the long run on Saturday
  for (let i = 8; i >= 0; i--) {
    const monday = addDays("2026-11-02", -7 * i);
    const s = (day, h, name, type, cat, mins, met, z2) => activities.push({ timestamp: `${addDays(monday, day)}T${String(h).padStart(2, "0")}:00:00`, activity_name: name, activity_type: type, intensity_category: cat, duration_minutes: mins, met_minutes: met, met_hours: met / 60, zone2_minutes: z2, source: "healthkit" });
    s(0, 7, "Run", "aerobic", "moderate", 44, 210, 30);
    s(1, 18, "Strength", "strength", "moderate", 42, 0, 0);
    s(2, 7, "Cycle", "aerobic", "moderate", 46, 184, 36);
    if (i !== 0) s(4, 7, "Run", "aerobic", "vigorous", 52, 268, 20); else s(4, 7, "Run", "aerobic", "vigorous", 52, 268, 20);
    s(5, 7, "Long run", "aerobic", "moderate", i === 0 ? 112 : 100, i === 0 ? 420 : 380, 70);
    // the app's own row for every complete week: the dose it counted, the zones, the strength count
    if (i > 0) weeks.push({ week_start: monday, source: "sync", synced_at: "2026-11-08T07:12:00Z", met_hours: 17, minutes: 284, workouts: 5, dose_met_min: i % 2 ? 1040 : 880, dose_goal_met_min: 1000, zone1_min: 110, zone2_min: 102, zone3_min: 38, strength_sessions: 1, background_min_avg: 44 });
    // nights and mornings: in bed 23:20, 8 h; resting 52; HRV 48 from WHOOP
    for (let d = 0; d < 7; d++) {
      const day = addDays(monday, d);
      if (day > TODAY) break;
      const late = d === 3;   // Thursday runs late
      signals.push({ day, resting_hr: 52 + (d % 2), sleep_minutes: 480 + d * 2, sleep_start: `${addDays(day, -1)}T${late ? "00:40" : "23:20"}:00`, sleep_end: `${day}T07:40:00`, hrv_night_ms: 48, hrv_source: "WHOOP", steps: 8000 + d * 100, sedentary_minutes: 430, sri_30d: 84, breathing_rpm: 14, spo2_pct: 97, bp_sbp: 118, bp_dbp: 76, bp_n: 2, bp_sbp_max: 124, bp_dbp_max: 80 });
    }
    weights.push({ measured_on: monday, weight_kg: 75.6 - (8 - i) * 0.175, source: "health" });
  }
  // this week's app row too (the current week, written on today's sync)
  weeks.push({ week_start: "2026-11-02", source: "sync", synced_at: "2026-11-08T07:12:00Z", met_hours: 14, minutes: 296, workouts: 5, dose_met_min: 814, dose_goal_met_min: 1000, zone1_min: 128, zone2_min: 96, zone3_min: 41, strength_sessions: 1, background_min_avg: 46 });
  const labs = [
    { analyte: "LDL", value: 143, unit: "mg/dL", ref_low: null, ref_high: 100, measured_on: "2026-04-14" },
    { analyte: "LDL", value: 131, unit: "mg/dL", ref_low: null, ref_high: 100, measured_on: "2026-10-12" },
    { analyte: "Total cholesterol", value: 193, unit: "mg/dL", measured_on: "2026-10-12" },
    { analyte: "HDL", value: 54, unit: "mg/dL", measured_on: "2026-10-12" },
    { analyte: "Triglycerides", value: 97, unit: "mg/dL", measured_on: "2026-10-12" },
    { analyte: "HbA1c", value: 5.4, unit: "%", measured_on: "2026-10-12" },
  ];
  return {
    generated_at: TODAY, me: { id: "u1", email: "x@y", profile: null, role: null }, people: [], grants_to_me: [],
    person: { id: "p1", owner_id: "u1", account_id: "u1", name: "Asha", born_year: 1974 },
    labs, imaging: [], reports: [], files: [], weeks, web_crf: [], web_body: [],
    app_labs: [{ measured_at: "2026-11-07T08:00:00", alm_kg: 24.8, ffm_kg: 60.6, body_fat_pct: 18.4 }, { measured_at: "2026-05-08T08:00:00", alm_kg: 24.5 }],
    activities,
    app_crf: [{ timestamp: "2026-05-08T08:00:00", met_capacity: 8.4, vo2_max_estimate: 29.4, estimation_method: "wearable", performance_category: "below-average" }, { timestamp: "2026-11-01T08:00:00", met_capacity: 8.9, vo2_max_estimate: 31.2, estimation_method: "wearable", performance_category: "above-average" }],
    waist: [{ measured_at: "2026-05-03T08:00:00", waist_cm: 99 }, { measured_at: "2026-11-03T08:00:00", waist_cm: 96 }],
    profile: { weekly_met_hours_goal: 16.67, height_cm: 168, sex: "male", age: 52 },
    signals, weights, note: null, sharing: [], sharing_pros: [], invites: [], asked: [], requests: [], ai: { summary: null, consent: null },
  };
}
const person = derivePerson(document());

test("the catalogue names every allowed marker once, with a unit and a way of being measured", () => {
  const keys = MARKERS.map((m) => m.key);
  assert.equal(new Set(keys).size, keys.length);
  for (const m of MARKERS) { assert.ok(m.label && m.how, m.key); assert.ok(MARKER_BY_KEY[m.key] === m); }
  assert.equal(keys.length, 41);
});

test("four markers added on 18 November 2026 read what the page already shows: sessions, vigorous minutes, walk speed, balance", () => {
  // each week of this person holds five sessions, one of them a 52-minute run graded vigorous
  const sessions = latestOf("sessions_week", person, TODAY);
  assert.deepEqual([sessions.value, sessions.on, sessions.unit], [5, "2026-11-01", "sessions"]);
  assert.equal(latestOf("vigorous_week", person, TODAY).value, 52);
  assert.equal(typicalOf("sessions_week", person, TODAY), 5);
  assert.equal(typicalOf("vigorous_week", person, TODAY), 52);
  // vigorous minutes are the Overview's own count: the minutes of the sessions graded vigorous, by the day
  const week = weekFigures(person, "2026-10-26");
  const days = actsByDay(person.acts);
  let overview = 0;
  for (const [d, r] of days) if (d >= "2026-10-26" && d < "2026-11-02") overview += r.vig;
  assert.equal(week.vigorous, overview);
  assert.equal(week.vigorous, 52);
  assert.equal(week.sessions, 5);
  // a week with no session on file has no vigorous minutes to state, and no sessions
  const empty = derivePerson({ ...document(), activities: [], weeks: [] });
  assert.equal(weekFigures(empty, "2026-10-26").vigorous, null);
  assert.equal(latestOf("vigorous_week", empty, TODAY), null);
  assert.equal(weekFigures(empty, "2026-10-26").sessions, 0);
  // the app's two tests, under the names Body gives them; nothing on file is no reading
  assert.equal(latestOf("gait_speed", person, TODAY), null);
  assert.equal(latestOf("balance", person, TODAY), null);
  const d = document();
  d.app_labs = [...d.app_labs, { measured_at: "2026-09-02T08:00:00", gait_speed_ms: 1.05, single_leg_balance_seconds: 18 }, { measured_at: "2026-10-20T08:00:00", gait_speed_ms: 1.12, single_leg_balance_seconds: 24 }];
  const tested = derivePerson(d);
  const gait = latestOf("gait_speed", tested, TODAY), balance = latestOf("balance", tested, TODAY);
  assert.deepEqual([gait.value, gait.on, gait.unit], [1.12, "2026-10-20", "m/s"]);
  assert.deepEqual([balance.value, balance.on, balance.unit], [24, "2026-10-20", "s"]);
  assert.equal(fmtValue(MARKER_BY_KEY.gait_speed, gait.value), "1.12");
  assert.equal(fmtValue(MARKER_BY_KEY.balance, balance.value), "24");
  assert.equal(historyOf("gait_speed", tested, TODAY).length, 2);
  assert.deepEqual([MARKER_BY_KEY.gait_speed.label, MARKER_BY_KEY.balance.label], ["Walk speed", "Single-leg balance"]);
  for (const k of ["sessions_week", "vigorous_week", "gait_speed", "balance"]) assert.ok(TARGET_MARKERS.some((m) => m.key === k), k);
  // a pace is read on each of them like any other target
  const paces = pacesOf([
    { marker: "sessions_week", label: "Sessions a week", unit: "sessions", start_value: 5, start_on: "2026-09-01", target_value: 6, cadence: "weekly" },
    { marker: "gait_speed", label: "Walk speed", unit: "m/s", start_value: 1.05, start_on: "2026-09-02", target_value: 1.2, cadence: "monthly" },
  ], H, tested, TODAY);
  assert.deepEqual(paces.map((p) => p.marker), ["sessions_week", "gait_speed"]);
  assert.equal(paces[0].now, 5);
  assert.equal(paces[1].now, 1.12);
  assert.ok(paces.every((p) => typeof p.pace_word === "string" && p.pace_word.length > 0));
});

test("latestOf reads each kind from the document: tests, the app's week row, the scale, the reports, the nights", () => {
  assert.equal(latestOf("mets", person, TODAY).value, 8.9);
  assert.equal(latestOf("vo2", person, TODAY).value, 31.2);
  const dose = latestOf("dose", person, TODAY);
  assert.equal(dose.value, 1040, "the last complete week, from the app's row");
  assert.equal(dose.on, "2026-11-01");
  assert.equal(latestOf("strength_week", person, TODAY).value, 1);
  assert.equal(latestOf("longest_session", person, TODAY).value, 100);
  assert.equal(Math.round(latestOf("weight", person, TODAY).value * 10) / 10, 74.2);
  assert.equal(latestOf("waist", person, TODAY).value, 96);
  const ldl = latestOf("ldl", person, TODAY);
  assert.equal(ldl.value, 131); assert.equal(ldl.unit, "mg/dL"); assert.equal(ldl.on, "2026-10-12");
  assert.equal(latestOf("non_hdl", person, TODAY).value, 139);
  assert.equal(Math.round(latestOf("almi", person, TODAY).value * 10) / 10, 8.8, "24.8 kg over 1.68 m squared");
  const bp = latestOf("bp", person, TODAY);
  assert.equal(bp.value, 118); assert.equal(bp.display, "118/76");
  assert.equal(Math.round(latestOf("rhr", person, TODAY).value * 100) / 100, 52.43, "the mean of the last seven mornings");
  assert.equal(latestOf("sleep", person, TODAY).value, 486);
  assert.equal(latestOf("sri", person, TODAY).value, 84);
  assert.equal(latestOf("hrv", person, TODAY).writer, "WHOOP");
  assert.equal(latestOf("grip", person, TODAY), null, "no reading is null, never zero");
});

test("the app's week row wins over the sessions; a week without one is counted from the sessions", () => {
  const withRow = weekFigures(person, "2026-10-26");
  assert.equal(withRow.from, "app"); assert.equal(withRow.dose, 1040); assert.equal(withRow.zoned, 140, "zones 2 and 3, the training minutes");
  const fresh = derivePerson({ ...document(), weeks: [] });
  const counted = weekFigures(fresh, "2026-10-26");
  assert.equal(counted.from, "sessions");
  assert.equal(counted.dose, 210 + 184 + 268 + 380, "moderate or vigorous aerobic sessions, MET × minutes; strength is not dose");
  assert.equal(counted.strength, 1); assert.equal(counted.longest, 100);
  assert.equal(weeklyHistory(person, "dose", TODAY, 4).map((w) => w.v).join(","), "880,1040,880,1040");
});

test("two writers of one session are one session", () => {
  const a = { timestamp: "2026-11-03T07:00:00", duration_minutes: 40, source: "healthkit", zone2_minutes: null };
  const b = { ...a, source: "manual", zone2_minutes: 22 };
  const out = dedupeSessions([a, b]);
  assert.equal(out.length, 1); assert.equal(out[0].zone2_minutes, 22, "the scored row is kept");
});

const tgt = (marker, start, target, extra = {}) => ({ marker, label: MARKER_BY_KEY[marker].label, unit: MARKER_BY_KEY[marker].unit, start_value: start, start_on: "2026-09-01", target_value: target, cadence: MARKER_BY_KEY[marker].cadence, ...extra });
const read = (value, on = "2026-11-07") => ({ value, on, unit: null, writer: null });

test("pace interpolates from the start to the date and reads the gap", () => {
  const p = paceOf(tgt("mets", 8.6, 9.6), H, read(8.9), TODAY);
  assert.equal(Math.round(p.elapsed * 1000) / 1000, Math.round((68 / 229) * 1000) / 1000);
  assert.equal(Math.round(p.expected_today * 100) / 100, 8.9);
  assert.equal(p.pace_word, "On pace"); assert.equal(p.tone, "good");
  assert.equal(paceOf(tgt("weight", 75.6, 72.0), H, read(74.2), TODAY).pace_word, "Ahead of pace");
  const waist = paceOf(tgt("waist", 98, 90), H, read(96.5), TODAY);
  assert.equal(waist.pace_word, "A centimetre behind"); assert.equal(waist.tone, "caution");
  assert.equal(paceOf(tgt("longest_session", 90, 180), H, read(112), TODAY).pace_word, "Five minutes behind");
  assert.equal(paceOf(tgt("strength_week", 1, 2), H, read(1), TODAY).pace_word, "Not yet moving");
  assert.equal(paceOf(tgt("sri", 79, 85), H, read(84), TODAY).pace_word, "Nearly there");
  assert.equal(paceOf(tgt("sri", 79, 85), H, read(85), TODAY).pace_word, "Reached");
  assert.equal(paceOf(tgt("rhr", 55, 52), H, null, TODAY).pace_word, "No reading yet");
  assert.equal(paceOf(tgt("rhr", 52, 52), H, read(52), TODAY).pace_word, "Already there");
});

test("a standing weekly figure reads as the weeks that reached it", () => {
  const weekly = [{ week_start: "2026-10-05", v: 1040 }, { week_start: "2026-10-12", v: 880 }, { week_start: "2026-10-19", v: 1120 }, { week_start: "2026-10-26", v: 814 }];
  const p = paceOf(tgt("dose", 820, 1000), H, read(814), TODAY, weekly);
  assert.equal(p.pace_word, "Reached in 2 of 4 full weeks"); assert.equal(p.tone, "caution");
  assert.equal(paceOf(tgt("dose", 820, 1000), H, read(814), TODAY, []).pace_word, "No full week yet");
  // a floor set BELOW the latest week is still a floor: the weeks at or above it are met, not the weeks under it
  const under = [{ week_start: "2026-10-05", v: 1040 }, { week_start: "2026-10-12", v: 880 }, { week_start: "2026-10-19", v: 1120 }, { week_start: "2026-10-26", v: 1132 }];
  const floor = paceOf(tgt("dose", 1132, 1000), H, read(1132), TODAY, under);
  assert.equal(floor.pace_word, "Reached in 3 of 4 full weeks"); assert.equal(floor.tone, "caution");
});

test("a blood marker is known when you measure", () => {
  const p = paceOf(tgt("ldl", 143, 100, { start_on: "2026-10-12", next_on: "2027-04-10" }), H, read(131, "2026-10-12"), TODAY);
  assert.equal(p.pace_word, "October's report · next in April"); assert.equal(p.tone, "neutral");
  const later = paceOf(tgt("ldl", 143, 100, { start_on: "2026-04-14" }), H, read(131, "2026-10-12"), TODAY);
  assert.notEqual(later.pace_word, "October's report", "a report after the start is read for pace");
});

test("pacesOf looks the readings up in the document", () => {
  const ps = pacesOf([tgt("mets", 8.6, 9.6), tgt("dose", 820, 1000), tgt("waist", 98, 90)], H, person, TODAY);
  assert.equal(ps[0].now, 8.9); assert.equal(ps[0].nowText, "8.9");
  // the horizon was set on Tuesday 1 September: its first week is short, and eight full weeks have ended since
  assert.equal(ps[1].pace_word, "Reached in 4 of 8 full weeks");
  assert.equal(ps[2].now, 96); assert.equal(ps[2].startText, "98");
});

test("amounts in a marker's own words, and figures as the page writes them", () => {
  assert.equal(amountWords(MARKER_BY_KEY.waist, 1), "a centimetre");
  assert.equal(amountWords(MARKER_BY_KEY.waist, 6), "six centimetres");
  assert.equal(amountWords(MARKER_BY_KEY.weight, 2.2), "2.2 kg");
  assert.equal(amountWords(MARKER_BY_KEY.weight, 0.5), "half a kilo");
  assert.equal(amountWords(MARKER_BY_KEY.mets, 0.7), "0.7 METs");
  assert.equal(amountWords(MARKER_BY_KEY.strength_week, 2), "two sessions");
  assert.equal(amountWords(MARKER_BY_KEY.longest_session, 5), "five minutes");
  assert.equal(amountWords(MARKER_BY_KEY.longest_session, 90), "1 h 30");
  assert.equal(fmtValue(MARKER_BY_KEY.longest_session, 112), "1 h 52");
  assert.equal(fmtValue(MARKER_BY_KEY.dose, 1120), "1,120");
  assert.equal(fmtValue(MARKER_BY_KEY.mets, 8.9), "8.9");
  assert.equal(fmtValue(MARKER_BY_KEY.mets, null), "—");
});

test("the setup's note says the pace a number implies, against the person's own six months", () => {
  const hist = [{ d: "2026-05-08", v: 8.4 }, { d: "2026-11-01", v: 8.9 }];
  const note = impliedPace(MARKER_BY_KEY.mets, read(8.9, "2026-11-01"), 9.6, 23, hist, TODAY);
  assert.match(note, /^0\.7 METs in 23 weeks/);
  assert.match(note, /last six months, which moved 0\.5 METs/);
  // the gap is between the figures as the row shows them: a reading of 7.35 is shown as 7.4, and 9.0 is 1.6 from it, not 1.7
  assert.match(impliedPace(MARKER_BY_KEY.mets, read(7.35, "2026-11-01"), 9.0, 13, [], TODAY), /^1\.6 METs in 13 weeks/);
  const w = impliedPace(MARKER_BY_KEY.weight, read(74.2), 72.0, 23, [{ d: "2026-05-04", v: 76.8 }, { d: "2026-11-02", v: 74.2 }], TODAY);
  assert.match(w, /^2\.2 kg in 23 weeks is under 0\.1 kg a week\./);
  assert.match(w, /About your recent pace: your last six months moved 2\.6 kg/);
  assert.match(impliedPace(MARKER_BY_KEY.ldl, read(131), 100, 23, [], TODAY), /known only when you measure/);
  // a blood number inside the usual swing of today's figure says so when it is set; one beyond it says nothing more
  assert.equal(impliedPace(MARKER_BY_KEY.ldl, read(131), 100, 23, [], TODAY), "A blood target is known only when you measure. Choose the week you will, and the report lands here. Your number is inside LDL's usual swing from 131, which is about 26 to 27%. A report at your number will not be called reached.");
  assert.equal(impliedPace(MARKER_BY_KEY.ldl, read(131), 80, 23, [], TODAY), "A blood target is known only when you measure. Choose the week you will, and the report lands here.");
  assert.equal(impliedPace(MARKER_BY_KEY.triglycerides, read(190), 150, 23, [], TODAY), "A blood target is known only when you measure. Choose the week you will, and the report lands here.", "no swing on file: nothing is said at set-up");
  assert.equal(impliedPace(MARKER_BY_KEY.ldl, null, 100, 23, [], TODAY), "A blood target is known only when you measure. Choose the week you will, and the report lands here.");
  assert.match(impliedPace(MARKER_BY_KEY.hs_crp, read(1.4), 1.0, 23, [], TODAY), /inside hs-CRP's usual swing from 1\.4: it takes a rise to more than 3\.2 times, or a fall of more than 69%, to be more than that\. A report at your number will not be called reached\.$/);
  assert.match(impliedPace(MARKER_BY_KEY.dose, read(880), 1000, 23, [], TODAY, [{ week_start: "a", v: 1040 }, { week_start: "b", v: 880 }]), /reached it in 1 of the last 2/);
  assert.match(impliedPace(MARKER_BY_KEY.grip, null, 46, 23, [], TODAY), /No reading yet/);
  assert.match(impliedPace(MARKER_BY_KEY.waist, read(96), 90, 23, [{ d: "2026-05-03", v: 99 }, { d: "2026-11-03", v: 96 }], TODAY), /^Six centimetres in 23 weeks\. Twice your recent pace/);
});

test("adherence is read from the sessions and the nights, per row kind", () => {
  const plan = [
    { kind: "sessions_week", label: "Three runs a week, one of them long", n: 3 },
    { kind: "strength_week", label: "Strength twice a week", n: 2 },
    { kind: "long_session", label: "One session of 3 h 00 or more", n: 180 },
    { kind: "zone2_most", label: "Most minutes in zone 2" },
    { kind: "bedtime_by", label: "In bed by 23:30", n: 1410 },
    { kind: "weigh_in", label: "Weigh in on Monday mornings" },
    { kind: "custom", label: "Stretch after the long run", note: "your own line" },
  ];
  const a = adherenceOf(plan, person, "2026-11-02", TODAY);
  assert.equal(a[0].done, 5); assert.equal(a[0].word, "Done"); assert.equal(a[0].tone, "good");
  assert.equal(a[1].done, 1); assert.equal(a[1].of, 2); assert.equal(a[1].word, "One to go"); assert.equal(a[1].tone, "caution", "no days left in the week");
  assert.equal(a[2].word, "Longest so far 1 h 52");
  assert.equal(a[3].done, 96); assert.equal(a[3].of, 137); assert.equal(a[3].word, "Yes");
  assert.equal(a[4].done, 6); assert.equal(a[4].of, 7); assert.equal(a[4].word, "Yes");
  assert.equal(a[5].word, "Done, 74.2 kg");
  assert.equal(a[6].word, "your own line");
  const mid = adherenceOf([{ kind: "sessions_week", label: "Six sessions a week", n: 6 }], person, "2026-11-02", "2026-11-04");
  assert.equal(mid[0].word, "One to go"); assert.equal(mid[0].tone, "neutral", "with days left, a session to go is not a worry");
});

test("the Guide's draft is the last eight weeks written as intent", () => {
  const rows = guideDraftPlan(person, TODAY);
  const kinds = rows.map((r) => r.kind);
  assert.deepEqual(kinds, ["sessions_week", "long_session", "strength_week", "zone2_most", "bedtime_by", "weigh_in"]);
  assert.equal(rows[0].label, "Five sessions a week"); assert.equal(rows[0].n, 5);
  assert.equal(rows[1].n, 100); assert.equal(rows[1].label, "One session of 1 h 40 or more");
  assert.equal(rows[2].label, "Strength once a week");
  assert.equal(rows[4].label, "In bed by 23:15"); assert.equal(clockOf(rows[4].n), "23:15");
});

test("weeks, days and the road are counted from the dates", () => {
  // set on Tuesday 1 September: a short first week, then the count starts on Monday 7 September
  assert.deepEqual(weekOf(H, TODAY), { week: 9, weeks: 32, short: null });
  assert.equal(daysToGo(H, TODAY), 161);
  const road = roadOf(H, TODAY);
  assert.equal(road.length, 10);
  assert.deepEqual(road.map((s) => s.sub), ["set", "month read", "month read", "week 9", "month read", "month read", "month read", "month read", "month read", "Boston Marathon"]);
  assert.deepEqual(road.map((s) => s.state).slice(0, 4), ["past", "past", "past", "now"]);
  assert.equal(road[road.length - 1].state, "end");
  assert.deepEqual(nextCheckins(H, TODAY), { thisMonday: "2026-11-02", nextMonday: "2026-11-09", monthReview: "2026-12-01" });
  assert.equal(addMonths("2026-11-08", 3), "2027-02-08");
  assert.equal(addMonths("2026-11-30", 3), "2027-02-28", "a short month clamps");
});

test("the check-in's inputs carry the week, the paces, the plan and its adherence, with no prose", () => {
  const targets = [tgt("mets", 8.6, 9.6), tgt("dose", 820, 1000)];
  const plan = [{ kind: "sessions_week", label: "Five sessions a week", n: 5 }];
  const inp = checkinInputs(H, targets, plan, person, TODAY);
  assert.equal(inp.week.dose, 1040); assert.equal(inp.week.goal, 1000); assert.equal(inp.week.strength, 1);
  assert.equal(inp.week.rhr, 52); assert.equal(inp.week.sleep_avg, 486);
  assert.equal(inp.pace.length, 2); assert.equal(inp.pace[0].pace_word, "On pace");
  assert.equal(inp.adherence[0].word, "Done");
  assert.deepEqual(inp.horizon, { title: "Boston Marathon", ends_on: "2027-04-18", week_of: 9, weeks_total: 32, days_to_go: 161, short_week: null });
});

test("history gives the readings a six-month comparison needs", () => {
  assert.equal(historyOf("mets", person, TODAY).length, 2);
  assert.equal(historyOf("weight", person, TODAY).length, 9);
  assert.equal(historyOf("dose", person, TODAY).length, 8, "complete weeks with a figure");
  assert.equal(historyOf("ldl", person, TODAY)[0].v, 143);
});

test("the catalogue holds 41 markers; the older pickers offer a target on 30 of them while blood is out of Horizon", () => {
  assert.equal(MARKERS.length, 41, "a hip joined on 28 November 2026, set only on the page in five steps");
  assert.equal(new Set(MARKERS.map((m) => m.key)).size, 41);
  assert.equal(TARGET_MARKERS.length, 30, "the count the page names, unchanged: the nine blood markers are out, VO₂max is Fitness in another unit, and a hip is not offered there");
});

test("fitness is one marker: VO₂max is not offered, and a target set on it is read as the Fitness target it is", () => {
  assert.ok(!TARGET_MARKERS.some((m) => m.key === "vo2"));
  assert.ok(TARGET_MARKERS.some((m) => m.key === "mets"));
  assert.equal(ML_PER_MET, 3.5);
  assert.equal(targetKeyOf("vo2"), "mets"); assert.equal(targetKeyOf("weight"), "weight");
  // a VO₂max target from before: 29.4 → 31.5 mL/kg/min is 8.4 → 9.0 METs, on the Fitness row
  const old = { id: "t1", marker: "vo2", label: "VO₂max", unit: "mL/kg/min", start_value: 29.4, start_on: "2026-09-01", target_value: 31.5, cadence: "monthly" };
  const [read1] = openTargets([old]);
  assert.equal(read1.marker, "mets"); assert.equal(read1.label, "Fitness"); assert.equal(read1.unit, "METs"); assert.equal(read1.id, "t1");
  assert.ok(Math.abs(read1.target_value - 9.0) < 1e-9); assert.ok(Math.abs(read1.start_value - 8.4) < 1e-9);
  // a row as the function reads it, with its numbers as text
  assert.ok(Math.abs(openTargets([{ marker: "vo2", label: "VO₂max", target_value: "31.5", start_value: null }])[0].target_value - 9.0) < 1e-9);
  // both on file: the Fitness target is the one read, and the pace has one fitness row
  const both = [old, tgt("mets", 8.6, 9.6)];
  assert.deepEqual(openTargets(both).map((t) => [t.marker, t.target_value]), [["mets", 9.6]]);
  assert.deepEqual(pacesOf([old], H, person, TODAY).map((x) => [x.marker, x.label, x.targetText]), [["mets", "Fitness", "9.0"]]);
});

test("a typical week is the middle of the last eight, and a weekly number is read against it, not against last week alone", () => {
  const t = typicalWeek(person, TODAY);
  assert.deepEqual([t.zone2, t.harder, t.strength, t.aerobic, t.longest, t.weeks_read], [102, 38, 1, 4, 100, 8]);
  assert.equal(t.dose, 960, "the middle of four weeks at 1,040 and four at 880");
  assert.equal(typicalOf("zone2_week", person, TODAY), 102);
  assert.equal(typicalOf("strength_week", person, TODAY), 1);
  assert.equal(typicalOf("mets", person, TODAY), null, "only a weekly marker has a typical week");
  const z = MARKER_BY_KEY.zone2_week;
  // last week was a low one (35); the number is read against the typical week (70)
  assert.equal(impliedPace(z, read(35), 50, 13, [], TODAY, undefined, 70), "50 is under your typical week of 70. A plan would have nothing to add in zone 2.");
  assert.equal(impliedPace(z, read(35), 70, 13, [], TODAY, undefined, 70), "70 is your typical week. A plan would have nothing to add in zone 2.");
  assert.equal(impliedPace(z, read(35), 135, 13, [], TODAY, undefined, 70), "65 minutes more than your typical week of 70, in 13 weeks: about five minutes a week.");
  assert.equal(impliedPace(MARKER_BY_KEY.strength_week, read(1), 2, 13, [], TODAY, undefined, 1), "A session more than your typical week of 1, in 13 weeks.");
  assert.equal(impliedPace(MARKER_BY_KEY.longest_session, read(70), 60, 13, [], TODAY, undefined, 100), "1 h 00 is under your typical week of 1 h 40.");
  // with no typical week on file the note is the one it was
  assert.match(impliedPace(z, read(35), 50, 13, [], TODAY), /^15 minutes in 13 weeks/);
});

test("what moved in a finished week: each target at the end of the week before and at the end of that week", () => {
  // the week of 26 October, read on Sunday 8 November
  const targets = [tgt("mets", 8.4, 9.6, { start_on: "2026-05-08" }), tgt("weight", 75.6, 73.0), tgt("rhr", 54, 50), tgt("dose", 820, 1000)];
  const moves = weekMoves(targets, H, person, "2026-10-26", TODAY);
  assert.deepEqual(moves.map((m) => m.marker), ["mets", "weight", "rhr"], "the dose is a floor, read on the plan's own line");
  const by = Object.fromEntries(moves.map((m) => [m.marker, m]));
  // the fitness test of 1 November landed in that week
  assert.deepEqual([by.mets.before, by.mets.after, by.mets.fresh], ["8.4", "8.9", true]);
  assert.equal(by.weight.fresh, true); assert.notEqual(by.weight.before, by.weight.after);
  assert.equal(readingAt("mets", person, "2026-10-25").value, 8.4);
  // the week before it: no new test, so the figure stands
  const earlier = weekMoves(targets, H, person, "2026-10-19", TODAY);
  assert.deepEqual([earlier[0].before, earlier[0].after, earlier[0].fresh], ["8.4", "8.4", false]);
});

test("a blood target says which report it is read from once one newer than the start lands (board 04)", () => {
  const ldl = latestOf("ldl", person, TODAY);
  // set in April on April's report; October's report has landed since
  const after = paceOf(tgt("ldl", 143, 100, { start_on: "2026-04-14" }), H, ldl, TODAY);
  assert.equal(after.source, "from the report of 12 October");
  assert.equal(after.nowText, "131.0"); assert.ok(!/next in|retest|test again/i.test(after.pace_word), "no retest wording");
  // set on October's report itself: nothing newer, so the row waits and names no source
  const waiting = paceOf(tgt("ldl", 131, 100, { start_on: "2026-10-12" }), H, ldl, TODAY);
  assert.equal(waiting.source, null); assert.equal(waiting.pace_word, "October's report");
  // at the number, by the measured value: but a move inside LDL's usual swing is not called reached
  const at = paceOf(tgt("ldl", 143, 135, { start_on: "2026-04-14" }), H, ldl, TODAY);
  assert.equal(at.pace_word, "At your number"); assert.equal(at.tone, "neutral"); assert.equal(at.source, "from the report of 12 October");
  assert.equal(at.swing.words, "The move from 143 is inside LDL's usual swing, about 26 to 27%.");
  // a move of more than the swing is reached
  const reached = paceOf(tgt("ldl", 200, 135, { start_on: "2026-04-14" }), H, ldl, TODAY);
  assert.equal(reached.pace_word, "Reached"); assert.equal(reached.tone, "good"); assert.equal(reached.swing.state, "more");
  // the row waiting on its first report carries no swing, and neither does a marker that is not blood
  assert.equal(waiting.swing, null); assert.equal(paceOf(tgt("mets", 8.6, 9.6), H, read(8.9), TODAY).swing, null);
  // a marker that is not blood never carries a source
  assert.equal(paceOf(tgt("mets", 8.6, 9.6), H, read(8.9), TODAY).source, null);
});

test("a landed report writes one line: what it said, what it said before, and whether the target is reached", () => {
  const landed = { marker: "ldl", label: "LDL", value: 92, unit: "mg/dL", on: "2026-12-03", previous: 118 };
  assert.equal(landedLine(landed), "A report landed: LDL 92, from 118.");
  // at the number, but 118 to 92 is inside LDL's usual swing: the line says so and does not call it reached
  assert.equal(landedLine(landed, { start_value: 118, target_value: 100 }), "A report landed: LDL 92, from 118. It is at your number of 100. The move from 118 is inside LDL's usual swing, about 26 to 27%. So the horizon does not call it reached.");
  // a move of more than the swing is reached, and the line says why
  assert.equal(landedLine({ ...landed, previous: 160 }, { start_value: 160, target_value: 100 }), "A report landed: LDL 92, from 160. The target of 100 is reached. The move from 160 is more than LDL's usual swing of about 26 to 27%. The horizon keeps it as a floor to hold.");
  // a marker with no swing on file is read as it stands, and the line says that too
  assert.equal(landedLine({ marker: "triglycerides", label: "Triglycerides", value: 140, unit: "mg/dL", on: "2026-12-03", previous: 190 }, { start_value: 190, target_value: 150 }), "A report landed: Triglycerides 140, from 190. The target of 150 is reached. No usual swing is on file for triglycerides, so the number is read as it stands. The horizon keeps it as a floor to hold.");
  assert.equal(landedLine({ ...landed, value: 109 }, { start_value: 118, target_value: 100 }), "A report landed: LDL 109, from 118.");
  assert.equal(landedLine({ ...landed, previous: null }), "A report landed: LDL 92.");
  assert.equal(landedLine({ marker: "hba1c", label: "HbA1c", value: 5.4, unit: "%", on: "2026-12-03", previous: 5.7 }, { start_value: 5.7, target_value: 5.5 }), "A report landed: HbA1c 5.4, from 5.7. It is at your number of 5.5. The move from 5.7 is at the edge of HbA1c's usual swing, about 0.2 to 0.5 points at this level. So the horizon does not call it reached.");
  // a target with no start reads its direction, and its swing, from the reading before
  assert.ok(landedLine(landed, { start_value: null, target_value: 100 }).includes("It is at your number of 100"));
  // with no start and no reading before, there is nothing to read a swing from: the number is reached as it stands
  assert.equal(landedLine({ ...landed, previous: null }, { start_value: null, target_value: 90 }), "A report landed: LDL 92. The target of 90 is reached; the horizon keeps it as a floor to hold.");
  assert.equal(reachedTarget({ start_value: 49, target_value: 150 }, 152), true); assert.equal(reachedTarget({ start_value: 49, target_value: 150 }, 120), false);
  for (const start of [118, 160]) assert.ok(!/retest|test again|next test|another test/i.test(landedLine({ ...landed, previous: start }, { start_value: start, target_value: 100 })), "nothing asks for another test");
});


// ── the whole road (board 06) ──
const DONE = { starts_on: "2026-09-14", ends_on: "2026-11-08", title: "8 weeks" };   // a Monday to a Sunday: eight complete weeks, 14 Sep to 2 Nov

test("a horizon's complete weeks run from its first Monday to the last week that ends by its date", () => {
  assert.equal(horizonMondays(DONE).length, 8);
  assert.equal(horizonMondays(DONE)[0], "2026-09-14"); assert.equal(horizonMondays(DONE)[7], "2026-11-02");
  assert.equal(horizonMondays({ starts_on: "2026-11-09", ends_on: "2027-02-09" }).length, 13, "9 November to 9 February is thirteen complete weeks");
  assert.equal(horizonMondays({ starts_on: "2026-09-16", ends_on: "2026-11-08" })[0], "2026-09-21", "set on a Wednesday, the first complete week starts the Monday after");
  assert.equal(horizonWeeks(person, "dose", DONE).map((w) => w.v).join(","), "1040,880,1040,880,1040,880,1040,814");
});

test("the document as it stood on a day keeps only what was on file by then", () => {
  const then = upTo(person, "2026-10-01");
  assert.equal(latestOf("mets", then, "2026-10-02").value, 8.4, "November's test is not on file yet");
  assert.equal(latestOf("dose", then, "2026-10-02").value, 880, "the week of 21 September, the last complete one");
  assert.equal(latestOf("ldl", then, "2026-10-02").value, 143);
  assert.equal(latestOf("mets", person, TODAY).value, 8.9, "the person in hand is not changed");
});

test("an outcome is the pace rule read on the date: weeks met, the week a number was reached, or short by the gap", () => {
  const dose = outcomeOf(tgt("dose", 1040, 1000, { start_on: "2026-09-13" }), DONE, person);
  assert.equal(dose.word, "Reached in 4 of 8 weeks"); assert.equal(dose.tone, "caution"); assert.equal(dose.endText, "814");
  assert.equal(outcomeOf(tgt("dose", 1040, 800, { start_on: "2026-09-13" }), DONE, person).word, "Reached in 8 of 8 weeks");
  const held = outcomeOf(tgt("zone2_week", 90, 96, { start_on: "2026-09-13" }), DONE, person);
  assert.equal(held.word, "Reached in week 1"); assert.equal(held.tone, "good"); assert.equal(held.endText, "96");
  const lost = outcomeOf(tgt("zone2_week", 90, 100, { start_on: "2026-09-13" }), DONE, person);
  assert.equal(lost.word, "Reached in week 1, not held"); assert.equal(lost.tone, "caution");
  assert.equal(outcomeOf(tgt("zone2_week", 90, 150, { start_on: "2026-09-13" }), DONE, person).word, "54 minutes short");
  const mets = outcomeOf(tgt("mets", 8.4, 9.5, { start_on: "2026-05-08" }), DONE, person);
  assert.equal(mets.word, "0.6 METs short"); assert.equal(mets.startText, "8.4"); assert.equal(mets.endText, "8.9"); assert.equal(mets.targetText, "9.5");
  assert.equal(outcomeOf(tgt("mets", 8.4, 8.9, { start_on: "2026-05-08" }), DONE, person).word, "Reached");
  assert.equal(outcomeOf(tgt("ldl", 131, 100, { start_on: "2026-10-12" }), DONE, person).word, "No report since the start");
  assert.equal(outcomeOf(tgt("ldl", 143, 100, { start_on: "2026-04-14" }), DONE, person).word, "31 mg/dL short");
  // a blood target at its number on the date is reached only when the move is more than its usual swing
  const atNumber = outcomeOf(tgt("ldl", 143, 135, { start_on: "2026-04-14" }), DONE, person);
  assert.equal(atNumber.word, "At the number, inside its usual swing"); assert.equal(atNumber.tone, "neutral");
  assert.equal(atNumber.swing, "The move from 143 is inside LDL's usual swing, about 26 to 27%.");
  assert.equal(outcomeOf(tgt("ldl", 200, 135, { start_on: "2026-04-14" }), DONE, person).word, "Reached");
  assert.equal(mets.swing, null); assert.equal(mets.medicine, null);
  assert.equal(outcomeOf(tgt("grip", null, 40), DONE, person).word, "No reading");
  assert.equal(outcomesOf([tgt("mets", 8.4, 9.5), tgt("dose", 1040, 1000)], DONE, person).length, 2);
  for (const o of outcomesOf([tgt("mets", 8.4, 9.5, { start_on: "2026-05-08" }), tgt("dose", 1040, 1000), tgt("zone2_week", 90, 150)], DONE, person)) assert.ok(!/behind/.test(o.word), "the road is over: short, not behind");
});

test("the next horizon opens on the same span, and each row carries what the last road did", () => {
  assert.equal(lastRoadWords(tgt("mets", 8.4, 9.5, { start_on: "2026-05-08" }), DONE, person), "+0.5 METs in 8 weeks");
  assert.equal(lastRoadWords(tgt("dose", 1040, 1000), DONE, person), "1,000 held in 4 of 8");
  assert.equal(lastRoadWords(tgt("zone2_week", 90, 150), DONE, person), "90 → 96 in 8 weeks");
  assert.equal(lastRoadWords(tgt("weight", 75.4, 74.0), DONE, person), "−1.2 kg in 8 weeks");
  assert.equal(lastRoadWords(tgt("grip", null, 40), DONE, person), "No reading to compare");
  assert.deepEqual(nextSpan({ starts_on: "2026-11-09", ends_on: "2027-02-09", title: "3 months", months: 3 }, "2027-02-09"), { kind: 3, title: "", date: "" });
  assert.deepEqual(nextSpan({ starts_on: "2026-09-01", ends_on: "2027-04-18", title: "Boston Marathon", months: null }, "2027-04-18"), { kind: "date", title: "Boston Marathon", date: addDays("2027-04-18", 229) });
});

// ── the guards on a blood target (12 Nov 2026): every figure here is invented ──

test("a blood move is read against the marker's usual swing: inside, at its edge, more than, or none on file", () => {
  assert.deepEqual(swingRead("ldl", 110, 99), { state: "inside", range: "about 26 to 27%", words: "The move from 110 is inside LDL's usual swing, about 26 to 27%." });
  assert.equal(swingRead("ldl", 100, 74).state, "edge");
  assert.equal(swingRead("ldl", 100, 74).words, "The move from 100 is at the edge of LDL's usual swing, about 26 to 27%.");
  assert.equal(swingRead("apob", 100, 78).words, "The move from 100 is more than ApoB's usual swing of about 19%.");
  assert.equal(swingRead("fasting_glucose", 100, 92).words, "The move from 100 is inside fasting glucose's usual swing, about 15%.");
  assert.equal(swingRead("hba1c", 6.0, 5.2).state, "more");
  assert.equal(swingRead("hs_crp", 2.0, 1.2).words, "The move from 2 is inside hs-CRP's usual swing. It takes a rise to more than 3.2 times, or a fall of more than 69%, to be more than that.");
  assert.equal(swingRead("hs_crp", 2.0, 0.5).state, "more");
  // the four with no swing on file say so: the number is read as it stands
  for (const [k, name] of [["triglycerides", "triglycerides"], ["hdl", "HDL"], ["non_hdl", "non-HDL"], ["remnant", "remnant cholesterol"]]) assert.deepEqual(swingRead(k, 150, 120), { state: "none", range: null, words: `No usual swing is on file for ${name}, so the number is read as it stands.` });
  assert.equal(swingRead("ldl", 110, 110).words, "It has not moved from 110.");
  // only blood has a swing, and only two figures make a move
  assert.equal(swingRead("weight", 80, 70), null); assert.equal(swingRead("bp", 130, 110), null);
  assert.equal(swingRead("ldl", null, 99), null); assert.equal(swingRead("ldl", 110, null), null);
});

/** The same person, having told the app about a medicine: rows of the app's Metabolic section carry the answers. */
function withMedicine(rows) {
  const d = document();
  d.app_labs = [...d.app_labs, ...rows];
  return derivePerson(d);
}

test("a medicine on file is the newest answer given in the app, on a Metabolic row on or before the day", () => {
  const p = withMedicine([
    { measured_at: "2026-09-02T08:00:00", source: "metabolic", on_cholesterol_med: true, on_diabetes_med: false },
    { measured_at: "2026-10-12T08:00:00", source: "metabolic", waist_cm: 96 },                       // says nothing about a medicine
    { measured_at: "2026-10-20T08:00:00", source: "heart", on_cholesterol_med: false },               // not a row of the section that asks
  ]);
  const m = medicineOf("ldl", p, TODAY);
  assert.deepEqual(m, { words: "On cholesterol medication", said_on: "2026-09-02", line: "On cholesterol medication, as last said in the app on 2 September." });
  // every lipid target reads the one switch; the sugar markers and the cuff read their own
  for (const k of ["apob", "remnant", "non_hdl", "triglycerides", "hdl"]) assert.equal(medicineOf(k, p, TODAY)?.words, "On cholesterol medication", k);
  assert.equal(medicineOf("hba1c", p, TODAY), null, "the newest answer about diabetes medication is no");
  assert.equal(medicineOf("bp", p, TODAY), null, "nothing was ever said about blood pressure medication");
  assert.equal(medicineOf("hs_crp", p, TODAY), null); assert.equal(medicineOf("weight", p, TODAY), null);
  // as of a day before the answer, there is none; a later "no" ends it; another year is named
  assert.equal(medicineOf("ldl", p, "2026-09-01"), null);
  assert.equal(medicineOf("ldl", withMedicine([{ measured_at: "2026-09-02T08:00:00", source: "metabolic", on_cholesterol_med: true }, { measured_at: "2026-10-30T08:00:00", source: "metabolic", on_cholesterol_med: false }]), TODAY), null);
  assert.equal(medicineOf("fasting_glucose", withMedicine([{ measured_at: "2025-12-03T08:00:00", source: "metabolic", on_diabetes_med: true }]), TODAY).line, "On diabetes medication, as last said in the app on 3 December 2025.");
  assert.equal(medicineOf("bp", withMedicine([{ measured_at: "2026-11-01T08:00:00", source: "metabolic", on_bp_med: true }]), TODAY).line, "On blood pressure medication, as last said in the app on 1 November.");
  assert.equal(medicineOf("ldl", person, TODAY), null, "a person who has said nothing has no line");
});

test("a blood row carries both guards in the page's own sentences, and no guard names a cause, a number or a test", () => {
  // read from the row's own functions: while blood is out of Horizon no blood row reaches the page (the test after this one)
  const p = withMedicine([{ measured_at: "2026-09-02T08:00:00", source: "metabolic", on_cholesterol_med: true }]);
  const target = tgt("ldl", 143, 135, { start_on: "2026-04-14" });
  const ldl = paceOf(target, H, latestOf("ldl", p, TODAY), TODAY);
  const medicine = medicineOf("ldl", p, TODAY).line;
  assert.equal(ldl.pace_word, "At your number");
  assert.equal(ldl.swing.words, "The move from 143 is inside LDL's usual swing, about 26 to 27%.");
  assert.equal(medicine, "On cholesterol medication, as last said in the app on 2 September.");
  // on the date, the outcome carries the medicine on file by then
  assert.equal(outcomeOf(target, DONE, p).medicine, medicine);
  for (const text of [ldl.swing.words, medicine, landedLine({ marker: "ldl", label: "LDL", value: 131, unit: "mg/dL", on: "2026-10-12", previous: 143 }, { start_value: 143, target_value: 135 })]) assert.ok(!/because|due to|thanks to|should|aim for|recommend|retest|test again|another test/i.test(text), text);
});

// ── blood markers are out of Horizon, pending the lawyers' review (the founder's word, 12 Nov 2026) ──

test("no blood marker can be a target: not offered, not paced, not on the Overview's card, not in the check-in", () => {
  assert.equal(BLOOD_TARGETS_OPEN, false, "reopening is the founder's word, after the review");
  const blood = MARKERS.filter((m) => m.kind === "blood").map((m) => m.key);
  assert.deepEqual(blood, ["ldl", "apob", "remnant", "non_hdl", "triglycerides", "hdl", "hba1c", "fasting_glucose", "hs_crp"]);
  for (const k of blood) assert.equal(isTargetable(k), false, k);
  for (const k of ["mets", "dose", "weight", "bp", "rhr", "a_marker_the_catalogue_does_not_know"]) assert.equal(isTargetable(k), true, k);
  // not offered: the set-up's lists hold none, and the first seven are six
  assert.ok(TARGET_MARKERS.every((m) => m.kind !== "blood"));
  assert.deepEqual(FIRST_MARKERS, ["mets", "weight", "waist", "almi", "dose", "rhr"]);
  // a blood target already on file is left where it is and is not read
  const p = withMedicine([{ measured_at: "2026-09-02T08:00:00", source: "metabolic", on_cholesterol_med: true }]);
  const targets = [tgt("ldl", 143, 135, { start_on: "2026-04-14" }), tgt("mets", 8.6, 9.6), tgt("triglycerides", 97, 140, { start_on: "2026-10-12" }), tgt("dose", 820, 1000)];
  assert.deepEqual(openTargets(targets).map((t) => t.marker), ["mets", "dose"]);
  assert.deepEqual(pacesOf(targets, H, p, TODAY).map((x) => x.marker), ["mets", "dose"]);
  assert.deepEqual(outcomesOf(targets, DONE, p).map((x) => x.marker), ["mets", "dose"]);
  assert.deepEqual(Object.keys(horizonLinesByCard(H, targets, p, TODAY)).sort(), ["fitness", "movement"], "no line on the Body card");
  // and the check-in's inputs carry no blood row, no swing and nothing about a medicine
  const inputs = checkinInputs(H, targets, [], p, TODAY);
  assert.deepEqual(inputs.pace.map((x) => x.marker), ["mets", "dose"]);
  assert.ok(!/medic|swing|LDL|triglycer/i.test(JSON.stringify(inputs)));
  for (const row of inputs.pace) assert.deepEqual(Object.keys(row).sort(), ["expected_today", "label", "marker", "measured_on", "now", "pace_word", "said", "start", "target", "tone", "unit"]);
});

// ── a horizon reads from the day it was set (15 November 2026) ──

const MIDWEEK = { starts_on: "2026-11-18", ends_on: "2026-12-16", title: "A month" };   // a Wednesday to a Wednesday

test("a horizon's weeks: a short first one, full ones, a short last one", () => {
  assert.deepEqual(horizonSpans(MIDWEEK).map((s) => [s.n, s.from, s.to, s.days, s.full]), [
    [1, "2026-11-18", "2026-11-22", 5, false],
    [2, "2026-11-23", "2026-11-29", 7, true],
    [3, "2026-11-30", "2026-12-06", 7, true],
    [4, "2026-12-07", "2026-12-13", 7, true],
    [5, "2026-12-14", "2026-12-16", 3, false],
  ]);
  // the count starts on the first Monday: a short week has no number, and the weeks are the ones a plan asks in
  assert.deepEqual(horizonSpans(MIDWEEK).map((s) => s.week), [null, 1, 2, 3, null]);
  assert.deepEqual(weekOf(MIDWEEK, "2026-11-18"), { week: 0, weeks: 3, short: "first" });
  assert.deepEqual(weekOf(MIDWEEK, "2026-11-22"), { week: 0, weeks: 3, short: "first" }, "the Sunday is still the short first week");
  assert.deepEqual(weekOf(MIDWEEK, "2026-11-23"), { week: 1, weeks: 3, short: null }, "week 1 starts on the first Monday, whatever day the horizon was set");
  assert.deepEqual(weekOf(MIDWEEK, "2026-12-16"), { week: 3, weeks: 3, short: "last" });
  assert.deepEqual(weekOf(MIDWEEK, "2027-01-01"), { week: 3, weeks: 3, short: "last" }, "after the date it is still the last week");
  assert.equal(weekWords(MIDWEEK, "2026-11-20"), "a short first week"); assert.equal(weekWords(MIDWEEK, "2026-12-01"), "week 2 of 3"); assert.equal(weekWords(MIDWEEK, "2026-12-15"), "the short last week");
  assert.equal(spanOf(MIDWEEK, "2026-12-15").from, "2026-12-14");
  assert.deepEqual(horizonMondays(MIDWEEK), ["2026-11-23", "2026-11-30", "2026-12-07"], "the full weeks are the ones a plan asks in");
  // Monday to Sunday: nothing short, nothing to explain
  const whole = { starts_on: "2026-11-16", ends_on: "2026-12-13" };
  assert.equal(horizonSpans(whole).length, 4); assert.equal(horizonSpans(whole).every((s) => s.full), true);
  assert.equal(weeksWords(whole), "");
  assert.equal(weeksWords(MIDWEEK), "This horizon reads from the day it was set: a short first week, Wed 18 to Sun 22 Nov, then 3 weeks from Monday to Sunday, then a short last week, Mon 14 to Wed 16 Dec. A short week is shown as the days it holds and is not judged against a weekly number.");
  assert.equal(daysWords("2026-11-30", "2026-12-06"), "Mon 30 Nov to Sun 6 Dec");
  assert.equal(daysWords("2026-11-23", "2026-11-23"), "Mon 23 Nov");
});

/** An invented person around a horizon set on a Wednesday: sessions before it, inside its short week and in its first full week. */
function midweekPerson() {
  const act = (day, hh, type, mins, met, z2) => ({ timestamp: `${day}T${hh}:00:00`, activity_name: type === "strength" ? "Strength" : "Walk", activity_type: type, intensity_category: "moderate", duration_minutes: mins, met_minutes: met, zone2_minutes: z2, source: "healthkit" });
  const row = (week_start, workouts, dose, z2, strength) => ({ week_start, source: "sync", synced_at: "2026-12-01T06:00:00Z", workouts, dose_met_min: dose, dose_goal_met_min: 1000, zone2_min: z2, zone3_min: 0, strength_sessions: strength });
  return {
    doc: { weeks: [row("2026-11-09", 1, 300, 35, 0), row("2026-11-16", 3, 310, 37, 1), row("2026-11-23", 2, 490, 64, 0)] },
    acts: [
      act("2026-11-10", "07", "aerobic", 40, 300, 35),   // the week before the horizon
      act("2026-11-16", "07", "aerobic", 30, 150, 25),   // the Monday of the week it was set in: before the day it was set
      act("2026-11-19", "07", "aerobic", 30, 160, 12),   // inside the short first week
      act("2026-11-21", "09", "strength", 25, 0, 0),
      act("2026-11-24", "07", "aerobic", 45, 240, 31),   // the first full week
      act("2026-11-26", "07", "aerobic", 45, 250, 33),
    ],
    // the app's own days: the zone minutes of the short week are read from here
    signals: [{ day: "2026-11-16", zone2_min: 25, zone3_min: 0, steps: 7000 }, { day: "2026-11-19", zone2_min: 12, zone3_min: 4, steps: 8000 }, { day: "2026-11-20", steps: 9000 }],
    weights: [], profile: null, by: new Map(), crf: [],
  };
}

test("a short week is counted from its own days, not from the app's row for the whole calendar week", () => {
  const p = midweekPerson(), first = horizonSpans(MIDWEEK)[0];
  const f = spanFigures(p, first);
  assert.equal(f.dose, 160, "the Monday session, before the horizon was set, is left out");
  assert.equal(f.zone2, 12); assert.equal(f.zone3, 4, "the zone minutes are the app's own days");
  assert.equal(f.strength, 1); assert.equal(f.sessions, 2); assert.equal(f.from, "sessions");
  // a full week reads as any week does: the app's row
  assert.equal(spanFigures(p, horizonSpans(MIDWEEK)[1]).dose, 490);
  assert.equal(spanFigures(p, horizonSpans(MIDWEEK)[1]).from, "app");
  // a short week with nothing in it is a dash, not a nought
  assert.equal(spanFigures(p, horizonSpans(MIDWEEK)[4]).dose, null);
});

test("a weekly target reads the horizon's own weeks, never the week before it", () => {
  const p = midweekPerson();
  const targets = [
    { marker: "zone2_week", label: "Zone 2 a week", unit: "min", start_value: 35, start_on: "2026-11-15", target_value: 90, cadence: "weekly" },
    { marker: "dose", label: "Weekly dose", unit: "MET-min", start_value: 300, start_on: "2026-11-15", target_value: 450, cadence: "weekly" },
    { marker: "strength_week", label: "Strength a week", unit: "sessions", start_value: 0, start_on: "2026-11-15", target_value: 1, cadence: "weekly" },
    { marker: "steps", label: "Steps a day", unit: "steps", start_value: 7000, start_on: "2026-11-17", target_value: 9000, cadence: "weekly" },
  ];
  // the Sunday of the short first week: the figure is the week so far, and nothing is judged
  const fri = pacesOf(targets, MIDWEEK, p, "2026-11-22");
  assert.deepEqual([fri[0].week.value, fri[0].week.from, fri[0].week.upto, fri[0].week.full, fri[0].week.days], [12, "2026-11-18", "2026-11-22", false, 5]);
  assert.equal(fri[0].now, null, "last week's 35 is from before the horizon and is not read");
  assert.equal(fri[0].pace_word, "No full week yet"); assert.equal(fri[0].tone, "neutral"); assert.equal(fri[0].judged, null);
  assert.equal(fri[1].pace_word, "No full week yet");
  assert.equal(fri[2].pace_word, "No full week yet", "a strength session in a short week is shown, and reaches nothing");
  assert.equal(fri[2].week.value, 1); assert.equal(fri[1].week.text, "160");
  // a rolling average names its days
  assert.equal(fri[3].window, "3 days on file, 16 to 20 Nov"); assert.equal(fri[3].week, undefined);
  // the Monday after the first full week: the pace is read from it, and the week in progress starts again
  const mon = pacesOf(targets, MIDWEEK, p, "2026-11-30");
  assert.equal(mon[0].now, 64); assert.deepEqual(mon[0].judged, { from: "2026-11-23", to: "2026-11-29", text: "64" });
  assert.equal(mon[0].week.n, 3); assert.equal(mon[0].week.value, null);
  assert.equal(mon[2].week.value, null, "a week with no session on file yet is a dash, not 0 sessions"); assert.equal(mon[2].week.text, "—");
  assert.equal(mon[1].pace_word, "Reached in 1 of 1 full week"); assert.equal(mon[1].tone, "good");
  assert.deepEqual(fullWeeksSoFar(p, "dose", MIDWEEK, "2026-11-30"), [{ week_start: "2026-11-23", v: 490 }]);
  assert.equal(weekSoFar(p, "dose", MIDWEEK, "2026-12-20"), null, "after the date there is no week in progress");
  assert.equal(windowWords({ value: 1, on: "2026-11-14", unit: null, writer: null, from: "2026-11-08", n: 7 }), "8 to 14 Nov");
});

test("the check-in's week is the horizon week that has just ended, short or full", () => {
  const p = midweekPerson();
  // the first Monday: the week that ended is the short one, Wednesday to Sunday
  const first = checkinInputs(MIDWEEK, [], [{ kind: "sessions_week", label: "Three sessions a week", n: 3 }], p, "2026-11-23");
  assert.deepEqual([first.week.from, first.week.to, first.week.days, first.week.short], ["2026-11-18", "2026-11-22", 5, true]);
  assert.equal(first.week.dose, 160); assert.equal(first.week.zone2, 12); assert.equal(first.week.strength, 1); assert.equal(first.week.sessions, 2);
  assert.deepEqual(first.adherence, [], "a weekly count is not read against a short week");
  assert.deepEqual([first.horizon.week_of, first.horizon.weeks_total, first.horizon.short_week], [1, 3, null], "the Monday it is written on is week 1");
  // the Monday after: a full week, the app's own row
  const second = checkinInputs(MIDWEEK, [], [], p, "2026-11-30");
  assert.deepEqual([second.week.from, second.week.to, second.week.days, second.week.short, second.week.dose], ["2026-11-23", "2026-11-29", 7, false, 490]);
  // the day it was set: no week of the horizon has ended, and the week before it is not read
  const day0 = checkinInputs(MIDWEEK, [], [], p, "2026-11-18");
  assert.deepEqual([day0.week.from, day0.week.days, day0.week.dose, day0.week.sessions], [null, 0, null, 0]);
});

// ── the Monday check-in as short lines (16 November 2026) ──

/** A pace row as the check-in's inputs carry it, for the counted lines: the word, its colour, the figure as printed. */
const row = (marker, pace_word, tone, now = null, value = 1) => ({ marker, label: MARKER_BY_KEY[marker].label, unit: MARKER_BY_KEY[marker].unit, start: null, now: now == null ? null : value, target: 1, expected_today: null, pace_word, measured_on: null, tone, said: { start: null, now, target: null, expected: null } });

test("a figure is said with its unit as the page prints the two: a comma in the thousands, hours and minutes, one session", () => {
  assert.equal(withUnit(MARKER_BY_KEY.steps, "5,610", 5610.14), "5,610 steps");
  assert.equal(withUnit(MARKER_BY_KEY.sleep, "7 h 50", 470), "7 h 50", "a time carries its own units");
  assert.equal(withUnit(MARKER_BY_KEY.strength_week, "1", 1.08), "1 session", "the unit follows the figure as printed");
  assert.equal(withUnit(MARKER_BY_KEY.strength_week, "2", 2), "2 sessions");
  assert.equal(withUnit(MARKER_BY_KEY.body_fat, "18.4", 18.4), "18.4%");
  assert.equal(withUnit(MARKER_BY_KEY.sri, "84", 84), "84", "a marker with no unit is its figure");
  assert.equal(withUnit(MARKER_BY_KEY.bp, "118/76", 118), "118/76 mmHg", "the reading's own print wins");
  assert.equal(withUnit(MARKER_BY_KEY.grip, "—", null), null, "a dash is nothing to say");
  assert.equal(listWords(["a"]), "a"); assert.equal(listWords(["a", "b"]), "a and b"); assert.equal(listWords(["a", "b", "c"]), "a, b and c");
});

test("the check-in's inputs carry each figure as the page prints it, beside the number the table reads", () => {
  const targets = [tgt("mets", 8.6, 9.6), tgt("dose", 820, 1000), tgt("steps", 8000, 9000), tgt("rhr", 54, 50), tgt("sleep", 470, 480), tgt("bp", 120, 115), tgt("grip", null, 40)];
  const inp = checkinInputs(H, targets, [], person, TODAY);
  const said = Object.fromEntries(inp.pace.map((p) => [p.marker, p.said]));
  assert.deepEqual(said.mets, { start: "8.6 METs", now: "8.9 METs", target: "9.6 METs", expected: "8.9 METs" });
  assert.equal(said.dose.now, "1,040 MET-min"); assert.equal(said.dose.target, "1,000 MET-min");
  assert.equal(said.dose.expected, null, "a number held every week has no line to the date");
  assert.equal(said.steps.now, "8,300 steps"); assert.equal(said.rhr.now, "52 bpm", "52.43 on file, 52 on the page");
  assert.equal(said.sleep.now, "8 h 06"); assert.equal(said.bp.now, "118/76 mmHg");
  assert.deepEqual(said.grip, { start: null, now: null, target: "40.0 kg", expected: null });
  // the number beside it is unchanged: the email's table and the next check-in still read it
  assert.equal(inp.pace.find((p) => p.marker === "rhr").now, 52.43);
  assert.deepEqual(inp.pace.map((p) => p.tone).sort().filter((t, i, a) => a.indexOf(t) === i).every((t) => ["good", "caution", "neutral"].includes(t)), true);
});

test("the counted lines: what is on pace as a count and names, the rest with their reasons, four targets or forty", () => {
  // every target on pace
  assert.deepEqual(countedLines([row("mets", "On pace", "good"), row("steps", "On pace", "good"), row("bp", "On pace", "good")], null),
    [{ head: "On pace", text: "All 3 targets: fitness, steps a day and blood pressure." }]);
  assert.deepEqual(countedLines([row("mets", "On pace", "good")], null), [{ head: "On pace", text: "Fitness, your one target." }]);
  // a horizon set mid-week, on its first Monday: the weekly targets wait for a full week, and the line says when it ends
  const first = countedLines([row("mets", "On pace", "good"), row("rhr", "On pace", "good"), row("dose", "No full week yet", "neutral"), row("zone2_week", "No full week yet", "neutral"), row("strength_week", "No full week yet", "neutral")], "2026-11-22");
  assert.deepEqual(first, [
    { head: "On pace", text: "2 of 5 targets: fitness and resting heart rate." },
    { head: "Waiting on a full week", text: "Weekly dose, zone 2 a week and strength a week. The first full week ends on Sunday 22 November." },
  ]);
  // a target simply on pace is named; one that is ahead, reached or behind carries its figure; a word keeps its sense in a sentence
  const mixed = countedLines([
    row("mets", "On pace", "good", "8.9 METs"), row("weight", "Ahead of pace", "good", "73.1 kg"), row("grip", "Held", "good", "41.0 kg"), row("dose", "Reached in 3 of 3 full weeks", "good", "1,040 MET-min"),
    row("bp", "Held: the move is inside what two readings differ by", "neutral", "121/78 mmHg"),
    row("waist", "A centimetre behind", "caution", "96 cm"), row("zone2_week", "Reached in 2 of 5 full weeks", "caution", "102 min"), row("strength_week", "Slightly behind", "caution", "0 sessions", 0),
    row("chair_stands", "No reading yet", "neutral"),
  ], "2026-11-22");
  assert.deepEqual(mixed, [
    { head: "On pace", text: "5 of 9 targets: fitness, weight (73.1 kg, ahead of pace), grip strength (held), weekly dose (reached in 3 of 3 full weeks) and blood pressure (held)." },
    { head: "Not on pace", text: "Waist, a centimetre behind (96 cm now); zone 2 a week, reached in 2 of 5 full weeks; strength a week, slightly behind; chair stand, no reading yet." },
  ]);
  assert.ok(!/\b0 sessions/.test(linesText(mixed)), "never a nought");
  // nothing on pace and two reasons to wait: one line, each reason said once
  assert.deepEqual(countedLines([row("dose", "No full week yet", "neutral"), row("grip", "No reading yet", "neutral"), row("sppb", "No reading yet", "neutral")], "2026-11-22"),
    [{ head: "Waiting", text: "Weekly dose, no full week yet; grip strength and SPPB, no reading yet." }]);
  // past four targets off pace the figures are left to the table above and a shared word is said once, so the line stays short
  const many = countedLines([row("mets", "0.1 METs behind", "caution", "8.9 METs"), ...["weight", "waist", "rhr"].map((m) => row(m, "Slightly behind", "caution", "1 x")), row("steps", "246 steps behind", "caution", "5,695 steps"), row("bp", "Slightly behind", "caution", "121/78 mmHg")], null);
  assert.deepEqual(many, [{ head: "Not on pace", text: "Fitness, 0.1 METs behind; weight, waist, resting heart rate and blood pressure, slightly behind; steps a day, 246 steps behind." }]);
  assert.deepEqual(countedLines([], null), [], "a horizon with no target has no counted line");
  // the inputs carry them, worked out from the same rows
  const inp = checkinInputs(H, [tgt("mets", 8.6, 9.6), tgt("dose", 820, 1000)], [], person, TODAY);
  assert.deepEqual(inp.lines, countedLines(inp.pace, "2026-09-13"));
  assert.equal(inp.lines[0].head, "On pace");
});

test("a check-in kept as lines is read back as lines; prose is left as prose", () => {
  const lines = [{ head: CHECKIN_HEADS.week, text: "5 sessions and 1,040 MET-min against your goal of 1,000 MET-min." }, { head: CHECKIN_HEADS.on, text: "All 2 targets: fitness and weekly dose." }, { head: CHECKIN_HEADS.plan, text: PLAN_NOTHING }];
  const text = linesText(lines);
  assert.equal(text.split("\n").length, 3);
  assert.deepEqual(checkinLinesOf(text), lines);
  assert.deepEqual(checkinLinesOf("The week: A short week.\n\nThe plan: Nothing in it: not yet."), [{ head: "The week", text: "A short week." }, { head: "The plan", text: "Nothing in it: not yet." }], "a colon inside the words stays in the words");
  // every check-in written before 16 November 2026 is one paragraph; a month's read may be two
  assert.equal(checkinLinesOf("The week closed with 1,040 MET-min. Fitness is on pace."), null);
  assert.equal(checkinLinesOf("November closed with four full weeks.\n\nThe plan was kept in three of them."), null);
  assert.equal(checkinLinesOf("The week: one line is a sentence, not a list."), null);
  assert.equal(checkinLinesOf("The week: A short week.\nA row with no head."), null, "one row out of shape and the whole is prose");
  assert.equal(checkinLinesOf(""), null); assert.equal(checkinLinesOf(null), null);
});

test("the Guide is shown figures as the page prints them: no raw decimal, no nought, no minutes for a night", () => {
  const targets = [tgt("mets", 8.6, 9.6), tgt("dose", 820, 1000), tgt("steps", 8000, 9000), tgt("rhr", 54, 50), tgt("sleep", 470, 480), tgt("strength_week", 1, 2)];
  const plan = [{ kind: "sessions_week", label: "Five sessions a week", n: 5 }, { kind: "bedtime_by", label: "In bed by 23:30", n: 1410 }, { kind: "steps_day", label: "9,000 steps a day", n: 9000 }];
  const inp = checkinInputs(H, targets, plan, person, TODAY);
  const week = guideView(inp, "week");
  assert.deepEqual(week.week, { from: "2026-10-26", to: "2026-11-01", days: 7, short: false, sessions: "5 sessions", dose: "1,040 MET-min", goal: "1,000 MET-min", zone2: "102 min", zone3: "38 min", strength: "1 strength session" });
  const rhr = week.pace.find((p) => p.label === "Resting heart rate");
  assert.deepEqual(rhr, { label: "Resting heart rate", start: "54 bpm", now: "52 bpm", target: "50 bpm", expected_today: rhr.expected_today, pace_word: rhr.pace_word, measured_on: rhr.measured_on });
  assert.equal(week.pace.find((p) => p.label === "Sleep").now, "8 h 06");
  assert.deepEqual(week.plan, [{ label: "Five sessions a week", n: 5 }, { label: "In bed by 23:30", by: "23:30" }, { label: "9,000 steps a day", n: "9,000" }]);
  assert.equal(week.adherence.find((a) => a.label === "9,000 steps a day").done, "8,300");
  assert.deepEqual(week.written, inp.lines.map((l) => `${l.head}: ${l.text}`), "the counted lines, so the Guide does not write them again");
  const json = JSON.stringify(week);
  assert.ok(!/52\.43|1410|\b486\b|"marker"|"unit"|"tone"|"said"/.test(json), json);
  // a month's read keeps the week's sleep and mornings, as printed; a Monday check-in is not shown them
  assert.ok(!("rhr" in week.week) && !("sleep_avg" in week.week) && !("hrv" in week.week));
  const month = guideView(inp, "month");
  assert.equal(month.week.sleep_avg, "8 h 06"); assert.equal(month.week.rhr, "52 bpm"); assert.equal(month.week.hrv, "48 ms");
  assert.ok(!("written" in month), "a month's read is prose, with no line written for it");
  // inputs from a page that predates `said` are printed by the same rule
  const old = { ...inp, pace: inp.pace.map(({ said, tone, ...rest }) => rest), lines: undefined };
  assert.deepEqual(guideView(old, "week").pace, week.pace);
  assert.ok(!("written" in guideView(old, "week")));
});

test("a short week, an empty week and a weekly figure that came to nothing are said in words", () => {
  const p = midweekPerson();
  const first = checkinInputs(MIDWEEK, [tgt("dose", 400, 500, { start_on: "2026-11-18" })], [], p, "2026-11-23");
  const v = guideView(first, "week");
  assert.equal(v.week.short, true); assert.equal(v.week.sessions, "2 sessions"); assert.equal(v.week.dose, "160 MET-min");
  assert.ok(!("goal" in v.week), "a short week is not shown a weekly number to be read against");
  assert.equal(weekLine(first), "A short week of 5 days, Wed 18 to Sun 22 Nov: 2 sessions, 160 MET-min, 12 min in zone 2 and 1 strength session. A short week is not read against a weekly number.");
  assert.deepEqual(first.lines, [{ head: "Waiting on a full week", text: "Weekly dose. The first full week ends on Sunday 29 November." }]);
  // the day it was set: no week has ended, and there is no line for one
  const day0 = checkinInputs(MIDWEEK, [], [], p, "2026-11-18");
  assert.deepEqual(guideView(day0, "week").week, { from: null, to: null, days: 0, short: false });
  assert.equal(weekLine(day0), null);
  // a full week
  assert.equal(weekLine(checkinInputs(H, [], [], person, TODAY)), "5 sessions, 1,040 MET-min against your goal of 1,000 MET-min, 102 min in zone 2 and 1 strength session.");
  // a week with nothing on file, and a strength target that week
  const empty = derivePerson({ ...document(), activities: [], weeks: [] });
  const none = checkinInputs(H, [tgt("strength_week", 1, 2)], [], empty, TODAY);
  assert.equal(guideView(none, "week").week.sessions, "none on file");
  assert.equal(weekLine(none), "No session on file for Mon 26 Oct to Sun 1 Nov.");
  assert.ok(!/"0 |: ?0[,}]/.test(JSON.stringify(guideView(none, "week").week)), "no nought in the week");
  for (const row of guideView(none, "week").pace) assert.notEqual(row.now, "0 sessions");
});
