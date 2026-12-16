// The Horizon page in five steps (the founder, 28 November 2026): the steps and where each stands, what Start needs
// and what it asks the function for, what the health questions mean with no weekly amounts, and the end. Every
// figure here is invented. `npm test`.
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import RULES from "../src/data/plan-rules.ts";
import COMMUNITY, { eatingLinkOf } from "../src/data/community.ts";
import { addDays } from "../src/my-health/derive/format.ts";
import { addMonths, horizonSpans, weekOf } from "../src/my-health/horizon/derive.ts";
import { WORDS, weightRefusal, checkWeight } from "../src/my-health/horizon/bodyTargets.ts";
import { SCREEN_QUESTIONS } from "../src/my-health/horizon/guidePlan.ts";
import { HORIZON_FIVE_STEPS, HORIZON_OLD_PAGES, HORIZON_TABS } from "../src/my-health/horizon/pages.ts";
import { loadAsked } from "../src/my-health/horizon/fiveReady.ts";
import {
  STEPS, WEEKS, NOT_ASKED, SCREEN_LINE, SCREEN_HELP, PAIN_LINE, stepItems, stepStates, openStep, twelveWeeksFrom, finalOpensOn, finalOpen, effortLines, effortOnly, outcomeOf,
  emptyDraft, typedNumber, fieldOf, startOf, targetOf, targetProblem, missingOf, setupDone, answersOfDraft, startTargets, startPayload,
  bodyRows, endsWritten, lockedWords, finalWaits, unfinishedStart, UNFINISHED_WORDS,
} from "../src/my-health/horizon/fiveSteps.ts";

const read = (p) => readFileSync(new URL(p, import.meta.url), "utf8");
const TODAY = "2026-11-28";                                             // a Saturday
// Asha: Verve has her weight from the app; her waist and hip are typed today.
const KNOWN = { weight: { value: 72.04, on: "2026-11-24" }, waist: null, hip: null };
const ctx = { known: KNOWN, heightCm: 162, today: TODAY };
function full(over = {}) {
  return { ...emptyDraft(), health_now: "Tired by the afternoon.", health_wanted: "Walk up the hill without stopping.", obstacles: ["Time", "", "Sleep"], limits: "none",
    screen: { active: true, disease: false, symptoms: false }, figures: { weight: "72.0", waist: "88", hip: "104" }, aim: "lose", targets: { weight: "67", waist: "84", hip: "100" }, ...over };
}

// ── the switch, and where the page is mounted ──

