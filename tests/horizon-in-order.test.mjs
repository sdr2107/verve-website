// The Horizon page after the founder saw it live (29 November 2026): the set-up goes in order with a Next that becomes
// the main button once a step is complete; a member cannot delete a horizon or set another beside it (the team's view
// keeps both); the sharing line, the eating sentence and every way to Messages or a coach are hidden on the Horizon
// page; and the Verve team reads members' questionnaires through one function. Every figure and address is invented.
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { STEPS, stepStates, mayOpen, shownStep, stepComplete, emptyDraft, missingOf } from "../src/my-health/horizon/fiveSteps.ts";
import { MEMBER_MAY_END_OR_ADD, deleteShown, endOrAddShown, setupOpens } from "../src/my-health/horizon/member.ts";
import { HORIZON_SHARE_LINE, HORIZON_EATING_LINE, HORIZON_MESSAGING } from "../src/my-health/horizon/pages.ts";
import { TEAM_ANSWERS_FN, teamAnswerOf, loadTeamAnswers } from "../src/my-health/horizon/teamAnswers.ts";

const read = (p) => readFileSync(new URL(p, import.meta.url), "utf8");
const setup = (s) => stepStates({ horizon: null, today: "2026-11-29", setup: s });

test("the set-up goes in order: a step ahead of the one being worked on cannot be opened, going back can", () => {
  // Verve already has Asha's figures, so the assessment is full before she has answered a question
  const st = setup({ questions: false, start: true, target: false });
  assert.equal(st.questions, "current");
  assert.equal(st.start, "ahead", "a full step behind an unfinished one is not reached");
  assert.deepEqual(STEPS.map((s) => mayOpen(st, s.key, true)), [true, false, false, false, false]);
  assert.equal(shownStep(st, "start", true), "questions", "pressed ahead: the step being worked on is shown");
  assert.equal(shownStep(st, "final", true), "questions");
  // the questions done: the assessment opens, and the questions can still be opened to correct
  const st2 = setup({ questions: true, start: true, target: false });
  assert.deepEqual(STEPS.map((s) => mayOpen(st2, s.key, true)), [true, true, true, false, false]);
  assert.equal(st2.target, "current");
  assert.equal(shownStep(st2, "questions", true), "questions", "going back stays open until Start");
  // the weeks and Final are never opened during the set-up
  const all = setup({ questions: true, start: true, target: true });
  assert.equal(mayOpen(all, "weeks", true), false);
  assert.equal(mayOpen(all, "final", true), false);
  // after Start every step can be opened to read
  const h = { starts_on: "2026-11-29", ends_on: "2027-02-28" };
  const after = stepStates({ horizon: h, aim: "lose", today: "2026-12-10" });
  assert.deepEqual(STEPS.map((s) => mayOpen(after, s.key, false)), [true, true, true, true, true]);
});

test("Next is the main button only once its step is complete, and Start the same on Target", () => {
  const ctx = { known: { weight: null, waist: null, hip: null }, heightCm: 162, today: "2026-11-29" };
  const d = emptyDraft();
  assert.equal(stepComplete(missingOf(d, ctx), "questions"), false);
  const answered = { ...d, health_now: "Tired by mid-afternoon", health_wanted: "Four floors without stopping", obstacles: ["Long days", "", ""], limits: "none", screen: { active: true, disease: false, symptoms: false } };
  assert.equal(stepComplete(missingOf(answered, ctx), "questions"), true);
  assert.equal(stepComplete(missingOf(answered, ctx), "start"), false, "no figures yet");
  assert.equal(stepComplete(missingOf(answered, ctx), "target"), false);
  const view = read("../src/my-health/views/FiveSteps.tsx");
  // Next: quiet and not pressable until the step is complete, then the step's main button
  assert.match(view, /const ready = stepComplete\(missing, from\);/);
  // (since 29 November 2026 Next also marks its step as gone on from: fiveSteps.ts stepStates `passed`, goNext)
  assert.match(view, /disabled=\{!ready\} aria-disabled=\{!ready\} onClick=\{\(\) => \{ if \(ready\) goNext\(from, to\); \}\} class=\{ready \? primary : quietNext\} data-five="next"/);
  assert.match(view, /setPassed\(\(p\) => \(\{ \.\.\.p, \[from\]: true \}\)\);\n\s+setOpen\(to\);/);
  // since 29 November 2026 no line of instructions beside it: the founder, "Next highlights and becomes clickable once
  // the current page step is completed". The line, and the lists, wait behind ../horizon/pages.ts SETUP_TODO_LIST
  assert.match(view, /\{ready \|\| !SETUP_TODO_LIST \? null : <span class="text-\[13px\] text-text-2" data-five="next-waits">Complete this step to go on\.<\/span>\}/);
  assert.match(view, /\{next\("questions", "start", "Next: Initial assessment"\)\}/);
  assert.match(view, /\{next\("start", "target", "Next: Set target"\)\}/);
  // the row: a step that may not be opened is not pressable; the set-up's row is in order
  assert.match(view, /const st = states\[s\.key\], on = open === s\.key, may = mayOpen\(states, s\.key, settingUp\);/);
  assert.match(view, /disabled=\{!may\} aria-disabled=\{!may\} onClick=\{\(\) => \{ if \(may\) onOpen\(s\.key\); \}\}/);
  assert.match(view, /<StepsRow states=\{states\} open=\{open\} onOpen=\{setOpen\} settingUp \/>/);
  assert.match(view, /const open = shownStep\(states, asked, true\);/);
});

