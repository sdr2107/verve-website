// The Horizon page after the founder's first Start (29 November 2026): a set-up step is ticked only once it is
// complete and its Next was pressed; three body scales (BMI, waist to height, waist to hip) with their lines read from
// the data file; the hip suggestion on Target; one line over "This week" in the short first week and none in a whole
// one; the Monday email's switch at the foot for a member, Settings for the team; and the page that does not move when
// a step or a tab is pressed. Every figure is invented: Asha, a woman of 162 cm, 72.0 kg, waist 88 cm, hip 104 cm.
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import T from "../src/data/body-thresholds.ts";
import { stepStates, pageWeekLine } from "../src/my-health/horizon/fiveSteps.ts";
import { bmiOf, whtrOf, whrOf, sexOf, whrLine, bodyScales, hipSuggestion } from "../src/my-health/horizon/bodyScales.ts";
import { SETTINGS_LINK_FOR_MEMBERS, settingsLinkShown, emailAtFoot } from "../src/my-health/horizon/member.ts";

const read = (p) => readFileSync(new URL(p, import.meta.url), "utf8");
const ASHA = { start: { weight: 72.0, waist: 88, hip: 104 }, heightCm: 162, sex: "female" };

test("a set-up step is ticked once it is complete AND its Next was pressed", () => {
  const all = { questions: true, start: true, target: true };
  // Verve holds Asha's figures, so the assessment is complete before she has opened it
  const none = stepStates({ horizon: null, today: "2026-11-29", setup: all, passed: { questions: false, start: false } });
  assert.equal(none.questions, "current", "complete, Next not pressed: still the step in play");
  assert.equal(none.start, "ahead", "never ticked while Questionnaire is open");
  assert.equal(none.target, "ahead");
  const one = stepStates({ horizon: null, today: "2026-11-29", setup: all, passed: { questions: true, start: false } });
  assert.deepEqual([one.questions, one.start, one.target], ["done", "current", "ahead"]);
  const two = stepStates({ horizon: null, today: "2026-11-29", setup: all, passed: { questions: true, start: true } });
  assert.deepEqual([two.questions, two.start, two.target], ["done", "done", "current"]);
  // pressed, then a field emptied: not ticked until it is complete again
  const emptied = stepStates({ horizon: null, today: "2026-11-29", setup: { questions: false, start: true, target: false }, passed: { questions: true, start: true } });
  assert.deepEqual([emptied.questions, emptied.start], ["current", "ahead"]);
  // with no record of Next (the earlier tests, a horizon's own view): as before
  const before = stepStates({ horizon: null, today: "2026-11-29", setup: all });
  assert.deepEqual([before.questions, before.start, before.target], ["done", "done", "current"]);
  // after Start nothing changes: a horizon's steps do not read `passed`
  const h = { starts_on: "2026-11-29", ends_on: "2027-02-21" };
  assert.deepEqual(stepStates({ horizon: h, aim: "lose", today: "2026-12-02", passed: { questions: false, start: false } }), stepStates({ horizon: h, aim: "lose", today: "2026-12-02" }));
  // the page keeps the record, and Next writes it
  const view = read("../src/my-health/views/FiveSteps.tsx");
  assert.match(view, /const \[passed, setPassed\] = useState\(\{ questions: false, start: false \}\);/);
  assert.match(view, /const states = stepStates\(\{ horizon: null, today, setup: setupDone\(missing\), passed \}\);/);
});

test("the three scales' lines are the data file's, each with its source and the day it was checked", () => {
  const B = T.bodyMassIndex;
  assert.deepEqual([B.underweightBelow, B.overweightFrom, B.obeseFrom], [18.5, 25, 30]);
  assert.deepEqual(B.asianActionPoints, [23, 27.5, 32.5, 37.5]);
  assert.match(B.source, /WHO Expert Consultation\. Appropriate body-mass index for Asian populations/);
  assert.match(B.source, /Lancet 2004;363\(9403\):157-63/);
  assert.equal(B.pubmed, "https://pubmed.ncbi.nlm.nih.gov/14726171/");
  assert.equal(B.doi, "10.1016/S0140-6736(03)15268-3");
  assert.equal(B.checked, "2026-11-29");
  const H = T.centralAdiposity.waistToHeight;
  assert.equal(H.elevated, 0.5);
  assert.equal(H.high, 0.6);
  assert.match(H.highSource, /NICE guideline NG246/);
  assert.equal(H.highChecked, "2026-11-29");
  const R = T.centralAdiposity.waistToHip;
  assert.deepEqual([R.elevatedMale, R.elevatedFemale], [0.9, 0.85]);
  // no line is written in the rules file: every figure there is read from the data
  const rules = read("../src/my-health/horizon/bodyScales.ts");
  for (const n of ["18.5", "27.5", "0.85", "0.90"]) assert.ok(!new RegExp(`[^.\\d]${n.replace(".", "\\.")}[^\\d]`).test(rules.replace(/\/\*[^]*?\*\/|\/\/.*$/gm, "")), `${n} written in code`);
});