test("one switch turns the page on, and nothing of the older page was removed", () => {
  assert.equal(HORIZON_FIVE_STEPS, true);
  assert.equal(HORIZON_OLD_PAGES, false);
  const view = read("../src/my-health/views/Horizon.tsx");
  // a horizon: its tabs and its steps are drawn where the three tabs were, and the three tabs are still there behind them
  assert.match(view, /if \(HORIZON_FIVE_STEPS && simpleOn && \(isTab\(seen\) \|\| isStep\(seen\)\)\) \{\s+return \(\s+<FiveHorizon /);
  assert.ok(view.indexOf("<FiveHorizon ") < view.indexOf("<SimpleHorizon "), "the switch is read before the three tabs");
  assert.match(view, /<SimpleHorizon title=/);
  // a set-up: the five steps only once a horizon can be started on them; until the answer is known, neither set-up
  assert.match(view, /const fiveSetup = HORIZON_FIVE_STEPS && showSetup && tester && owner;/);
  assert.match(view, /\{fiveSetup && fiveReady === true\s+\? <FiveSetup /);
  assert.match(view, /: fiveSetup && fiveReady == null\s+\? calm/);
  assert.match(view, /\? <QuickSetup /);
  // a horizon set on this page is never handed to the page for one the Guide read to its date
  assert.match(view, /const readToDate = !!current && isDone\(current\) && !\(HORIZON_FIVE_STEPS && !!aimOf\(current\)\);/);
  // and once started it is not offered a pause: its dates stay as they were set
  assert.match(view, /pause=\{pause && !\(HORIZON_FIVE_STEPS && aimOf\(h\)\) \?/);
  for (const f of ["SimpleHorizon.tsx", "QuickSetup.tsx"]) assert.ok(read(`../src/my-health/views/${f}`).length > 4000, f + " is kept");
});

test("a horizon can be started on the page only when the database and the function both know the three body targets", () => {
  const code = read("../src/my-health/horizon/fiveReady.ts");
  assert.match(code, /const \[db, plan\] = await Promise\.all\(\[bodyTargetsReady\(sb\), planAnswer\(sb\)\]\);/);
  // since 29 November 2026 a yes is kept for the tab (tests/horizon-load.test.mjs); the rule itself is unchanged
  assert.match(code, /const yes = db && plan\.ok && plan\.out\?\.body_targets === true;\n\s+if \(yes\) saidYes = true;\n\s+return yes;/);
  assert.match(code, /catch \{ return false; \}/);
});

// ── the steps of a horizon that has started, as a list (16 December 2026) ──

test("the sidebar's steps: the three it was set with ticked, the final one with its week, then open, then ticked", () => {
  const h = { starts_on: "2026-11-30", ends_on: "2027-02-21" };
  const at = (today, ends = 0, aim = "lose") => stepItems(stepStates({ horizon: h, aim, today, ends }), 12).map((i) => [i.title, i.state, i.note]);
  const set = [["Questionnaire", "done", null], ["Initial assessment", "done", null], ["Set target", "done", null]];
  assert.deepEqual(at("2026-12-16"), [...set, ["Final assessment", "ahead", "week 12"]]);
  assert.deepEqual(at("2027-02-15"), [...set, ["Final assessment", "open", "Open"]]);
  assert.deepEqual(at("2027-02-16", 3), [...set, ["Final assessment", "done", null]]);
  // a horizon set before those steps existed lists the one it has
  assert.deepEqual(at("2026-12-16", 0, null), [["Set target", "done", null]]);
});

test("the steps are in the sidebar for everyone, at the foot of the Snapshot on a phone, and nowhere while a horizon is being set up", () => {
  const view = read("../src/my-health/views/Horizon.tsx"), five = read("../src/my-health/views/FiveSteps.tsx"), snap = read("../src/my-health/views/Snapshot.tsx"), page = read("../src/pages/my-health.astro");
  assert.match(view, /const withSteps = HORIZON_FIVE_STEPS && HORIZON_SNAPSHOT && simpleOn;/);
  assert.match(view, /return \(\) => \{ actions\.quietHead\(false\); deps\.onSteps\?\.\(null\); \};/);
  // a member, who has no list of horizons there, has the steps
  assert.match(page, /const steps = horizonStepRows\(\);[^]{0,260}if \(!horizonListOn\.value\) \{ fillHorizonSlot\(steps\); return; \}/);
  // hidden in the phone's row of chips, where the list at the foot of the Snapshot takes their place, at the same width
  assert.match(page, /@media \(max-width: 1023\.98px\) \{[^]*?#tabbar \.mh-step \{ display: none; \}/);
  assert.match(snap, /lg:hidden" data-snapshot="steps"/);
  assert.match(five, /<StartAndFinish items=\{items\} onOpen=\{go\} you=\{owner\} \/>/);
  // the set-up keeps its row of five and is handed no steps for the sidebar
  const setup = five.slice(five.indexOf("export function FiveSetup("), five.indexOf("export function FiveHorizon("));
  assert.match(setup, /<StepsRow /);
  assert.doesNotMatch(setup, /onSteps|StartAndFinish|HORIZON_SNAPSHOT/);
});

test("no card holds another on the page with the Snapshot, and the three body figures are named in no headline of it", () => {
  const snap = read("../src/my-health/views/Snapshot.tsx"), words = snap.replace(/\/\*[\s\S]*?\*\//g, "");
  assert.doesNotMatch(words, /start_value|target_value|bodyRows|BodyTable/);
  // "Weight, waist and hip here" is the one line that says what the final assessment asks, in its last week
  assert.equal((words.match(/Weight, waist and hip/g) ?? []).length, 1);
  assert.doesNotMatch(words, /—|\bmet\b/);
  // every figure is one of the site's two styles
  assert.doesNotMatch(words, /font-mono|text-\[2[1-9]px\]/);
});

// ── the five steps ──

test("five steps, in one order, each with a full name and one word for a phone", () => {
  assert.deepEqual(STEPS.map((s) => s.key), ["questions", "start", "target", "weeks", "final"]);
  assert.deepEqual(STEPS.map((s) => s.title), ["Questionnaire", "Initial assessment", "Set target", "Weeks 1 to 12", "Final assessment"]);
  assert.deepEqual(STEPS.map((s) => s.short), ["Questions", "Start", "Target", "Weeks", "Final"]);
  for (const s of STEPS) assert.doesNotMatch(s.short, /\s/, "one word");
  assert.equal(WEEKS, 12);
  // the weeks keep the three tabs they always had, after the Snapshot (16 December 2026)
  assert.deepEqual(HORIZON_TABS.map((t) => t[1]), ["Snapshot", "This week", "Past weeks", "Your plan"]);
});

test("a set-up: a step is done when it holds what it asks, and the first one that does not is the one in play", () => {
  const at = (setup) => stepStates({ horizon: null, today: TODAY, setup });
  assert.deepEqual(at({ questions: false, start: false, target: false }), { questions: "current", start: "ahead", target: "ahead", weeks: "ahead", final: "ahead" });
  assert.deepEqual(at({ questions: true, start: false, target: false }), { questions: "done", start: "current", target: "ahead", weeks: "ahead", final: "ahead" });
  // in order (29 November 2026): a step whose fields are full waits behind an unfinished one, and is not reached
  assert.deepEqual(at({ questions: false, start: true, target: false }), { questions: "current", start: "ahead", target: "ahead", weeks: "ahead", final: "ahead" });
  assert.deepEqual(at({ questions: false, start: true, target: true }), { questions: "current", start: "ahead", target: "ahead", weeks: "ahead", final: "ahead" });
  // all three ready: Start is pressed on Target, so that is the step in play
  assert.deepEqual(at({ questions: true, start: true, target: true }), { questions: "done", start: "done", target: "current", weeks: "ahead", final: "ahead" });
  assert.equal(openStep(at({ questions: true, start: false, target: false })), "start");
});

test("a horizon set on the page: its three set-up steps are done, its weeks are in play, and Final opens in the last week", () => {
  const h = { ...twelveWeeksFrom(TODAY), aim: "lose" };
  const at = (today, ends = 0) => stepStates({ horizon: h, aim: "lose", today, ends });
  assert.deepEqual(at("2026-12-10"), { questions: "done", start: "done", target: "done", weeks: "current", final: "ahead" });
  assert.equal(openStep(at("2026-12-10")), "weeks");
  assert.equal(finalOpensOn(h), "2027-02-15", "the Monday of week 12");
  assert.equal(finalOpen(h, "2027-02-14"), false);
  assert.equal(finalOpen(h, "2027-02-15"), true);
  assert.deepEqual([at("2027-02-15").weeks, at("2027-02-15").final], ["current", "current"]);
  assert.equal(openStep(at("2027-02-15")), "final", "the step that waits to be written is the one opened");
  assert.deepEqual([at("2027-02-22", 2).weeks, at("2027-02-22", 2).final], ["done", "current"]);
  assert.deepEqual(at("2027-02-22", 3), { questions: "done", start: "done", target: "done", weeks: "done", final: "done" });
  assert.equal(openStep(at("2027-02-22", 3)), "weeks");
});

test("a step is a page with an address, and every tab is the weeks'; the row of five and its rule are kept behind the switch", () => {
  const view = read("../src/my-health/views/FiveSteps.tsx");
  assert.match(view, /const open: StepKey = HORIZON_SNAPSHOT \? \(isTab\(page\) \? "weeks" : page\) : picked \?\? \(tab !== "now" \? "weeks" : openStep\(states\)\);/);
  // the page with the Snapshot is drawn first, and the row of five is what is left when the switch is off
  assert.ok(view.indexOf("  if (HORIZON_SNAPSHOT) {") > 0 && view.indexOf("  if (HORIZON_SNAPSHOT) {") < view.indexOf("<StepsRow states={states} open={open} onOpen={setPicked} />"));
  // a new horizon is looked at from its own steps again
  assert.match(view, /useEffect\(\(\) => \{ setPicked\(null\); \}, \[h\.id\]\);/);
});

test("a horizon set before this page: its first two steps and its last were never asked", () => {
  const old = { starts_on: "2026-11-17", ends_on: "2027-02-22", aim: null };
  const s = stepStates({ horizon: old, aim: null, today: "2026-12-10" });
  assert.deepEqual(s, { questions: "not-asked", start: "not-asked", target: "done", weeks: "current", final: "not-asked" });
  assert.equal(openStep(s), "weeks");
  assert.equal(stepStates({ horizon: { ...old, closed_at: "2026-12-01T00:00:00Z" }, aim: null, today: "2026-12-10" }).weeks, "done");
  assert.equal(NOT_ASKED, "This horizon was set before this step was part of Horizon.");
});

// ── twelve weeks ──

test("twelve whole weeks from any day: it reads from that day and always ends on a Sunday", () => {
  for (let i = 0; i < 14; i++) {
    const day = addDays("2026-11-23", i);                                // a Monday, then every day of two weeks
    const t = twelveWeeksFrom(day);
    assert.equal(t.starts_on, day);
    assert.equal(new Date(t.firstMonday + "T00:00:00").getDay(), 1, day);
    assert.equal(new Date(t.ends_on + "T00:00:00").getDay(), 0, day);
    assert.ok(t.firstMonday >= day && t.firstMonday < addDays(day, 7));
    const spans = horizonSpans(t);
    assert.equal(spans.filter((s) => s.full).length, WEEKS, day);
    assert.deepEqual(spans.filter((s) => s.week != null).map((s) => s.week), Array.from({ length: WEEKS }, (_, k) => k + 1));
    assert.equal(spans[spans.length - 1].full, true, "no short last week");
    assert.equal(weekOf(t, t.firstMonday).week, 1);
    // never longer than the three months a founding member's horizon may run (the function's length.ts)
    assert.ok(t.ends_on <= addMonths(day, 3), `${day} ends ${t.ends_on}`);
  }
  // the closest it comes: set on a Tuesday in a short February
  assert.deepEqual(twelveWeeksFrom("2027-02-02"), { starts_on: "2027-02-02", ends_on: "2027-05-02", firstMonday: "2027-02-08" });
  assert.equal(addMonths("2027-02-02", 3), "2027-05-02");
});

// ── the health questions, with no weekly amounts ──

test("the three health questions keep their rule, and here they decide only what is said and named", () => {
  const yes = (active, disease, symptoms) => ({ active, disease, symptoms });
  assert.equal(outcomeOf({ active: true }), null, "nothing is said until all three are answered");
  assert.deepEqual(effortLines({ active: true }, "pain"), [PAIN_LINE]);
  assert.deepEqual(effortLines(yes(true, false, false), "none"), []);
  assert.deepEqual(effortLines(yes(false, false, false), "none"), [SCREEN_LINE.easy4]);
  assert.match(SCREEN_LINE.easy4, new RegExp(`first four weeks`));
  assert.equal(RULES.screening.harderAfterWeeks, 4);
  assert.deepEqual(effortLines(yes(true, true, false), "none"), [SCREEN_LINE.easy]);
  // the fourth answer's third choice reads as the screen's "easy", and is said once
  assert.deepEqual(effortLines(yes(true, false, false), "limit"), [SCREEN_LINE.easy]);
  assert.deepEqual(effortLines(yes(true, true, false), "limit"), [SCREEN_LINE.easy]);
  assert.deepEqual(effortLines(yes(false, false, false), "pain"), [SCREEN_LINE.easy4, PAIN_LINE]);
  // a doctor first: one line, and nothing about which activities are named, because none is
  for (const limit of ["none", "pain", "limit"]) assert.deepEqual(effortLines(yes(true, false, true), limit), [SCREEN_LINE.none]);
  assert.deepEqual(effortLines(yes(false, true, false), "pain"), [SCREEN_LINE.none]);
  assert.match(SCREEN_LINE.none, /^See a doctor/);
  assert.match(SCREEN_LINE.none, /You can still set your three targets/);
  // under the names of activities the page says what was left out once: only the lines about effort are added there
  assert.deepEqual(effortOnly(yes(false, false, false), "pain"), [SCREEN_LINE.easy4]);
  assert.deepEqual(effortOnly(yes(true, false, true), "pain"), []);
  // the three questions are the plan's own, word for word; the line under the second leaves out the plan it no longer has
  const plan = SCREEN_QUESTIONS.find((q) => q.key === "disease").help;
  assert.ok(plan.startsWith(SCREEN_HELP.disease.replace(/\.$/, "")), "the same line, cut before the plan is named");
  assert.doesNotMatch(SCREEN_HELP.disease, /plan/);
  assert.match(read("../src/my-health/views/FiveSteps.tsx"), /\{SCREEN_QUESTIONS\.map\(\(q\) => \(/);
});

// ── what Start needs ──

test("nothing is missing from a full draft, and Start may be pressed", () => {
  assert.deepEqual(missingOf(full(), ctx), []);
  assert.deepEqual(setupDone(missingOf(full(), ctx)), { questions: true, start: true, target: true });
});

test("what is required before Start, each said in plain words under its own step", () => {
  const words = (d) => missingOf(d, ctx).map((m) => `${m.step}: ${m.words}`);
  assert.deepEqual(words(emptyDraft()), [
    "questions: Your current health, in your own words", "questions: The health you want, in your own words", "questions: At least one obstacle",
    "questions: The question about running and hard exercise", "questions: The three health questions",
    "start: Your weight", "start: Your waist", "start: Your hip", "target: An aim",
  ]);
  assert.deepEqual(words(full({ health_now: "  " })), ["questions: Your current health, in your own words"]);
  assert.deepEqual(words(full({ obstacles: ["", " ", ""] })), ["questions: At least one obstacle"]);
  assert.deepEqual(words(full({ limits: null })), ["questions: The question about running and hard exercise"]);
  assert.deepEqual(words(full({ screen: { active: true, disease: false } })), ["questions: The three health questions"]);
  assert.deepEqual(words(full({ figures: { weight: "72.0", waist: "", hip: "104" } })), ["start: Your waist"]);
  assert.deepEqual(words(full({ figures: { weight: "72.0", waist: "about 88", hip: "104" } })), ["start: Your waist"], "words are not a figure");
  assert.deepEqual(words(full({ aim: null })), ["target: An aim"]);
  assert.deepEqual(words(full({ targets: { weight: "", waist: "84", hip: "100" } })), ["target: A target for your weight"]);
  assert.deepEqual(setupDone(missingOf(full({ aim: null }), ctx)), { questions: true, start: true, target: false });
});

test("a weight target Verve will not set is refused in the rule's own words", () => {
  const start = 72.0;
  // 72.0 less 0.68 a week for twelve weeks is 63.84: the lowest set is 63.9
  const tooLow = full({ targets: { weight: "60", waist: "84", hip: "100" } });
  const line = weightRefusal(checkWeight({ startKg: start, targetKg: 60, weeks: WEEKS, heightCm: 162 }), WEEKS);
  assert.equal(line, "The lowest Verve will set is 63.9 kg: 0.68 kg (1.5 lb) a week over 12 weeks.");
  assert.equal(targetProblem("weight", tooLow, start, 162), line);
  assert.deepEqual(missingOf(tooLow, ctx).map((m) => m.words), [`Your weight target: ${line}`]);
  assert.equal(targetProblem("weight", full({ targets: { weight: "63.9", waist: "84", hip: "100" } }), start, 162), null);
  // no height on the profile: a lower weight cannot be checked, and the page says what to add
  assert.equal(targetProblem("weight", full(), start, null), "Add your height first. Verve checks a lower weight against it.");
  // to lose weight the weight target is lower than the start
  assert.equal(targetProblem("weight", full({ targets: { weight: "73", waist: "84", hip: "100" } }), start, 162), "To lose weight, your weight target is under 72.0 kg.");
  // a waist and a hip are the person's own figures: any figure is taken
  assert.equal(targetProblem("waist", full({ targets: { weight: "67", waist: "95", hip: "100" } }), 88, 162), null);
  assert.equal(targetProblem("waist", full({ targets: { weight: "67", waist: "ninety", hip: "100" } }), 88, 162), "Type a figure, such as 68.5.");
  // to build, a weight may go up; below its start it is still held to the two lines
  assert.equal(targetProblem("weight", full({ aim: "build", targets: { weight: "74", waist: "88", hip: "104" } }), start, 162), null);
  assert.equal(targetProblem("weight", full({ aim: "build", targets: { weight: "60", waist: "88", hip: "104" } }), start, 162), line);
});

test("to maintain, the three targets are held where they start and none is typed", () => {
  const d = full({ aim: "maintain", targets: { weight: "", waist: "", hip: "" } });
  assert.deepEqual(missingOf(d, ctx), []);
  assert.deepEqual(startTargets(d, KNOWN, TODAY).map((t) => [t.marker, t.start_value, t.target_value]), [["weight", 72, 72], ["waist", 88, 88], ["hip", 104, 104]]);
  assert.equal(targetOf("waist", d, 88), 88);
});

test("a start figure: Verve's own keeps its own day, one typed today is today's", () => {
  assert.equal(fieldOf("weight", 72.04), "72.0");
  assert.equal(fieldOf("waist", 88.4), "88");
  assert.deepEqual(startOf("weight", full(), KNOWN, TODAY), { value: 72, on: "2026-11-24", typed: false });
  assert.deepEqual(startOf("weight", full({ figures: { weight: "71.6", waist: "88", hip: "104" } }), KNOWN, TODAY), { value: 71.6, on: TODAY, typed: true });
  assert.deepEqual(startOf("waist", full(), KNOWN, TODAY), { value: 88, on: TODAY, typed: true });
  assert.equal(startOf("hip", full({ figures: { weight: "72.0", waist: "88", hip: "" } }), KNOWN, TODAY), null);
  assert.equal(typedNumber("71,6"), 71.6, "a comma is read as a decimal point");
  for (const no of ["", " ", "0", "-3", "abc", "7 2", "1e3"]) assert.equal(typedNumber(no), null, JSON.stringify(no));
});

test("what Start hands the function: twelve weeks, the three body targets, no weekly plan and none of the Guide's check-ins", () => {
  const d = full();
  const targets = startTargets(d, KNOWN, TODAY);
  assert.deepEqual(targets, [
    { marker: "weight", label: "Weight", unit: "kg", start_value: 72, start_on: "2026-11-24", target_value: 67, cadence: "weekly" },
    { marker: "waist", label: "Waist", unit: "cm", start_value: 88, start_on: TODAY, target_value: 84, cadence: "monthly" },
    { marker: "hip", label: "Hip", unit: "cm", start_value: 104, start_on: TODAY, target_value: 100, cadence: "when-measured" },
  ]);
  assert.equal(startTargets(full({ aim: null }), KNOWN, TODAY), null);
  assert.equal(startTargets(full({ targets: { weight: "67", waist: "", hip: "100" } }), KNOWN, TODAY), null);
  assert.deepEqual(startPayload({ personId: "p1", today: TODAY, aim: "lose", targets, timezone: "Asia/Kolkata" }), {
    person_id: "p1", title: "Lose weight", kind: "date", months: null, starts_on: TODAY, ends_on: "2027-02-21", targets,
    plan: { rows: [], author: null }, checkin_monday: false, checkin_month: false, send_to_coach: false, email_checkin: false, timezone: "Asia/Kolkata",
  });
  assert.deepEqual(answersOfDraft(d), { health_now: "Tired by the afternoon.", health_wanted: "Walk up the hill without stopping.", obstacles: ["Time", "Sleep"], limits: "none" });
  assert.equal(answersOfDraft(full({ limits: null })), null);
});

test("Start writes in WIRING.md's order through ../horizon/startNow.ts: the horizon, the answers with the health questions, then the aim, last", () => {
  const view = read("../src/my-health/views/FiveSteps.tsx");
  const now = read("../src/my-health/horizon/startNow.ts");
  const at = (src, s) => { const i = src.indexOf(s); assert.ok(i > 0, s); return i; };
  // the page hands the writes to runStart and draws the horizon it gets back
  const order = [at(view, "const out = await runStart({ startedId, answersKept, writes: {"), at(view, "start: () => startHorizon(sb, payload)"), at(view, "answers: (id) => saveAnswers(sb, id, uid, answers)"),
    at(view, "screen: (id) => saveScreen(sb, id, uid, eff.screen as ScreenAnswers)"), at(view, "aim: (id) => setAim(sb, id, aim)"), at(view, "await onStarted(out.id, startedHorizon({")];
  assert.deepEqual(order, [...order].sort((a, b) => a - b));
  // in runStart: the start, then the answers and the health answers together, then the aim alone, then what may cost a line
  const steps = [at(now, "const res = await a.writes.start();"), at(now, "await Promise.all(["), at(now, "const aimErr = await a.writes.aim(id);"), at(now, "a.writes.afterwards ?? []")];
  assert.deepEqual(steps, [...steps].sort((a, b) => a - b));
  // a write that fails stops Start before the aim is written; pressing Start again picks up the same horizon
  assert.match(now, /let id = a\.startedId;\s+if \(!id\) \{/);
  assert.match(view, /disabled=\{busy \|\| waiting \|\| missing\.length > 0\} aria-disabled=\{busy \|\| waiting \|\| missing\.length > 0\}\s+class=\{missing\.length \? quietNext : primary\} data-five="start-button"/);
  // the hip goes to the function with the other two: the page adds no target of its own
  assert.doesNotMatch(view, /addTarget|updateTarget|removeTarget|updateHorizon|saveProgramme|saveGuidePlan/);
});

test("a horizon whose Start did not finish is told apart from one set before the page", () => {
  const three = [{ marker: "weight" }, { marker: "waist" }, { marker: "hip" }];
  const made = { aim: null, kind: "date", checkin_monday: false, checkin_month: false, targets: three };
  assert.equal(unfinishedStart(made), true);
  assert.equal(unfinishedStart({ ...made, aim: "lose" }), false, "its aim was written: it has started");
  assert.equal(unfinishedStart({ ...made, kind: "months" }), false);
  assert.equal(unfinishedStart({ ...made, checkin_monday: true }), false, "the Guide checks in on it: an older horizon");
  assert.equal(unfinishedStart({ ...made, targets: [{ marker: "weight" }, { marker: "waist" }] }), false);
  assert.equal(unfinishedStart({ ...made, targets: [...three, { marker: "dose" }] }), false);
  assert.match(UNFINISHED_WORDS, /Delete it in Settings, then set it again\.$/);
});

test("someone a horizon is shared with is named no activity: the answers that rule one out are the owner's alone", () => {
  const view = read("../src/my-health/views/FiveSteps.tsx");
  assert.match(view, /\(asked && owner \? waysFor\(\{/);
  assert.match(view, /if \(!owner\) \{ setAsked\(true\); return; \}/);
});

test("a read of the answers that failed is never taken for a horizon with no answers", async () => {
  const view = read("../src/my-health/views/FiveSteps.tsx");
  assert.match(view, /const read = readOk && \(!aim \|\| \(!!answers && !!screen\)\);/);
  // the two reads, against a client that answers as the database would
  const client = (answers, screen) => ({ from: (table) => { const q = { select: () => q, eq: () => q, maybeSingle: async () => (table === "horizon_answers" ? answers : screen) }; return q; } });
  const row = { horizon_id: "h1", health_now: "Tired.", health_wanted: null, obstacle_1: "Time", obstacle_2: null, obstacle_3: null, limits: "pain", answered_at: "2026-11-28T08:00:00Z" };
  const yes = { horizon_id: "h1", user_id: "u1", active: true, disease: false, symptoms: false };
  assert.deepEqual(await loadAsked(client({ data: row, error: null }, { data: yes, error: null }), "h1"),
    { read: true, answers: { health_now: "Tired.", health_wanted: null, obstacles: ["Time"], limits: "pain" }, screen: { active: true, disease: false, symptoms: false } });
  // none on file, and the reads came back: a horizon set before the questions were asked
  assert.deepEqual(await loadAsked(client({ data: null, error: null }, { data: null, error: null }), "h1"), { read: true, answers: null, screen: null });
  // either read failing is "could not tell"
  assert.equal((await loadAsked(client({ data: null, error: { message: "network" } }, { data: yes, error: null }), "h1")).read, false);
  assert.equal((await loadAsked(client({ data: row, error: null }, { data: null, error: { message: "network" } }), "h1")).read, false);
  assert.deepEqual(await loadAsked({ from: () => { throw new Error("offline"); } }, "h1"), { read: false, answers: null, screen: null });
});

// ── the three figures, once set, and the end ──

test("the three figures of a horizon, in order, with the word at the end", () => {
  const targets = [
    { id: "t3", marker: "hip", start_value: 104, target_value: 100, end_value: 99, end_on: "2027-02-18" },
    { id: "t1", marker: "weight", start_value: 72, target_value: 67, end_value: 68.4, end_on: "2027-02-18" },
    { id: "t2", marker: "waist", start_value: 88, target_value: 84, end_value: 84, end_on: "2027-02-18" },
  ];
  const rows = bodyRows(targets, "lose");
  assert.deepEqual(rows.map((r) => [r.key, r.start, r.target, r.end, r.unit, r.word]), [
    ["weight", "72.0", "67.0", "68.4", "kg", WORDS.closer], ["waist", "88", "84", "84", "cm", WORDS.reached], ["hip", "104", "100", "99", "cm", WORDS.past],
  ]);
  assert.equal(endsWritten(targets), 3);
  // before the end nothing is said, and a figure that ended further off gets no word
  const open = bodyRows([{ id: "t1", marker: "weight", start_value: 72, target_value: 67 }], "lose");
  assert.deepEqual([open[0].end, open[0].word], [null, null]);
  assert.equal(bodyRows([{ id: "t1", marker: "weight", start_value: 72, target_value: 67, end_value: 73 }], "lose")[0].word, null);
  assert.equal(bodyRows(targets, "maintain")[0].held, true);
  // a horizon set before this page has other targets: none of the three is made up for it
  assert.deepEqual(bodyRows([{ marker: "dose", start_value: 600, target_value: 1000 }], null), []);
  for (const w of Object.values(WORDS)) assert.doesNotMatch(w, /\bmet\b/i);
});

test("after Start the Target step says, in words, that it stays as it is", () => {
  const h = twelveWeeksFrom(TODAY);
  assert.equal(lockedWords(h), "Set on 28 November. Your aim and your three targets stay as they are until 21 February.");
  assert.equal(finalWaits(h), "This opens in your last week, from 15 February. You measure your weight, waist and hip again then.");
});

// ── the page's words and the one link ──

test("eating: one sentence, and one fixed link that is drawn only when it has been set", () => {
  assert.equal(COMMUNITY.eatingLine, "This plan covers activity. Eating is covered in the community");
  assert.equal(COMMUNITY.eatingLink, "", "empty until the founder gives the address");
  assert.equal(eatingLinkOf(), null);
  assert.equal(eatingLinkOf({ eatingLink: "https://www.skool.com/a-group/classroom" }), "https://www.skool.com/a-group/classroom");
  for (const no of ["http://example.com", "javascript:alert(1)", "https://a b", "www.skool.com", " "]) assert.equal(eatingLinkOf({ eatingLink: no }), null, no);
  const view = read("../src/my-health/views/FiveSteps.tsx");
  assert.match(view, /\{COMMUNITY\.eatingLine\}\{link \? <>: <a href=\{link\}/);
  assert.equal(view.split("<EatingLine />").length - 1, 3, "once under a set-up, once under a horizon, and once under the row of five kept behind the switch");
});

test("the page's figures are the site's two figure styles, and weight, waist and hip are never headlines", () => {
  const view = read("../src/my-health/views/FiveSteps.tsx");
  assert.doesNotMatch(view, /font-mono|tabular-nums/, "no figure style of the page's own");
  assert.ok(view.includes("t-figure-row") && view.includes("t-figure "));
  // the three figures are drawn in the Target step and the Final step, and in the start list of the assessment
  assert.equal(view.split("<BodyTable ").length - 1, 2);
  const head = view.slice(view.indexOf('data-five="head"'), view.indexOf("<StepsRow states={states} open={open} onOpen={setPicked} />"));
  assert.doesNotMatch(head, /body|BodyTable|t-figure/, "nothing above the row of steps is a body figure");
  // no dash as punctuation, and a goal is "reached", never "met"
  const words = view.replace(/\/\*[\s\S]*?\*\//g, "").replace(/\/\/.*$/gm, "");
  assert.doesNotMatch(words, /—| – /);
  assert.doesNotMatch(words, /\bmet\b(?!-| per|PerMinute)/i);
  assert.match(words, /This is not medical advice\./);
});
