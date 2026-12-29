// What is left between a member's link and their first Monday (the founder's mock "Verve · joining Horizon from
// Skool", 29 December 2026, board 05): four rows that tick themselves, the words under each, who is shown the list,
// and how the page draws it. The fixture person is Asha. `npm test`.
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import {
  ALL_DONE, FREE_FITNESS_TESTS, HORIZON_ROW, NOT_SENDING, ROW_STATE, ROW_TITLES, SENDING_TICKS, START_BUTTON, START_HEADING,
  ledeOf, startList, startListShown, testLine,
} from "../src/my-health/horizon/startList.ts";

const read = (p) => readFileSync(new URL(p, import.meta.url), "utf8");
const facts = (over = {}) => ({ name: "Asha", sending: false, test: false, started: false, ...over });
const rowsOf = (l) => Object.fromEntries(l.rows.map((r) => [r.key, r]));

test("the four rows, in order, by their names", () => {
  const l = startList(facts(), true);
  assert.deepEqual(l.rows.map((r) => r.key), ["on", "sending", "test", "horizon"]);
  assert.deepEqual(l.rows.map((r) => r.title), ["Horizon is on", "Your app is sending", "Fitness test", "Your Horizon"]);
  assert.deepEqual({ ...ROW_TITLES }, { on: "Horizon is on", sending: "Your app is sending", test: "Fitness test", horizon: "Your Horizon" });
  assert.equal(START_HEADING, "Your Horizon set-up");
  assert.equal(START_BUTTON, "Set up Horizon");
});

test("straight after the press: Horizon is on is ticked, three are left, and each says what to do", () => {
  const l = startList(facts(), true), r = rowsOf(l);
  assert.equal(l.left, 3);
  assert.equal(l.lede, "Three things are left before your first Monday. Each one ticks itself.");
  assert.deepEqual([r.on.done, r.on.lines, r.on.button], [true, [], null]);
  // the Backup switch: where it is, and that the row ticks by itself
  assert.deepEqual([r.sending.done, r.sending.lines, r.sending.button], [false, ["Nothing has arrived yet. In the Verve app: Settings, Your data, Backup. Switch it on.", "This ticks when your first day arrives."], null]);
  assert.equal(NOT_SENDING, r.sending.lines[0]); assert.equal(SENDING_TICKS, r.sending.lines[1]);
  assert.deepEqual([r.test.done, r.test.lines, r.test.button], [false, [testLine()], null]);
  // the one button of the list is on the last row
  assert.deepEqual([r.horizon.done, r.horizon.lines, r.horizon.button], [false, ["Questions, your starting figures, your target."], "Set up Horizon"]);
  assert.equal(HORIZON_ROW, r.horizon.lines[0]);
  assert.equal(l.rows.filter((x) => x.button).length, 1);
});

test("a row that is ticked says nothing under it, and the count follows", () => {
  const two = startList(facts({ sending: true }), true), r2 = rowsOf(two);
  assert.deepEqual([r2.sending.done, r2.sending.lines], [true, []]);
  assert.equal(two.lede, "Two things are left before your first Monday. Each one ticks itself.");
  const one = startList(facts({ sending: true, test: true }), true), r1 = rowsOf(one);
  assert.deepEqual([r1.test.done, r1.test.lines], [true, []]);
  assert.equal(one.lede, "One thing is left before your first Monday. It ticks itself.");
  // a horizon started with something else still open: its row is ticked and the button is gone
  const started = startList(facts({ started: true }), false), rs = rowsOf(started);
  assert.deepEqual([rs.horizon.done, rs.horizon.lines, rs.horizon.button], [true, [], null]);
  assert.equal(started.left, 2);
  const none = startList(facts({ sending: true, test: true, started: true }), true);
  assert.equal(none.left, 0); assert.equal(none.lede, ALL_DONE); assert.equal(ALL_DONE, "Everything is in place.");
});

test("on a later visit the lede names no Monday: the first one may have passed", () => {
  assert.equal(ledeOf(3, false), "Three things are left. Each one ticks itself.");
  assert.equal(ledeOf(2, false), "Two things are left. Each one ticks itself.");
  assert.equal(ledeOf(1, false), "One thing is left. It ticks itself.");
  assert.equal(ledeOf(0, false), "Everything is in place.");
  assert.equal(startList(facts({ test: true }), false).lede, "Two things are left. Each one ticks itself.");
});

test("a fact the page has not read yet is a row not ticked that says nothing: \"nothing has arrived\" is never a guess", () => {
  const l = startList(facts({ sending: null, test: null, started: null }), true), r = rowsOf(l);
  assert.deepEqual([r.sending.done, r.sending.lines], [false, []]);
  assert.equal(r.test.done, false);
  assert.equal(r.horizon.done, false);
  assert.equal(l.left, 3);
});

test("the fitness test's line follows how many tests the app in the stores gives free", () => {
  assert.equal(testLine(1), "In the Verve app. The first test is free.");
  assert.equal(testLine(3), "In the Verve app. Three tests are free.");
  assert.equal(testLine(2), "In the Verve app. Two tests are free.");
  // the app in the stores today gives one; the build after 1.6.3 gives three, and this number changes on the day it is in both stores
  assert.equal(FREE_FITNESS_TESTS, 1);
  assert.equal(testLine(), "In the Verve app. The first test is free.");
});

