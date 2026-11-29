// The set-up in five steps keeps no list of what is still to fill in, and no line of instructions: Next (and Start on
// Target) is quiet and cannot be pressed until the step is complete, then it is the step's main button. The founder,
// 29 November 2026: "Yes take out the 'Still to fill in here' Next highlights and becomes clickable once the current
// page step is completed." The lists are hidden behind a switch, not deleted.
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { SETUP_TODO_LIST } from "../src/my-health/horizon/pages.ts";
import { stepComplete, missingOf, emptyDraft } from "../src/my-health/horizon/fiveSteps.ts";

const view = readFileSync(new URL("../src/my-health/views/FiveSteps.tsx", import.meta.url), "utf8");

test("the lists of what is still to fill in are switched off", () => {
  assert.equal(SETUP_TODO_LIST, false);
});

test("every list and the instruction line are drawn only through the switch", () => {
  assert.match(view, /\{SETUP_TODO_LIST && stepMissing\("questions"\)\.length \? <Needed /);
  assert.match(view, /\{SETUP_TODO_LIST && stepMissing\("start"\)\.length \? <Needed /);
  assert.match(view, /\{ready \|\| !SETUP_TODO_LIST \? null : <span [^>]*data-five="next-waits">/);
  assert.match(view, /\{SETUP_TODO_LIST && missing\.length \? \(\s*<div class="flex flex-col gap-1\.5" data-five="missing">/);
  // nowhere else draws a Needed list
  assert.equal((view.match(/<Needed /g) ?? []).length, 2);
  // the list's own words are kept for the switch, not deleted
  assert.match(view, /Still to fill in here/);
  assert.match(view, /Before you can start/);
});

test("with the lists off, Target says what Start does, whatever is still missing", () => {
  assert.match(view, /\) : \(\s*<p class=\{small\} data-five="start-warning">Once you press Start, your answers, your aim and your targets cannot be changed\.<\/p>/);
});

test("Next and Start: quiet and not pressable until complete, then the main button", () => {
  assert.match(view, /disabled=\{!ready\} aria-disabled=\{!ready\} onClick=\{\(\) => \{ if \(ready\) goNext\(from, to\); \}\} class=\{ready \? primary : quietNext\} data-five="next"/);
  assert.match(view, /disabled=\{busy \|\| waiting \|\| missing\.length > 0\} aria-disabled=\{busy \|\| waiting \|\| missing\.length > 0\}\s*class=\{missing\.length \? quietNext : primary\} data-five="start-button"/);
  assert.match(view, /const quietNext = "[^"]*cursor-not-allowed"/);
  assert.match(view, /const primary = "[^"]*bg-accent[^"]*"/);
});

test("the rule Next follows: a step with nothing missing is complete, one with something missing is not", () => {
  const blank = missingOf(emptyDraft(), { known: { weight: null, waist: null, hip: null }, heightCm: 162, today: "2026-11-29" });
  assert.equal(stepComplete(blank, "questions"), false);
  assert.equal(stepComplete([], "questions"), true);
  assert.equal(stepComplete([], "start"), true);
});