test("Asha on the three scales: today, with her targets, and with no height or no gender on file", () => {
  assert.equal(bmiOf(72, 162).toFixed(1), "27.4");
  assert.equal(whtrOf(88, 162).toFixed(2), "0.54");
  assert.equal(whrOf(88, 104).toFixed(2), "0.85");
  assert.equal(bmiOf(72, null), null, "no height, no BMI");
  const today = bodyScales(ASHA);
  assert.deepEqual(today.map((s) => s.key), ["bmi", "whtr", "whr"]);
  assert.deepEqual(today.map((s) => s.line), [
    "27.4 · in the overweight range (25 to 29.9)",
    "0.54 · at or over half your height, under 0.6",
    "0.85 · at or over the line of 0.85",
  ]);
  assert.deepEqual(today.map((s) => s.marks.length), [1, 1, 1]);
  assert.deepEqual(today[0].ticks.map((t) => t.label), ["18.5", "23", "25", "27.5", "30"]);
  assert.match(today[0].note, /^WHO's healthy range is 18\.5 to 24\.9\. For Asian adults WHO also marks 23 and 27\.5, where risk rises sooner\.$/);
  assert.equal(today[2].note, "WHO's line is 0.85 for women.");
  // with her targets: two marks, start → target
  const targets = bodyScales({ ...ASHA, then: { weight: 68, waist: 84, hip: 100 }, thenKind: "target" });
  assert.deepEqual(targets.map((s) => s.line), [
    "27.4 → 25.9 · in the overweight range (25 to 29.9)",
    "0.54 → 0.52 · at or over half your height, under 0.6",
    "0.85 → 0.84 · under the line of 0.85",
  ]);
  assert.deepEqual(targets[0].marks.map((m) => m.kind), ["start", "target"]);
  // the end: the same, marked as the end
  assert.deepEqual(bodyScales({ ...ASHA, then: { weight: 69.5, waist: 85, hip: 101 }, thenKind: "end" })[1].marks.map((m) => m.kind), ["start", "end"]);
  // no height: no BMI and no waist to height; no gender: the ratio, with no word and no bands
  const bare = bodyScales({ start: ASHA.start, heightCm: null, sex: null });
  assert.deepEqual(bare.map((s) => s.key), ["whr"]);
  assert.equal(bare[0].line, "0.85");
  assert.deepEqual(bare[0].bands, []);
  assert.match(bare[0].note, /0\.90 for men and 0\.85 for women\. Add your gender in the Verve app/);
  // gender as the profile writes it
  assert.deepEqual(["Female", "male", "M", "other", ""].map(sexOf), ["female", "male", "male", null, null]);
  assert.deepEqual([whrLine("male"), whrLine("female"), whrLine(null)], [0.9, 0.85, null]);
  // the healthy range and the obesity range, in plain words
  assert.match(bodyScales({ start: { weight: 60 }, heightCm: 162, sex: "female" })[0].line, /^22\.9 · in the healthy range \(18\.5 to 24\.9\)$/);
  assert.match(bodyScales({ start: { weight: 64 }, heightCm: 162, sex: "female" })[0].line, /^24\.4 · in the healthy range \(18\.5 to 24\.9\), above 23$/);
  assert.match(bodyScales({ start: { weight: 82 }, heightCm: 162, sex: "female" })[0].line, /^31\.2 · 30 or more, in the obesity range$/);
});

test("the hip on Target: the lowest hip that keeps the ratio from rising, said and filled in; nothing refused", () => {
  // Asha's waist target 84: 84 × 104 / 88 = 99.3, so 100 cm
  const untouched = hipSuggestion({ waist0: 88, hip0: 104, waistTarget: 84, hipTarget: null, sex: "female" });
  assert.equal(untouched.floor, 100);
  assert.equal(untouched.raises, false);
  assert.deepEqual(untouched.words, ["With your waist at 84 cm, a hip of 100 cm or more keeps your waist-to-hip ratio from rising above 0.85."]);
  // a hip target of 98 raises it
  const lower = hipSuggestion({ waist0: 88, hip0: 104, waistTarget: 84, hipTarget: 98, sex: "female" });
  assert.equal(lower.raises, true);
  assert.deepEqual(lower.words, ["A hip of 98 cm would raise your waist-to-hip ratio, from 0.85 to 0.86. With your waist at 84 cm, keep your hip at 100 cm or more so it does not rise."]);
  // her waist target is already under the women's line of 0.85 with her hip as it is: no second line
  assert.equal(lower.waistUnder, null);
  // an invented man, waist 100 and hip 102 (0.98): the waist is what brings it under 0.90
  const man = hipSuggestion({ waist0: 100, hip0: 102, waistTarget: 96, hipTarget: null, sex: "male" });
  assert.equal(man.floor, 98);
  assert.equal(man.waistUnder, 91);
  assert.deepEqual(man.words, [
    "With your waist at 96 cm, a hip of 98 cm or more keeps your waist-to-hip ratio from rising above 0.98.",
    "Your waist does the work here: 91 cm, with your hip as it is, would bring it under 0.90.",
  ]);
  // no gender: the floor, and no line to bring it under
  assert.equal(hipSuggestion({ waist0: 100, hip0: 102, waistTarget: 96, hipTarget: null, sex: null }).words.length, 1);
  // nothing to say: a figure missing, or a waist kept or let rise
  assert.equal(hipSuggestion({ waist0: 88, hip0: null, waistTarget: 84, hipTarget: null, sex: "female" }), null);
  assert.equal(hipSuggestion({ waist0: 88, hip0: 104, waistTarget: null, hipTarget: null, sex: "female" }), null);
  assert.equal(hipSuggestion({ waist0: 88, hip0: 104, waistTarget: 88, hipTarget: null, sex: "female" }), null);
  // the page: the field holds the floor until the person types; none for an aim that holds the hip; never a refusal
  const view = read("../src/my-health/views/FiveSteps.tsx");
  assert.match(view, /if \(!draft\.aim \|\| askOf\(draft\.aim, "hip"\) === "hold"\) return null;/);
  assert.match(view, /!touchedTargets\.hip && hip \? \{ \.\.\.base, targets: \{ \.\.\.base\.targets, hip: String\(hip\.floor\) \} \} : base/);
  assert.match(view, /data-five="hip-lines"/);
  assert.doesNotMatch(read("../src/my-health/horizon/fiveSteps.ts"), /hipSuggestion|bodyScales/, "Start's rules do not read the suggestion");
});

test("This week: one line in the week it is set in, none in a whole week; the email says that week in the same words, past", () => {
  const first = { week: null, from: "2026-11-29", to: "2026-11-29", line: "A short first week, Sun 29 Nov. Week 1 begins on Monday 30 November." };
  assert.equal(pageWeekLine(first, "2026-11-29"), "Week 1 starts on Monday 30 November.");
  assert.equal(pageWeekLine({ week: 3, from: "2026-12-14", to: "2026-12-20", line: null }, "2026-11-29"), null);
  assert.equal(pageWeekLine({ week: null, from: "2026-12-07", to: "2026-12-13", line: "This week is set aside." }, "2026-11-29"), "This week is set aside.");
  assert.equal(pageWeekLine({ week: null, from: "2027-02-22", to: "2027-02-23", line: "The short last week, Mon 22 to Tue 23 Feb." }, "2026-11-29"), "The short last week, Mon 22 to Tue 23 Feb.");
  const view = read("../src/my-health/views/FiveSteps.tsx");
  assert.doesNotMatch(view, /data-five="week-how"/);
  assert.match(view, /const weekLine = week \? pageWeekLine\(week, h\.starts_on\) : null;/);
  // "Ways to do your zone 2" is drawn under Your plan only
  assert.equal((view.match(/<WaysBlock /g) ?? []).length, 1);
  assert.match(view, /\{ways \? <WaysBlock ways=\{ways\} lines=\{effort\} card=\{cards\} \/> : null\}/);
  // the page says the week it is set in with one sentence (29 November 2026); the email, since 30 November 2026, with
  // the founder's three sentences: when it started, that this week is kept, when it ends
  const done = read("../src/my-health/horizon/weekDone.ts");
  assert.match(done, /: first \? keepWeekLine\(from, span\.to\)/);
  assert.match(done, /const opening = startedLine\(h, \{ keep: short === "first", over: last \}\);/);
});

test("Settings is drawn for the team and where it holds more than the email; for a member the email sits at the foot", () => {
  assert.equal(SETTINGS_LINK_FOR_MEMBERS, false);
  const member = { team: false, unfinished: false };
  assert.equal(settingsLinkShown(member), false);
  assert.equal(emailAtFoot({ ...member, owner: true }), true);
  assert.equal(emailAtFoot({ ...member, owner: false }), false, "only the owner's own email");
  assert.equal(settingsLinkShown({ team: true, unfinished: false }), true, "the team's Admin view: Delete is there");
  assert.equal(emailAtFoot({ team: true, unfinished: false, owner: true }), false);
  assert.equal(settingsLinkShown({ team: false, unfinished: true }), true, "a Start that did not finish is deleted in Settings");
  assert.equal(settingsLinkShown({ team: false, unfinished: false, pause: true }), true, "a week to pause is in Settings");
  const view = read("../src/my-health/views/Horizon.tsx");
  assert.match(view, /onSettings=\{owner && settingsLinkShown\(holds\) \? \(\) => goPage\("settings"\) : undefined\}/);
  assert.match(view, /const wantsWeekly = simpleOn && \(seen === "settings" \|\| footEmail\);/);
  assert.match(view, /email=\{footEmail \? \{ weekly, busy: weeklyBusy, onWeekly: \(on\) => void setWeeklyEmail\(on\) \} : null\}/);
  assert.match(read("../src/my-health/views/FiveSteps.tsx"), /\{email \? <EmailFoot email=\{email\} waiting=\{waiting\} \/> : null\}/);
});

test("the page does not move: below the row of five there is always a screen of page", () => {
  const view = read("../src/my-health/views/FiveSteps.tsx");
  assert.match(view, /const BELOW = "flex min-h-\[calc\(100vh\+8rem\)\] flex-col gap-4";/);
  // the set-up and the row of five put the open step and the foot inside it, right under the row; a horizon puts its tabs'
  // cards inside it, right under the tabs, and a step's page the step
  assert.equal((view.match(/<div class=\{BELOW\} data-five="below">/g) ?? []).length, 4);
  assert.match(view, /<HorizonTabs tab=\{tab\} goTab=\{go\} \/>\n\s+<div class=\{BELOW\}/);
  assert.match(view, /<div ref=\{rowRef\}><StepsRow states=\{states\} open=\{open\} onOpen=\{setOpen\} settingUp \/><\/div>\n\n\s+<div class=\{BELOW\}/);
  assert.match(view, /<StepsRow states=\{states\} open=\{open\} onOpen=\{setPicked\} \/>\n\n\s+<div class=\{BELOW\}/);
});

test("the finished questionnaire: each question larger and darker than its answer", () => {
  const view = read("../src/my-health/views/FiveSteps.tsx");
  assert.equal((view.match(/<dt class=\{head3\}>/g) ?? []).length, 4);
  assert.equal((view.match(/<dd class=\{ANSWER\}>/g) ?? []).length, 4);
  assert.match(view, /const head3 = "m-0 text-\[15px\] font-semibold text-text";/);
  assert.match(view, /const ANSWER = "m-0 text-\[14px\] leading-relaxed text-text-2";/);
});

test("the Monday email's switch sits under every tab, and not under Final or any step (29 November 2026)", () => {
  const view = read("../src/my-health/views/FiveSteps.tsx"), FOOT = "{email ? <EmailFoot email={email} waiting={waiting} /> : null}";
  const page = view.slice(view.indexOf("  if (HORIZON_SNAPSHOT) {"), view.indexOf('<StepsRow states={states} open={open} onOpen={setPicked} />'));
  // after what the tabs hold, so it is the same whichever tab is open; a step's page comes before it and has none
  assert.equal(page.split(FOOT).length - 1, 1);
  assert.ok(page.indexOf(FOOT) > page.indexOf("{tabs}") && page.indexOf("{tabs}") > page.indexOf("<HorizonTabs "));
  assert.doesNotMatch(page.slice(page.indexOf("<StepTop "), page.indexOf("<HorizonTop ")), /EmailFoot/);
  // and in the row of five kept behind the switch, inside the weeks' panel
  const weeks = view.slice(view.indexOf('<Panel step="weeks"'));
  assert.ok(weeks.indexOf(FOOT) > weeks.indexOf("{tabs}"));
  assert.doesNotMatch(view.slice(view.indexOf("  const steps = ("), view.indexOf("  const tabs = (")), /EmailFoot/);
  assert.equal((view.match(/<EmailFoot /g) ?? []).length, 2);
});
