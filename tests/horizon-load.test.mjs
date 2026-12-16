// What Horizon draws first (the founder, 29 November 2026: "See the time it takes to load the horizon - i am worried
// about it"). His recording: "No horizon set. There is no horizon here to read." for about two seconds, then his
// set-up. The page had drawn the copy it kept today before it knew the account may set a horizon.
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { mayTellNone, readReady, writeReady } from "../src/my-health/horizon/firstDraw.ts";

const memory = () => { const m = new Map(); return { m, getItem: (k) => (m.has(k) ? m.get(k) : null), setItem: (k, v) => m.set(k, String(v)), removeItem: (k) => m.delete(k) }; };
const view = readFileSync(new URL("../src/my-health/views/Horizon.tsx", import.meta.url), "utf8");
const five = readFileSync(new URL("../src/my-health/horizon/fiveReady.ts", import.meta.url), "utf8");

test("'No horizon set' is said only once the page knows", () => {
  assert.equal(mayTellNone({ waiting: false, tester: "known" }), true);
  assert.equal(mayTellNone({ waiting: false, tester: "failed" }), true, "the question could not be asked: the page says what it can");
  assert.equal(mayTellNone({ waiting: true, tester: "known" }), false, "a kept copy is on the page and the server has not answered");
  assert.equal(mayTellNone({ waiting: false, tester: "asking" }), false, "no answer yet, from the last visit or this one");
  assert.equal(mayTellNone({ waiting: true, tester: "asking" }), false);
});

test("the readiness is kept for the day, and only a yes", () => {
  const s = memory();
  assert.equal(readReady("2026-11-29", s), null, "nothing kept");
  writeReady("2026-11-29", true, s);
  assert.equal(readReady("2026-11-29", s), true);
  assert.equal(readReady("2026-11-30", s), null, "another day's yes is not read");
  writeReady("2026-11-29", false, s);
  assert.equal(readReady("2026-11-29", s), null, "a no, or a failed read, removes it");
  s.setItem("mh-five-ready", JSON.stringify({ v: 1, day: "2026-11-29", ready: "yes" }));
  assert.equal(readReady("2026-11-29", s), null, "a row of another shape is not read");
  s.setItem("mh-five-ready", "not json");
  assert.equal(readReady("2026-11-29", s), null);
  assert.equal(readReady("2026-11-29", null), null, "no storage (a private window)");
  writeReady("2026-11-29", true, null);   // never throws
  const full = { getItem: () => null, setItem: () => { throw new Error("full"); }, removeItem: () => { throw new Error("full"); } };
  writeReady("2026-11-29", true, full);
  writeReady("2026-11-29", false, full);
  // it holds one word about the project, nothing of an account or a person
  const k = memory(); writeReady("2026-11-29", true, k);
  assert.deepEqual([...k.m.keys()], ["mh-five-ready"]);
  assert.deepEqual(JSON.parse(k.m.get("mh-five-ready")), { v: 1, day: "2026-11-29", ready: true });
});

test("the pane reads the test-account answer live, not the value it had when first drawn", () => {
  assert.match(view, /const tester = isTester\.value;/);
  assert.doesNotMatch(view, /useState\(\(\) => isTester\.value\)/);
  assert.doesNotMatch(view, /setTester\(/);
});

test("the pane opens on today's kept yes, and the fresh answer replaces it", () => {
  assert.match(view, /useState<boolean \| null>\(\(\) => \(HORIZON_FIVE_STEPS && readReady\(todayStr\(\)\) \? true : null\)\)/);
  assert.match(view, /void fiveStepsReady\(deps\.supabase\)\.then\(\(five\) => \{ setFiveReady\(five\); writeReady\(today, five\); \}\);/);
});

test("the horizons are not held up by the horizon function's answer", () => {
  const all = view.slice(view.indexOf("const [hs, asked, guide, watch, askedTeam] = await Promise.all(["));
  const line = all.slice(0, all.indexOf("\n"));
  assert.match(line, /listHorizons\(/);
  assert.doesNotMatch(line, /fiveStepsReady/);
});

test("'No horizon set' waits behind the rule, and the quiet placeholder has the five steps' shape", () => {
  const at = view.indexOf('<div class="text-[18px] font-semibold text-text">No horizon set.</div>');
  assert.ok(at > 0);
  const before = view.slice(at - 400, at);
  assert.match(before, /: !mayTellNone\(\{ waiting, tester: testerState\.value \}\)\s*\? calm/);
  // a horizon the last visit knew of: the Snapshot's shape, which is what it opens on; anything else, the five steps'
  assert.match(view, /const calm = HORIZON_FIVE_STEPS && HORIZON_SNAPSHOT && horizonRemembered\.value && !!deps\.isSelf\?\.\(\) && !cardOfRoute\(r\) \? <SnapshotCalm \/> : HORIZON_FIVE_STEPS \? <FiveCalm \/> :/);
  const snap = readFileSync(new URL("../src/my-health/views/Snapshot.tsx", import.meta.url), "utf8"), shape = snap.slice(snap.indexOf("export function SnapshotCalm()"));
  assert.match(shape, /aria-busy="true"/);
  assert.doesNotMatch(shape, />[A-Za-z][^<{]*</, "no words in it");
  const calm = view.slice(view.indexOf("function FiveCalm()"), view.indexOf("function HorizonApp("));
  assert.match(calm, /aria-busy="true"/);
  assert.match(calm, /grid w-full grid-cols-5/);
  assert.doesNotMatch(calm.replace(/\/\*\*[\s\S]*?\*\//g, ""), />[A-Za-z][^<{]*</, "no words in it");
});

test("a yes from the function is asked once a tab", () => {
  assert.match(five, /if \(saidYes\) return true;/);
  assert.match(five, /if \(yes\) saidYes = true;/);
});
