// A body scale reaches its marks (1 January 2027): a mark past the end of a bar was drawn on the end, so two marks
// past it sat on one point, the target over today, and today could not be seen. The bar is now made longer by whole
// steps when a mark falls outside it. Every figure is invented: Asha, a woman of 162 cm. `npm test`.
import { test } from "node:test";
import assert from "node:assert/strict";
import { bodyScales, reach } from "../src/my-health/horizon/bodyScales.ts";

const at = (s, v) => (v - s.min) / (s.max - s.min);

test("a mark on the usual run changes nothing: the scale most people see is the same", () => {
  const [bmi, whtr, whr] = bodyScales({ start: { weight: 72, waist: 88, hip: 104 }, then: { weight: 68, waist: 84, hip: 100 }, thenKind: "target", heightCm: 162, sex: "female" });
  assert.deepEqual([bmi.min, bmi.max], [15, 35]);
  assert.deepEqual([whtr.min, whtr.max], [0.4, 0.7]);
  assert.deepEqual([whr.min, whr.max], [0.75, 1.05]);
  assert.deepEqual(reach(15, 35, 5, [27.4, 25.9]), { min: 15, max: 35 });
  assert.deepEqual(reach(15, 35, 5, [35, null]), { min: 15, max: 35 }, "a mark on the end is on the scale");
});

test("BMI past 35: the bar runs on in steps of 5, and today and the target are two marks apart", () => {
  // 105 kg and 96 kg at 162 cm: 40.0 and 36.6
  const [bmi] = bodyScales({ start: { weight: 105 }, then: { weight: 96 }, thenKind: "target", heightCm: 162, sex: "female" });
  assert.equal(bmi.line, "40.0 → 36.6 · 30 or more, in the obesity range");
  assert.deepEqual([bmi.min, bmi.max], [15, 45]);
  const [today, target] = bmi.marks.map((m) => at(bmi, m.value));
  assert.ok(today <= 1 && target <= 1 && today > target, "both on the bar, today to the right of the target");
  assert.ok(today - target > 0.1, "far enough apart to be seen as two");
  // the last band runs to the new end, so the bar has no bare stretch
  assert.equal(bmi.bands.at(-1).to, bmi.max);
  assert.equal(bmi.bands[0].from, bmi.min);
  // the figures printed under the bar are the same five
  assert.deepEqual(bmi.ticks.map((t) => t.label), ["18.5", "23", "25", "27.5", "30"]);
  // one step is enough for a figure just past the end
  assert.equal(bodyScales({ start: { weight: 95 }, heightCm: 162, sex: "female" })[0].max, 40);
});

test("the other two scales reach too, and a low figure stretches the near end", () => {
  const [, whtr, whr] = bodyScales({ start: { weight: 105, waist: 124, hip: 110 }, heightCm: 162, sex: "female" });
  assert.deepEqual([whtr.min, whtr.max], [0.4, 0.8], "0.77 is past 0.7");
  assert.equal(whtr.bands.at(-1).to, 0.8);
  assert.deepEqual([whr.min, whr.max], [0.75, 1.15], "1.13 is past 1.05");
  const low = bodyScales({ start: { weight: 36, waist: 60, hip: 90 }, heightCm: 162, sex: "female" });
  assert.deepEqual([low[0].min, low[0].max], [10, 35], "13.7 is under 15");
  assert.equal(low[0].bands[0].from, 10);
  assert.deepEqual([low[1].min, low[2].min], [0.3, 0.65]);
  for (const s of [...low, whtr, whr]) for (const m of s.marks) assert.ok(at(s, m.value) >= 0 && at(s, m.value) <= 1, s.key);
});

test("reach: whole steps only, tidy figures, never under nought", () => {
  assert.deepEqual(reach(0.4, 0.7, 0.1, [0.77]), { min: 0.4, max: 0.8 });
  assert.deepEqual(reach(0.75, 1.05, 0.05, [1.051]), { min: 0.75, max: 1.1 });
  assert.deepEqual(reach(15, 35, 5, [61, 12]), { min: 10, max: 65 });
  assert.deepEqual(reach(15, 35, 5, [null, NaN]), { min: 15, max: 35 });
  assert.equal(reach(0.4, 0.7, 0.1, [-3]).min, 0);
});