test("a member cannot delete a horizon or set another beside it; the team's view keeps both", () => {
  assert.equal(MEMBER_MAY_END_OR_ADD, false);
  assert.equal(endOrAddShown(false), false);
  assert.equal(endOrAddShown(true), true);
  assert.equal(setupOpens({ team: false, openCount: 0 }), true, "a member with no horizon open reaches the set-up");
  assert.equal(setupOpens({ team: false, openCount: 1 }), false);
  assert.equal(setupOpens({ team: true, openCount: 1 }), true);
  const view = read("../src/my-health/views/Horizon.tsx");
  assert.match(view, /navMany=\{navMany\} onSetAnother=\{canSet && endOrAddShown\(isTeam\.value\) \?/);
  // Delete: the team's view, and the owner of a Start that did not finish (29 November 2026, member.ts deleteShown)
  assert.match(view, /onDelete=\{deleteShown\(\{ team: isTeam\.value, unfinished: owner && unfinishedStart\(h\) \}\) \? \(\) => void remove\(\) : undefined\}/);
  assert.match(view, /\{endOrAddShown\(isTeam\.value\) \? <Button disabled=\{busy === "delete"\} onClick=\{\(\) => void remove\(\)\}>Delete this horizon<\/Button> : null\}/);
  assert.match(view, /\{owner && endOrAddShown\(isTeam\.value\) && \(\n\s+<div class="flex flex-wrap items-center gap-3">\n\s+<Button onClick=\{\(\) => void remove\(\)\}>Delete this horizon<\/Button>/);
  // every Delete on the page is behind the rule
  const deletes = [...view.matchAll(/remove\(\)\}>Delete this horizon|onDelete=\{/g)].length;
  const gated = [...view.matchAll(/endOrAddShown\(isTeam\.value\)/g)].length;
  assert.ok(gated >= deletes, `${gated} rules for ${deletes} deletes`);
});

test("hidden on the Horizon page, not deleted: the sharing line, the eating sentence, Messages and the coach", () => {
  assert.equal(HORIZON_SHARE_LINE, false);
  assert.equal(HORIZON_EATING_LINE, false);
  assert.equal(HORIZON_MESSAGING, false);
  const people = read("../src/my-health/views/People.tsx");
  assert.match(people, /if \(!HORIZON_SHARE_LINE && activeTab\.value === "horizon"\) return null;/);
  assert.ok(people.includes("ownerLine(d.sharing ?? [], d.sharing_pros ?? [])"), "the line itself is kept for the other tabs");
  const five = read("../src/my-health/views/FiveSteps.tsx");
  assert.match(five, /function EatingLine\(\) \{\n\s+if \(!HORIZON_EATING_LINE\) return null;/);
  const view = read("../src/my-health/views/Horizon.tsx");
  assert.match(view, /\{HORIZON_MESSAGING \? <button type="button" onClick=\{\(\) => deps\.goTab\("messages"\)\}/);
  assert.match(view, /\{HORIZON_MESSAGING && on\("week"\) && programme/);
  assert.match(view, /\.\.\.\(HORIZON_MESSAGING \? \[\["send_to_coach", "Send each check-in to my coach"\] as const\] : \[\]\)/);
  assert.match(view, /\.\.\.\(HORIZON_MESSAGING \? \[\["Send each check-in to my coach", toCoach, setToCoach\] as const\] : \[\]\)/);
  assert.match(view, /\{HORIZON_MESSAGING \? <Opt on=\{planChoice === "coach"\}/);
  // nothing on the five steps leads to Messages or a coach
  assert.doesNotMatch(five, /goTab\("messages"\)|send_to_coach: true/);
});

test("who reads the answers is said before the person types, and after", () => {
  const five = read("../src/my-health/views/FiveSteps.tsx");
  assert.doesNotMatch(five, /Only you can read/);
  assert.match(five, /<p class=\{small\} data-five="who-reads">\{WHO_READS\}<\/p>/);
  assert.match(five, /data-five="answers"/);
  assert.match(five, /"As you answered when you started\. "\}\{WHO_READS_AFTER\}<\/p>/);
});

test("the team's list: one function, read in Admin view only, and it says so when it cannot be read", async () => {
  assert.equal(TEAM_ANSWERS_FN, "horizon_answers_for_team");
  const row = { horizon_id: "h1", email: "asha@example.com", started_on: "2026-11-29", aim: "lose", health_now: "Tired by mid-afternoon",
    health_wanted: "Four floors without stopping", obstacle_1: "Long days", obstacle_2: null, obstacle_3: "Knee pain", limits: "pain", answered_at: "2026-11-29T08:00:00Z" };
  const a = teamAnswerOf(row);
  assert.equal(a.who, "asha@example.com");
  assert.equal(a.aim, "Lose weight");
  assert.deepEqual(a.answers.map((x) => x.answer), ["Tired by mid-afternoon", "Four floors without stopping", "Long days · Knee pain", "Pain or an injury when I run or jump"]);
  assert.equal(teamAnswerOf({ ...row, horizon_id: null }), null);
  // the function's answer, newest first; an error, a missing function or a thrown call is null, and null draws nothing
  const ok = { rpc: async (fn) => { assert.equal(fn, "horizon_answers_for_team"); return { data: [{ ...row, horizon_id: "old", started_on: "2026-11-01" }, row], error: null }; } };
  assert.deepEqual((await loadTeamAnswers(ok)).map((x) => x.horizonId), ["h1", "old"]);
  assert.equal(await loadTeamAnswers({ rpc: async () => ({ data: null, error: { code: "PGRST202", message: "Could not find the function" } }) }), null);
  assert.equal(await loadTeamAnswers({ rpc: async () => { throw new Error("offline"); } }), null);
  assert.deepEqual(await loadTeamAnswers({ rpc: async () => ({ data: [], error: null }) }), []);
  const list = read("../src/my-health/views/TeamAnswers.tsx");
  // a page of Admin view since 17 December 2026, so it says it could not be read and does not stand empty
  assert.match(list, /if \(!rows\) return <p[^>]*>The answers could not be read just now\./);
  const view = read("../src/my-health/views/Horizon.tsx");
  assert.doesNotMatch(view, /TeamAnswers/, "not on the Horizon page: it is a page of anybody's health");
  const admin = read("../src/my-health/views/TesterPanel.tsx");
  assert.match(admin, /if \(!isTeam\.value\) return [\s\S]*?if \(part === "answers"\) return <TeamAnswers sb=\{sb\} \/>;/, "asked for in Admin view only");
  assert.equal([...admin.matchAll(/<TeamAnswers /g)].length, 1, "drawn in one place");
});

test("Delete: the team's view always; a member only for a Start that did not finish (29 November 2026)", () => {
  assert.equal(deleteShown({ team: true, unfinished: false }), true);
  assert.equal(deleteShown({ team: false, unfinished: false }), false, "a member's started horizon stays until its date");
  assert.equal(deleteShown({ team: false, unfinished: true }), true, "a Start that did not finish can be deleted and set again");
});
