// "Ways to do your zone 2" (the founder, 28 November 2026): which activities the Horizon page may name for a person,
// by two rules and no more. Every figure is the data file's; every person here is invented. `npm test`.
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import RULES from "../src/data/plan-rules.ts";
import WAYS from "../src/data/zone2-ways.ts";
import { metPerMinute } from "../src/my-health/horizon/guidePlan.ts";
import { zone2Band, waysFor, waysWords, WAYS_DOCTOR, WAYS_UNREAD, WAYS_NONE, WAYS_GENTLE, WAYS_DAY } from "../src/my-health/horizon/ways.ts";

const FITNESS = [2, 3, 4, 5, 6, 7, 8.4, 9.4, 10, 11, 12, 13, 14, 16, 18, 20];
const byLabel = new Map(WAYS.rows.map((r) => [r.label, r]));

test("the table: each row is a Compendium row with its code, its MET value and its wording, read on a named day", () => {
  assert.ok(WAYS.rows.length >= 20);
  for (const r of WAYS.rows) {
    assert.match(r.code, /^\d{5}$/, r.label);
    assert.ok(r.met >= 2 && r.met <= 10, r.label);
    assert.ok(r.compendium.length > 8 && r.label.length > 3, r.code);
    assert.equal(typeof r.runsOrJumps, "boolean", r.label);
  }
  assert.equal(new Set(WAYS.rows.map((r) => r.code)).size, WAYS.rows.length, "no code twice");
  assert.equal(new Set(WAYS.rows.map((r) => r.label)).size, WAYS.rows.length, "no name twice");
  for (const k of ["table", "band", "guidelineBand", "runsOrJumps"]) {
    assert.ok(WAYS[k].source.length > 60, k + " says where it comes from");
    assert.match(WAYS[k].checked, /^\d{4}-\d{2}-\d{2}$/, k + " says the day it was checked");
  }
  assert.match(WAYS.table.source, /PMID 38242596/);
  assert.match(WAYS.guidelineBand.source, /PMID 30418471/);
  // where there is no published source, the file says the rule is Verve's own
  assert.match(WAYS.runsOrJumps.source, /^Verve's own rule/);
  assert.match(WAYS.band.source, /Verve's own rule/);
});

test("the marks for pain: every row a person runs in is marked, and nothing else is", () => {
  for (const r of WAYS.rows) assert.equal(r.runsOrJumps, r.family === "run", r.label);
  for (const r of WAYS.rows.filter((x) => x.runsOrJumps)) assert.match(r.compendium, /jog|run/i, r.label);
  for (const r of WAYS.rows.filter((x) => !x.runsOrJumps)) assert.doesNotMatch(r.compendium, /\bjog|\brunn|jump|skipp/i, r.label);
});

test("rule 1 adds no number: the band is the plan's own zone 2, written in METs", () => {
  for (const m of FITNESS) {
    const b = zone2Band(m), reserve = m - 1;
    assert.equal(b.from, "fitness");
    assert.equal(b.low, Math.round((1 + (RULES.zone2.hrrLowPct / 100) * reserve) * 10) / 10, `low at ${m}`);
    assert.equal(b.high, Math.round((1 + (RULES.zone2.hrrHighPct / 100) * reserve) * 10) / 10, `high at ${m}`);
    assert.equal(b.centre, metPerMinute(m).zone2, "the centre is the plan's own zone 2 level");
  }
  // Asha's test gave 8.4 METs: 40% to 60% of the 7.4 above rest
  assert.deepEqual([zone2Band(8.4).low, zone2Band(8.4).high], [4, 5.4]);
});

test("with no fitness test the band is the guideline's range for moderate effort", () => {
  for (const none of [null, undefined, 0, 1]) {
    const b = zone2Band(none);
    assert.deepEqual([b.low, b.high, b.from], [WAYS.guidelineBand.lowMet, WAYS.guidelineBand.highMet, "guideline"]);
    assert.equal(b.centre, metPerMinute(null).zone2);
  }
  assert.deepEqual([WAYS.guidelineBand.lowMet, WAYS.guidelineBand.highMet], [3, 5.9]);
});

test("none of the figures is typed into the code that uses them", () => {
  const code = readFileSync(new URL("../src/my-health/horizon/ways.ts", import.meta.url), "utf8").replace(/\/\*[\s\S]*?\*\//g, "").replace(/\/\/.*$/gm, "");
  for (const figure of ["0.4", "0.6", "5.9", "3.0", " 40", " 60"]) assert.equal(code.includes(figure), false, figure + " belongs to a data file");
});

test("an activity is named only when its MET value is inside the person's band, and never above it", () => {
  for (const m of [null, ...FITNESS]) for (const limit of ["none", "pain", "limit"]) {
    const w = waysFor({ mets: m, limit, outcome: "full" });
    assert.equal(w.state, "list");
    for (const x of w.ways) {
      assert.ok(x.met >= w.band.low && x.met <= w.band.high, `${x.label} (${x.met}) at ${m}: ${w.band.low} to ${w.band.high}`);
      assert.equal(byLabel.get(x.label).met, x.met);
    }
    assert.ok(w.ways.length <= WAYS.most);
    assert.equal(new Set(w.ways.map((x) => x.family)).size, w.ways.length, "one from each family");
  }
});

test("the nearest the plan's own zone 2 level comes first", () => {
  const w = waysFor({ mets: 8.4, limit: "none", outcome: "full" });
  assert.deepEqual(w.ways.map((x) => x.label), ["Brisk walking", "Walking in water", "Elliptical trainer", "Easy cycling"]);
  const gaps = w.ways.map((x) => Math.abs(x.met - w.band.centre));
  assert.deepEqual(gaps, [...gaps].sort((a, b) => a - b));
  // a fitter person is named harder things, a less fit one easier: never one list for everyone
  assert.deepEqual(waysFor({ mets: 5, limit: "none", outcome: "full" }).ways.map((x) => x.label), ["Easy walking", "Slow dancing"]);
  assert.ok(waysFor({ mets: 12, limit: "none", outcome: "full" }).ways.some((x) => x.label === "Slow jogging"));
});

test("rule 2: someone who answered pain is never named an activity they would run or jump in", () => {
  for (const m of [null, ...FITNESS]) {
    const gentle = waysFor({ mets: m, limit: "pain", outcome: "full" });
    assert.equal(gentle.gentle, true);
    for (const x of gentle.ways) assert.equal(byLabel.get(x.label).runsOrJumps, false, `${x.label} at ${m}`);
  }
  // and the same person without that answer is: so the rule is what removed them
  assert.ok(waysFor({ mets: 12, limit: "none", outcome: "full" }).ways.some((x) => byLabel.get(x.label).runsOrJumps));
  assert.deepEqual(waysFor({ mets: 12, limit: "pain", outcome: "full" }).ways.map((x) => x.label), ["Steady cycling", "Hiking", "Easy lap swimming", "Harder rowing machine"]);
});

test("a doctor first: nothing is named, whatever the fitness and whatever the fourth answer", () => {
  for (const m of [null, ...FITNESS]) for (const limit of ["none", "pain", "limit", null]) {
    const w = waysFor({ mets: m, limit, outcome: "none" });
    assert.deepEqual(w, { state: "doctor" });
    assert.deepEqual(waysWords(w), { lead: WAYS_DOCTOR, names: [], notes: [] });
  }
});

test("answers that could not be read: nothing is named", () => {
  const w = waysFor({ mets: 8.4, limit: null, outcome: null, read: false });
  assert.deepEqual(w, { state: "unread" });
  assert.deepEqual(waysWords(w), { lead: WAYS_UNREAD, names: [], notes: [] });
});

test("kept to zone 1 and zone 2: the same zone 2 names, and the page is told to say harder effort waits", () => {
  const free = waysFor({ mets: 8.4, limit: "none", outcome: "full" });
  for (const [limit, outcome] of [["limit", "full"], ["none", "easy"], ["none", "easy4"]]) {
    const w = waysFor({ mets: 8.4, limit, outcome });
    assert.equal(w.easyOnly, true, `${limit} ${outcome}`);
    assert.deepEqual(w.ways, free.ways);
  }
  assert.equal(free.easyOnly, false);
});

test("a horizon set before the questions were asked has no answers: nothing rules a name out", () => {
  const w = waysFor({ mets: 8.4, limit: null, outcome: null });
  assert.equal(w.state, "list");
  assert.equal(w.gentle, false);
  assert.equal(w.ways.length, 4);
});

test("the words: where the band came from, what was left out, and what decides on the day", () => {
  const tested = waysWords(waysFor({ mets: 8.4, limit: "pain", outcome: "full" }));
  assert.equal(tested.lead, "From your fitness test (8.4 METs), your zone 2 is about 4.0 to 5.4 METs.");
  assert.deepEqual(tested.notes, [WAYS_DAY, WAYS_GENTLE]);
  const none = waysWords(waysFor({ mets: null, limit: "none", outcome: "full" }));
  assert.equal(none.lead, "With no fitness test on file, this is what most adults find moderate (3.0 to 5.9 METs).");
  assert.deepEqual(none.notes, [WAYS_DAY]);
  // a band nothing in the table sits in says so, and names nothing
  const low = waysWords(waysFor({ mets: 3, limit: "none", outcome: "full" }));
  assert.deepEqual([low.names, low.notes], [[], [WAYS_NONE]]);
  for (const words of [WAYS_DOCTOR, WAYS_UNREAD, WAYS_NONE, WAYS_DAY, WAYS_GENTLE]) assert.doesNotMatch(words, /\bmet\b|—/, words);
});
