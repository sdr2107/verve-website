// Three places where two pages of My health said two things (the founder's recording of the whole site, 11 December
// 2026): "steps a day" on Movement and on Horizon, the count beside "Body" in the sidebar and on the Body page, and
// a tile's date that named no month. Each now has one reading. Every figure here is invented. `npm test`.
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { derivePerson } from "../src/my-health/derive/person.ts";
import { addDays, dayWord, monthOf, readingDay } from "../src/my-health/derive/format.ts";
import { bodyHeadline, bodyListOf, bodyOutsideCount } from "../src/my-health/derive/body.ts";
import { labsJudged } from "../src/my-health/derive/labs.ts";
import { doneBetween, stepsADay } from "../src/my-health/horizon/weekDone.ts";

const src = (p) => readFileSync(new URL(`../src/${p}`, import.meta.url), "utf8");
const doc = (over = {}) => ({
  generated_at: "2026-12-11", me: { id: "u1", email: "x@y", profile: null, role: null }, people: [], grants_to_me: [],
  person: { id: "p1", owner_id: "u1", account_id: "u1", name: "Asha", born_year: 1981 },
  labs: [], imaging: [], reports: [], files: [], weeks: [], web_crf: [], web_body: [], app_labs: [], activities: [], waist: [], app_crf: [],
  profile: { weekly_met_hours_goal: 15, height_cm: 162, sex: "female", age: 45 },
  signals: [], weights: [], note: null, sharing: [], sharing_pros: [], invites: [], asked: [], requests: [], ai: { summary: null, consent: null }, ...over,
});

// ── steps a day ─────────────────────────────────────────────────────────────────────────

// Asha on Friday 11 December: a full week before at 9,000 a day, then Monday to Thursday, and no count yet today.
const MON = "2026-12-07", FRI = "2026-12-11";
const before = [0, 1, 2, 3, 4, 5, 6].map((i) => ({ day: addDays("2026-11-30", i), steps: 9000 }));
const thisWeek = [6000, 5000, 7000, 3000].map((steps, i) => ({ day: addDays(MON, i), steps }));
const asha = derivePerson(doc({ signals: [...before, ...thisWeek] }));

test("steps a day for a week is the days of that week that carry a count", () => {
  assert.equal(stepsADay(asha.signals, MON, addDays(FRI, 1)), 5250, "Monday to Thursday: 21,000 over four days");
  // the last seven days would take in last Saturday and Sunday: (18,000 + 21,000) over six days
  assert.notEqual(stepsADay(asha.signals, MON, addDays(FRI, 1)), 6500);
  assert.equal(stepsADay(asha.signals, "2026-11-30", MON), 9000, "a finished week: all seven");
  assert.equal(stepsADay(asha.signals, "2026-12-14", "2026-12-21"), null, "a week with no count says nothing, never a nought");
  assert.equal(stepsADay(null, MON, addDays(FRI, 1)), null);
});

test("Horizon's row and the Movement page read the one figure", () => {
  assert.equal(doneBetween(asha, MON, addDays(FRI, 1), false).steps, stepsADay(asha.signals, MON, addDays(FRI, 1)));
  const overview = src("my-health/views/Overview.tsx");
  assert.match(overview, /const steps = stepsADay\(d\.signals, monday, addDays\(today, 1\)\);/);
  assert.doesNotMatch(overview, /const steps = heart\?\.steps\.avg/, "not the last seven days under a heading that names the week");
});

// ── the count beside "Body" ─────────────────────────────────────────────────────────────

const lab = (analyte, value, unit, lo, hi) => ({ analyte, value, unit, measured_on: "2026-11-20", report_path: "u/r.pdf", ref_low: lo, ref_high: hi });
// One row of the app's Body list outside the app's band (LDL), and two blood-count values outside their lab's
// printed range that the Body list does not carry.
const labs = [lab("LDL Cholesterol", 160, "mg/dL", null, 100), lab("HbA1c", 5.4, "%", 4, 5.7), lab("Haemoglobin", 11, "g/dL", 12, 15), lab("Platelet Count", 500, "10^3/uL", 150, 450)];

test("the sidebar's Body count is the Body page's count, not every lab value against its printed range", () => {
  const d = derivePerson(doc({ labs }));
  const list = bodyListOf(d);
  assert.equal(labsJudged(labs).outside, 3, "three values sit outside their lab's own range");
  assert.equal(list.outside.length, 1);
  assert.equal(bodyHeadline(list), "One marker outside its range: LDL");
  assert.equal(bodyOutsideCount(d), list.outside.length, "the sidebar says what the headline names");
  assert.equal(bodyOutsideCount(null), 0);
  assert.equal(bodyOutsideCount(derivePerson(doc())), 0);
  const page = src("pages/my-health.astro");
  assert.match(page, /const outside = bodyOutsideCount\(derived\);\s*setTabCount\("body",/);
  assert.doesNotMatch(page, /labsJudged/);
});

// ── a reading's day ─────────────────────────────────────────────────────────────────────

test("a reading from this month keeps its weekday; from another month it names the month, from another year the year", () => {
  const today = "2026-12-11";
  assert.equal(readingDay("2026-12-10", today), dayWord("2026-12-10"));
  assert.equal(readingDay("2026-12-01", today), dayWord("2026-12-01"));
  const sep = readingDay("2026-09-21", today);
  assert.notEqual(sep, dayWord("2026-09-21"), "not \"21 Mon\", which reads as this month's");
  assert.ok(sep.includes(monthOf("2026-09-21")) && sep.includes("21") && !sep.includes("2026"));
  assert.equal(sep, new Date("2026-09-21T00:00:00").toLocaleDateString(undefined, { day: "numeric", month: "short" }));
  // the same day of the month, a month earlier
  assert.ok(readingDay("2026-11-11", today).includes(monthOf("2026-11-11")));
  const old = readingDay("2025-12-21", today);
  assert.ok(old.includes("2025") && old.includes(monthOf("2025-12-21")), "December of another year is not this December");
});

test("the tiles, their opened text and the cards' latest days are written with it", () => {
  const overview = src("my-health/views/Overview.tsx");
  assert.match(overview, /l\.d === todayStr\(\) \? "today" : readingDay\(l\.d, todayStr\(\)\)/, "the tile");
  assert.match(overview, /night of \$\{readingDay\(sl\.day, today\)\}/);
  assert.match(overview, /Last \$\{readingDay\(lastDay, today\)\}/);
  assert.doesNotMatch(src("my-health/derive/lenses.ts"), /dayWord\(/, "the opened tile's sentence is a latest reading too");
});