test("who is shown the list on a later visit: a member of the community, on their own page, with every fact read and something left", () => {
  const shown = (over, f = {}) => startListShown({ member: true, self: true, facts: facts(f), ...over });
  assert.equal(shown({}), true);
  assert.equal(shown({}, { sending: true, test: true }), true, "the horizon itself is still left");
  assert.equal(shown({}, { started: true }), true, "started, and the app has sent nothing: the Backup switch is still said");
  assert.equal(shown({}, { sending: true, test: true, started: true }), false, "every row ticked: the list is gone");
  // nobody else: an account on the team's lists, a Pro account from the stores, a person looking at somebody else's page
  assert.equal(shown({ member: false }), false);
  assert.equal(shown({ self: false }), false);
  // one fact still on its way: the list waits, so it never appears and then goes
  for (const k of ["sending", "test", "started"]) assert.equal(shown({}, { [k]: null }), false, k);
});

test("the owner's voice: no dash, no exclamation mark, nothing is \"met\", no word says Pro, nothing internal", () => {
  const all = [START_HEADING, START_BUTTON, ...Object.values(ROW_TITLES), NOT_SENDING, SENDING_TICKS, HORIZON_ROW, ALL_DONE, ROW_STATE.done, ROW_STATE.left,
    testLine(1), testLine(3), ...[0, 1, 2, 3].flatMap((n) => [ledeOf(n, true), ledeOf(n, false)])];
  for (const s of all) {
    assert.equal(/[—–!]/.test(s), false, s);
    assert.equal(/\bmet\b/i.test(s), false, s);
    assert.equal(/\bPro\b/.test(s), false, s);
    assert.equal(/null|undefined|sync|signal|crf|NaN/i.test(s), false, s);
    assert.equal(/\s{2,}|^\s|\s$/.test(s), false, s);
  }
});

// ── the page ──

const page = read("../src/pages/my-health.astro");
const script = page.slice(page.lastIndexOf("<script>"));

test("the page's facts are its own reads: the app's last send, the newest fitness test, the horizons read for this person", () => {
  assert.match(script, /function startFacts\(\): StartFacts \{\n\s+const d = person\?\.self \? derivedSignal\.value : null;\n\s+return \{\n\s+name: firstNameSignal\.value,\n\s+sending: d \? lastSent\(d\) != null : null,\n\s+test: d \? latestOf\("mets", d, todayStr\(\)\) != null : null,\n\s+started: person\?\.self && horizonsRead && horizonsRead\.person === person\.id \? horizonsRead\.count > 0 : null,/);
  // the horizons come from the Horizon tab's own read, and are kept with the person they were read for
  assert.match(script, /drawHorizonSubLinks\(list\);\n[^\n]*\n\s+horizonsRead = \{ person: person\?\.id \?\? "", count: list\.length \}; paintStart\(\);/);
  assert.match(script, /import \{ lastSent \} from "\.\.\/my-health\/horizon\/sentDays\.ts";/);
  assert.match(script, /import \{ latestOf \} from "\.\.\/my-health\/horizon\/derive\.ts";/);
});

test("the list over the Overview: for a member of the community only, never beside the link's panel, and its button opens the set-up", () => {
  const home = page.slice(page.indexOf('<section id="home"'));
  assert.match(home, /<section id="startlist" aria-labelledby="starthead" class="mt-5 hidden max-w-3xl rounded-\[16px\] border border-border-strong bg-alt p-5"><\/section>/);
  assert.equal(home.indexOf('id="startlist"') > home.indexOf('<section id="joinpanel"') && home.indexOf('id="startlist"') < home.indexOf('id="pagehead"'), true);
  assert.match(script, /const on = !joinStage && activeTabSignal\.value === "overview" && startListShown\(\{ member: planInfoSignal\.value\?\.through === "founding", self: !!person\?\.self, facts \}\);/);
  assert.match(script, /\$\("startlist"\)\.addEventListener\("click", \(e\) => \{ if \(\(e\.target as HTMLElement\)\.closest\("\[data-start\]"\)\) setUpHorizon\(\); \}\);/);
  // straight after the press the same rows are in the link's panel, with the Monday in the lede
  assert.match(script, /\$\{p\.list \? startRows\(startList\(startFacts\(\), true\), "join"\) : ""\}/);
  // a fact that arrives later redraws whichever of the two is on the page
  assert.match(script, /effect\(\(\) => \{ void derivedSignal\.value; void planInfoSignal\.value; void personSignal\.value; void activeTabSignal\.value; void firstNameSignal\.value; if \(joinStage === "on"\) paintJoin\(\); else paintStart\(\); \}\);/);
});

test("the rows' markup: every word escaped, the site's own type classes, a tick or a ring, and the state said for a screen reader", () => {
  const fn = script.slice(script.indexOf("function startRows("), script.indexOf("function paintStart()"));
  assert.equal((fn.match(/\$\{esc\(/g) ?? []).length, 6);
  assert.equal(/text-\[\d|font-size|style=|#[0-9a-fA-F]{3,8}\b|rgb\(/.test(fn), false);
  for (const cls of ["t-body", "t-small", "sr-only", "bg-good"]) assert.equal(fn.includes(cls), true, cls);
  assert.match(fn, /\$\{r\.done \? startTick : startRing\}/);
  assert.match(fn, /<span class="sr-only">, \$\{esc\(r\.done \? ROW_STATE\.done : ROW_STATE\.left\)\}<\/span>/);
  assert.match(fn, /data-\$\{where\}="horizon"/);
});
