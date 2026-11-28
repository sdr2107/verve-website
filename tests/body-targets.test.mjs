// The three body targets of the page in five steps (the founder, 28 November 2026): what an aim asks, the lowest
// weight Verve will set, and the word for where a figure ended. Every figure here is invented. `npm test`.
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import RULES from "../src/data/plan-rules.ts";
import { GOAL_BY_KEY } from "../src/data/programme.ts";
import {
  AIMS, AIM_GOAL, BODY_KEYS, WORDS, isAim, aimOf, isBodyKey, bodyDef, shown, askOf, directionOf, weeksOf, floorKgAt, kgToLb,
  lowestWeight, checkWeight, weightRefusal, checkTarget, heldTarget, endRead, endWord,
} from "../src/my-health/horizon/bodyTargets.ts";

const B = RULES.bodyTargets;
// Asha: 72.0 kg, 162 cm, a waist of 88 and a hip of 104, on a horizon of twelve weeks.
const ASHA = { startKg: 72.0, heightCm: 162, weeks: 12 };

test("the figures are the data file's, with where they come from", () => {
  assert.equal(B.maxLossKgPerWeek, 0.68);
  assert.equal(B.maxLossLbPerWeek, 1.5);
  assert.equal(B.minBmi, 18.5);
  assert.equal(B.heldWithinPct, 3);
  assert.ok(Math.abs(kgToLb(B.maxLossKgPerWeek) - B.maxLossLbPerWeek) < 0.01, "0.68 kg is 1.5 lb");
  for (const k of ["label", "source", "checked"]) assert.ok(String(B[k]).length > 20, k);
});

