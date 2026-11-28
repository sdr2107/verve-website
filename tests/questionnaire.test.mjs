// The four questions a horizon starts with on the page in five steps (the founder, 28 November 2026). Health
// answers, the person's alone. Every answer here is invented. `npm test`.
import { test } from "node:test";
import assert from "node:assert/strict";
import { QUESTIONS, LIMITS, TEXT_MAX, OBSTACLE_MAX, OBSTACLES, isLimit, cleanAnswers, answersRow, answersOf, limitEffect } from "../src/my-health/horizon/questionnaire.ts";

test("the first three questions are the founder's own words", () => {
  assert.equal(QUESTIONS.health_now, "What is your current health status?");
  assert.equal(QUESTIONS.health_wanted, "What is your desired health status?");
  assert.equal(QUESTIONS.obstacles, "What are the top three obstacles that are preventing you from achieving your desired health?");
  assert.equal(QUESTIONS.limits, "Does anything stop you from running, or from moderate or hard exercise?");
});

test("the fourth question is a choice of three, with no free text", () => {
  assert.deepEqual(LIMITS.map((l) => l.key), ["none", "pain", "limit"]);
  assert.deepEqual(LIMITS.map((l) => l.label), ["No", "Pain or an injury when I run or jump", "A health condition, or my doctor, limits how hard I exercise"]);
  for (const l of LIMITS) assert.ok(isLimit(l.key));
  assert.equal(isLimit("other"), false);
  assert.equal(isLimit(null), false);
});

test("what is typed is trimmed, kept to the table's limits, and empty answers are dropped", () => {
  const a = cleanAnswers({
    health_now: "  Tired by   mid-afternoon,\n no regular exercise  ", health_wanted: "",
    obstacles: ["Long days", "   ", "No routine", "Knee pain", "A fifth thing"], limits: "pain",
  });
  assert.deepEqual(a, { health_now: "Tired by mid-afternoon, no regular exercise", health_wanted: null, obstacles: ["Long days", "No routine", "Knee pain"], limits: "pain" });
  const long = cleanAnswers({ health_now: "x".repeat(TEXT_MAX + 50), obstacles: ["y".repeat(OBSTACLE_MAX + 9)], limits: "none" });
  assert.equal(long.health_now.length, TEXT_MAX);
  assert.equal(long.obstacles[0].length, OBSTACLE_MAX);
  assert.equal(OBSTACLES, 3);
});

test("no row is written without the fourth answer: it is the one the plan needs", () => {
  assert.equal(cleanAnswers({ health_now: "Fine", obstacles: [] }), null);
  assert.equal(cleanAnswers({ health_now: "Fine", limits: "maybe" }), null);
  assert.equal(cleanAnswers(null), null);
  assert.equal(cleanAnswers("pain"), null);
  assert.deepEqual(cleanAnswers({ limits: "none" }), { health_now: null, health_wanted: null, obstacles: [], limits: "none" }, "the three typed answers may be left empty");
  assert.deepEqual(cleanAnswers({ limits: "none", health_now: 42, obstacles: "Long days" }), { health_now: null, health_wanted: null, obstacles: [], limits: "none" }, "anything that is not text is not kept");
});

test("the row the table keeps, and the same row read back", () => {
  const a = cleanAnswers({ health_now: "Tired by mid-afternoon", health_wanted: "Four floors without stopping", obstacles: ["Long days", "No routine"], limits: "limit" });
  const row = answersRow("h1", "u1", a);
  assert.deepEqual(row, { horizon_id: "h1", user_id: "u1", health_now: "Tired by mid-afternoon", health_wanted: "Four floors without stopping", obstacle_1: "Long days", obstacle_2: "No routine", obstacle_3: null, limits: "limit" });
  assert.deepEqual(Object.keys(row).sort(), ["health_now", "health_wanted", "horizon_id", "limits", "obstacle_1", "obstacle_2", "obstacle_3", "user_id"], "the table's columns and no other");
  assert.deepEqual(answersOf({ ...row, answered_at: "2026-12-01T06:00:00Z" }), { ...a, answered_at: "2026-12-01T06:00:00Z" });
  assert.equal(answersOf({ ...row, limits: null }), null);
  assert.equal(answersOf(undefined), null);
});

test("all the plan may take from the answers is two switches from the fourth", () => {
  assert.deepEqual(limitEffect("none"), { gentleOnJoints: false, zoneTwoOnly: false });
  assert.deepEqual(limitEffect("pain"), { gentleOnJoints: true, zoneTwoOnly: false });
  assert.deepEqual(limitEffect("limit"), { gentleOnJoints: false, zoneTwoOnly: true });
  assert.deepEqual(limitEffect(null), { gentleOnJoints: false, zoneTwoOnly: false }, "a horizon that was never asked");
  assert.equal(limitEffect.length, 1, "it is handed the choice and nothing a person typed");
});