test("neither figure is typed into the code that uses it", () => {
  const code = readFileSync(new URL("../src/my-health/horizon/bodyTargets.ts", import.meta.url), "utf8")
    .replace(/\/\*[\s\S]*?\*\//g, "").replace(/\/\/.*$/gm, "");
  for (const figure of ["0.68", "18.5", "1.5"]) assert.equal(code.includes(figure), false, figure + " belongs to plan-rules.ts");
});

test("three aims, in the founder's words, each reading as a goal the site already has", () => {
  assert.deepEqual(AIMS.map((a) => a.key), ["lose", "build", "maintain"]);
  assert.deepEqual(AIMS.map((a) => a.title), ["Lose weight", "Gain muscle and build fitness", "Maintain fitness"]);
  for (const a of AIMS) { assert.ok(isAim(a.key)); assert.ok(GOAL_BY_KEY[AIM_GOAL[a.key]], a.key); }
  assert.equal(isAim("bulk"), false);
  assert.equal(aimOf({ aim: "lose" }), "lose");
  assert.equal(aimOf({ aim: null }), null);
  assert.equal(aimOf({}), null, "a horizon set before the page has none");
  assert.equal(aimOf(null), null);
});

test("three figures, named and rounded as the catalogue has them", () => {
  assert.deepEqual(BODY_KEYS, ["weight", "waist", "hip"]);
  assert.equal(bodyDef("weight").unit, "kg");
  assert.equal(bodyDef("waist").unit, "cm");
  assert.equal(bodyDef("hip").unit, "cm");
  assert.equal(bodyDef("hip").label, "Hip");
  assert.equal(shown("weight", 68.54), 68.5);
  assert.equal(shown("waist", 87.6), 88);
  assert.equal(shown("hip", 103.4), 103);
  assert.ok(isBodyKey("hip"));
  assert.equal(isBodyKey("steps"), false);
});

test("an aim asks one thing of each figure, and no weekly amount", () => {
  assert.equal(askOf("lose", "weight"), "lower");
  assert.equal(askOf("lose", "waist"), "own");
  assert.equal(askOf("lose", "hip"), "own");
  for (const k of BODY_KEYS) { assert.equal(askOf("build", k), "own"); assert.equal(askOf("maintain", k), "hold"); }
  // the aim's rules name the three figures and nothing else: no minutes, sessions, steps or dose
  for (const a of ["lose", "build", "maintain"]) assert.deepEqual(Object.keys(B.asks[a]).sort(), ["hip", "waist", "weight"]);
});

test("a target's direction is read from the figures as they are shown", () => {
  assert.equal(directionOf("weight", 72.0, 68.5), "down");
  assert.equal(directionOf("weight", 60.0, 62.0), "up");
  assert.equal(directionOf("weight", 72.0, 72.04), "hold");
  assert.equal(directionOf("waist", 88.4, 88), "hold", "both print as 88");
  assert.equal(directionOf("waist", 88, 84), "down");
});

test("a horizon's weeks come from its two dates", () => {
  assert.equal(weeksOf("2026-12-01", "2027-02-23"), 12);
  assert.equal(weeksOf("2026-12-01", "2027-03-02"), 13);
  assert.equal(weeksOf("2026-12-01", "2026-12-04"), 3 / 7);
  assert.equal(weeksOf("2026-12-01", "2026-11-01"), 0);
});

test("the lowest weight is the start less 0.68 kg a week, stated up to the next 0.1", () => {
  const l = lowestWeight(ASHA);
  assert.deepEqual(l, { ok: true, lowest: 63.9, by: "pace", paceKg: 63.9, floorKg: 48.6 });   // 72.0 - 8.16 = 63.84
  assert.deepEqual(lowestWeight({ ...ASHA, weeks: 13 }), { ok: true, lowest: 63.2, by: "pace", paceKg: 63.2, floorKg: 48.6 });   // 72.0 - 8.84 = 63.16
});

test("and never under a body-mass index of 18.5", () => {
  assert.equal(floorKgAt(162), 48.6);                                    // 18.5 x 1.62 x 1.62 = 48.55
  const l = lowestWeight({ startKg: 52.0, heightCm: 162, weeks: 12 });   // the pace alone would allow 43.9
  assert.deepEqual(l, { ok: true, lowest: 48.6, by: "floor", paceKg: 43.9, floorKg: 48.6 });
  assert.deepEqual(lowestWeight({ startKg: 48.0, heightCm: 162, weeks: 12 }), { ok: false, why: "at-floor", floorKg: 48.6 });
  assert.deepEqual(lowestWeight({ startKg: 48.6, heightCm: 162, weeks: 12 }), { ok: false, why: "at-floor", floorKg: 48.6 });
});

test("with no height no lower weight is set at all", () => {
  for (const h of [null, undefined, 0, NaN]) assert.deepEqual(lowestWeight({ startKg: 72, weeks: 12, heightCm: h }), { ok: false, why: "height" });
});

test("a horizon too short for 0.1 kg at the pace sets none", () => {
  assert.deepEqual(lowestWeight({ startKg: 72, heightCm: 162, weeks: 0.1 }), { ok: false, why: "too-short" });
  assert.deepEqual(lowestWeight({ startKg: 72, heightCm: 162, weeks: 0 }), { ok: false, why: "too-short" });
});

test("the limit is never stated a hair past itself, for any start and any length", () => {
  for (let start = 45; start <= 140; start += 3.7) for (const weeks of [1, 4, 8, 12, 13, 26, 52]) for (const h of [150, 162, 175, 190]) {
    const l = lowestWeight({ startKg: start, weeks, heightCm: h });
    if (!l.ok) continue;
    assert.ok((start - l.lowest) / weeks <= B.maxLossKgPerWeek + 1e-9, `pace at ${start} kg over ${weeks} weeks`);
    assert.ok(l.lowest / (h / 100) ** 2 >= B.minBmi - 1e-9, `body-mass index at ${l.lowest} kg and ${h} cm`);
    assert.ok(l.lowest < Math.round(start * 10) / 10);
  }
});

test("a weight target is held to both lines, and says its pace when it is inside them", () => {
  assert.deepEqual(checkWeight({ ...ASHA, targetKg: 68.5 }), { ok: true, loss: 3.5, kgPerWeek: 0.29, lbPerWeek: 0.6, sharePct: 4.9 });
  assert.deepEqual(checkWeight({ ...ASHA, targetKg: 63.9 }).ok, true, "the limit itself is allowed");
  assert.deepEqual(checkWeight({ ...ASHA, targetKg: 63.8 }), { ok: false, why: "pace", lowest: 63.9 });
  assert.deepEqual(checkWeight({ startKg: 52, heightCm: 162, weeks: 12, targetKg: 47 }), { ok: false, why: "floor", lowest: 48.6 });
  assert.deepEqual(checkWeight({ ...ASHA, heightCm: null, targetKg: 70 }), { ok: false, why: "height" });
  // not a loss: nothing to hold it to, with or without a height
  assert.deepEqual(checkWeight({ ...ASHA, targetKg: 72.0 }), { ok: true, loss: 0 });
  assert.deepEqual(checkWeight({ ...ASHA, heightCm: null, targetKg: 74.0 }), { ok: true, loss: 0 });
});

test("a refused weight is told in one plain line", () => {
  const say = (c, weeks = 12) => weightRefusal(c, weeks);
  assert.equal(say(checkWeight({ ...ASHA, targetKg: 60 })), "The lowest Verve will set is 63.9 kg: 0.68 kg (1.5 lb) a week over 12 weeks.");
  assert.equal(say(checkWeight({ startKg: 52, heightCm: 162, weeks: 12, targetKg: 47 })), "The lowest Verve will set is 48.6 kg. Under it your body-mass index would be below 18.5.");
  assert.equal(say(checkWeight({ ...ASHA, heightCm: null, targetKg: 70 })), "Add your height first. Verve checks a lower weight against it.");
  assert.equal(say(checkWeight({ startKg: 48, heightCm: 162, weeks: 12, targetKg: 47 })), "Verve sets no lower weight for you. Your body-mass index is at or under 18.5.");
  assert.equal(say(checkWeight({ ...ASHA, weeks: 0.1, targetKg: 70 }), 0.1), "This horizon is too short to set a lower weight on.");
  assert.equal(say(checkWeight({ ...ASHA, targetKg: 68.5 })), null);
  assert.match(weightRefusal(checkWeight({ ...ASHA, weeks: 1, targetKg: 60 }), 1), /over 1 week\.$/);
});

test("lose weight needs a lower weight; waist and hip are the person's own", () => {
  const t = (key, start, target) => checkTarget({ aim: "lose", key, start, target, weeks: 12, heightCm: 162 });
  assert.deepEqual(t("weight", 72, 68.5), { ok: true });
  assert.deepEqual(t("weight", 72, 72), { ok: false, why: "not-lower" });
  assert.deepEqual(t("weight", 72, 75), { ok: false, why: "not-lower" });
  assert.deepEqual(t("weight", 72, 60), { ok: false, why: "weight", check: { ok: false, why: "pace", lowest: 63.9 } });
  assert.deepEqual(t("waist", 88, 84), { ok: true });
  assert.deepEqual(t("waist", 88, 88), { ok: true });
  assert.deepEqual(t("hip", 104, 106), { ok: true }, "no guideline sets a hip either way");
});

test("maintain holds all three where they started", () => {
  const t = (key, start, target) => checkTarget({ aim: "maintain", key, start, target, weeks: 12, heightCm: 162 });
  for (const [k, s] of [["weight", 72], ["waist", 88], ["hip", 104]]) {
    assert.deepEqual(t(k, s, s), { ok: true });
    assert.deepEqual(t(k, s, s - 2), { ok: false, why: "held" });
    assert.equal(heldTarget("maintain", k, s), s);
    assert.equal(heldTarget("lose", k, s), null);
  }
  assert.equal(heldTarget("maintain", "weight", 72.04), 72);
});

test("build fitness leaves all three to the person, and a lower weight is still held to the two lines", () => {
  const t = (key, start, target, heightCm = 162) => checkTarget({ aim: "build", key, start, target, weeks: 12, heightCm });
  assert.deepEqual(t("weight", 60, 62), { ok: true });
  assert.deepEqual(t("weight", 60, 60), { ok: true });
  assert.deepEqual(t("weight", 72, 70), { ok: true });
  assert.deepEqual(t("weight", 72, 60), { ok: false, why: "weight", check: { ok: false, why: "pace", lowest: 63.9 } });
  assert.deepEqual(t("weight", 72, 70, null), { ok: false, why: "weight", check: { ok: false, why: "height" } });
  assert.deepEqual(t("weight", 60, 62, null), { ok: true }, "a gain needs no height");
});

test("a target needs a start figure and a real number", () => {
  const t = (start, target) => checkTarget({ aim: "lose", key: "waist", start, target, weeks: 12 });
  assert.deepEqual(t(null, 84), { ok: false, why: "start" });
  assert.deepEqual(t(0, 84), { ok: false, why: "start" });
  for (const bad of [null, undefined, 0, -3, NaN]) assert.deepEqual(t(88, bad), { ok: false, why: "number" });
});

test("the word at the end: closer, reached, past the target", () => {
  const w = (end) => endRead({ key: "weight", start: 72.0, target: 68.5, end });
  assert.deepEqual(w(69.6), { word: "Closer", direction: "down", moved: -2.4, left: 1.1 });
  assert.deepEqual(w(68.5), { word: "Reached", direction: "down", moved: -3.5, left: 0 });
  assert.equal(w(68.54).word, "Reached", "it prints as 68.5");
  assert.deepEqual(w(67.9), { word: "Past your target", direction: "down", moved: -4.1, left: -0.6 });
  // a figure to go up
  const up = (end) => endWord({ key: "weight", start: 60, target: 62, end });
  assert.equal(up(61), "Closer");
  assert.equal(up(62), "Reached");
  assert.equal(up(62.5), "Past your target");
  // whole centimetres
  assert.equal(endWord({ key: "waist", start: 88, target: 84, end: 84.4 }), "Reached");
  assert.equal(endWord({ key: "hip", start: 104, target: 102, end: 100 }), "Past your target");
  assert.equal(endWord({ key: "waist", start: 88, target: 84, end: 86 }), "Closer");
});

test("a figure that ended where it began, or further from its target, gets no word", () => {
  assert.deepEqual(endRead({ key: "weight", start: 72.0, target: 68.5, end: 72.0 }), { word: null, direction: "down", moved: 0, left: 3.5 });
  assert.deepEqual(endRead({ key: "weight", start: 72.0, target: 68.5, end: 73.1 }), { word: null, direction: "down", moved: 1.1, left: 4.6 });
  assert.equal(endWord({ key: "weight", start: 60, target: 62, end: 59 }), null);
  assert.equal(endWord({ key: "waist", start: 88, target: 84, end: 90 }), null);
});

test("a figure that was to stay is held within 3% of its start, and gets no word outside it", () => {
  const w = (end) => endRead({ key: "weight", start: 72, target: 72, end });
  assert.deepEqual(w(73.9), { word: "Held", direction: "hold", moved: 1.9, left: null });   // 2.6%
  assert.equal(w(69.9).word, "Held");                                                          // 2.9% down
  assert.equal(w(74.2).word, null);                                                            // 3.1%
  assert.equal(w(69.8).word, null);
  assert.equal(endWord({ key: "waist", start: 88, target: 88, end: 90 }), "Held");            // 2.3%
  assert.equal(endWord({ key: "waist", start: 88, target: 88, end: 91 }), null);              // 3.4%
  assert.equal(endWord({ key: "hip", start: 104, target: 104, end: 101 }), "Held");
});

test("nothing is said without all three figures", () => {
  assert.equal(endRead({ key: "weight", start: 72, target: 68.5, end: null }), null);
  assert.equal(endRead({ key: "weight", start: null, target: 68.5, end: 70 }), null);
  assert.equal(endRead({ key: "weight", start: 72, target: undefined, end: 70 }), null);
  assert.equal(endRead({ key: "weight", start: 72, target: 68.5, end: 0 }), null);
});

test("the words are four, and none of them is the word that sits beside MET-minutes", () => {
  assert.deepEqual(Object.values(WORDS), ["Closer", "Reached", "Past your target", "Held"]);
  for (const s of [...Object.values(WORDS), ...AIMS.map((a) => a.title)]) assert.equal(/\bmet\b/i.test(s), false, s);
});
