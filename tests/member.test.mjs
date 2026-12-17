// A member of the community (27 November 2026; the code's name for one is still "founding"): who one is, the Guide's
// page hidden for them, and a first horizon of 3 months with the longer lengths locked until they have completed
// one (9 December 2026). `npm test`.
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { FOUNDING_LONGEST_MONTHS, GUIDE_FOR_FOUNDING, LENGTH_LOCKED_LINE, guidePageShown, hasCompletedHorizon, isFoundingMember, lengthLocked } from "../src/my-health/horizon/member.ts";
import { seenFlags } from "../src/my-health/horizon/preview.ts";
import { onTheDate } from "../src/my-health/horizon/offer.ts";
import { ERROR_WORDS, mapError } from "../src/my-health/horizon/errors.ts";

const read = (p) => readFileSync(new URL(p, import.meta.url), "utf8");
const TEAM = { tester: true, team: true }, FOUNDING = { tester: true, team: false }, NOBODY = { tester: false, team: false };

test("a member is an account the programme is on for that is not the team's", () => {
  assert.equal(isFoundingMember(FOUNDING), true);
  assert.equal(isFoundingMember(TEAM), false);
  assert.equal(isFoundingMember(NOBODY), false);
  // one of the team's accounts previewing as a member is drawn as one; after the last day it is not
  assert.equal(isFoundingMember(seenFlags(TEAM, "founding")), true);
  assert.equal(isFoundingMember(seenFlags(TEAM, "founding_last_week")), true);
  assert.equal(isFoundingMember(seenFlags(TEAM, "after")), false);
  assert.equal(isFoundingMember(seenFlags(TEAM, "team")), false);
});

test("the Guide's page is hidden for a member, and for nobody else", () => {
  assert.equal(GUIDE_FOR_FOUNDING, false);
  assert.equal(guidePageShown(FOUNDING), false);
  assert.equal(guidePageShown(TEAM), true);
  assert.equal(guidePageShown(NOBODY), true);
  assert.equal(guidePageShown(seenFlags(TEAM, "founding")), false);
  assert.equal(guidePageShown(seenFlags(TEAM, "after")), true);
});

test("the page hides the Guide's tab, its strip on the Overview and the way in from In depth, and its address opens the Overview", () => {
  const page = read("../src/pages/my-health.astro");
  assert.match(page, /if \(t === "guide" && !guideShown\.value\) t = "overview";/);
  assert.match(page, /\$\("readtab"\)\.classList\.toggle\("hidden", !on\);\n\s+\$\("guidepointer"\)\.classList\.toggle\("hidden", !on\);\n\s+if \(!on && activeTab === "guide"\) quietly\(\(\) => setTab\("overview"\)\);/);
  // the tab sits in the bar whose hidden tabs are taken out of the page (26 November 2026)
  assert.match(page, /:is\(#adminnav, #tabbar, #settingsnav\) \.mh-tab\.hidden \{ display: none; \}/);
  assert.match(read("../src/my-health/views/Overview.tsx"), /export function GuidePointer\(\) \{\n[^\n]*\n\s+if \(!guideShown\.value\) return null;/);
  assert.match(read("../src/my-health/views/Depth.tsx"), /ask=\{depth && guideShown\.value \? askGuide : null\}/);
  // Body, Reports, Messages and Sharing are not touched by it
  for (const tab of ["body", "reports", "messages"]) assert.equal(new RegExp(`\\$\\("[^"]*"\\)[^\\n]*${tab}[^\\n]*guideShown`).test(page), false, tab);
});

test("a member's first horizon is 3 months: the longer lengths are locked, the team's are not", () => {
  assert.equal(FOUNDING_LONGEST_MONTHS, 3);
  assert.deepEqual([3, 6, 12].map((m) => lengthLocked(m, true)), [false, true, true]);
  assert.deepEqual([3, 6, 12].map((m) => lengthLocked(m, false)), [false, false, false]);
  assert.equal(LENGTH_LOCKED_LINE, "Longer horizons open once you complete your first 12 weeks.");
  // no price, no link, no subscription, and "reached" is the word for a goal: never "met"
  assert.equal(/\$|₹|http|per month|a month|subscri|\bpay|\bmet\b/i.test(LENGTH_LOCKED_LINE), false);
});

test("the longer lengths open once a member has completed a horizon: locked before, open after, never locked for anyone else", () => {
  // before: a member who has completed none (the two-argument call is the same thing, so every older caller stays right)
  assert.deepEqual([3, 6, 12].map((m) => lengthLocked(m, true, false)), [false, true, true]);
  assert.deepEqual([3, 6, 12].map((m) => lengthLocked(m, true)), [3, 6, 12].map((m) => lengthLocked(m, true, false)));
  // after: 3, 6 and 12 months are all theirs to choose
  assert.deepEqual([3, 6, 12].map((m) => lengthLocked(m, true, true)), [false, false, false]);
  // someone who is not a member (the team, an ordinary account) is never locked, completed or not
  for (const completed of [false, true]) assert.deepEqual([3, 6, 12].map((m) => lengthLocked(m, false, completed)), [false, false, false], String(completed));
});

test("completed means one of the person's own horizons has reached its date, and nothing less", () => {
  const TODAY = "2027-03-01";
  // Asha's first horizon, set on the page in five steps: 12 whole weeks, an aim, the three body targets
  const three = [{ marker: "weight" }, { marker: "waist" }, { marker: "hip" }];
  const first = { starts_on: "2026-11-29", ends_on: "2027-02-21", closed_at: null, checkins: [], aim: "build", kind: "date", checkin_monday: false, checkin_month: false, targets: three };
  // none at all, or the list not read yet
  for (const none of [[], null, undefined]) assert.equal(hasCompletedHorizon(none, TODAY), false);
  // still running: not on its last day less one, yes from the date itself, by the helper the page already had
  assert.equal(hasCompletedHorizon([first], "2027-02-20"), false);
  assert.equal(hasCompletedHorizon([first], "2027-02-21"), true);
  assert.equal(hasCompletedHorizon([first], TODAY), true);
  for (const day of ["2026-11-29", "2027-02-20", "2027-02-21", "2027-02-22", TODAY]) assert.equal(hasCompletedHorizon([first], day), onTheDate(first, day), day);
  // one the Guide read to its date (closed, with its final read) counts the same way
  const read12 = { ...first, aim: null, kind: "months", checkin_monday: true, checkin_month: true, targets: [{ marker: "mets" }], closed_at: "2027-02-22T06:00:00Z", checkins: [{ kind: "monday" }, { kind: "final" }] };
  assert.equal(hasCompletedHorizon([read12], TODAY), true);
  // a Start that did not finish (no aim was kept) is not a horizon that was completed, however old it is
  assert.equal(hasCompletedHorizon([{ ...first, aim: null }], TODAY), false);
  // one stopped under the old "Stop this horizon" (closed, no final read) is drawn nowhere and opens nothing
  assert.equal(hasCompletedHorizon([{ ...read12, checkins: [{ kind: "monday" }] }], TODAY), false);
  // a deleted horizon has no row: only what is in the list is asked. One that counts among others that do not is enough
  assert.equal(hasCompletedHorizon([{ ...first, aim: null }, { ...first, ends_on: "2027-05-23" }], TODAY), false);
  assert.equal(hasCompletedHorizon([{ ...first, aim: null }, { ...first, ends_on: "2027-05-23" }, first], TODAY), true);
  // and it is the member's lock it opens
  assert.deepEqual([3, 6, 12].map((m) => lengthLocked(m, true, hasCompletedHorizon([first], "2027-02-01"))), [false, true, true]);
  assert.deepEqual([3, 6, 12].map((m) => lengthLocked(m, true, hasCompletedHorizon([first], TODAY))), [false, false, false]);
  // no date arithmetic of its own: the day is read by the helpers that were already there
  const src = read("../src/my-health/horizon/member.ts").replace(/\/\*[\s\S]*?\*\//g, "").replace(/\/\/.*$/gm, "");
  assert.match(src, /\(horizons \?\? \[\]\)\.some\(\(h\) => isShownHorizon\(h\) && !unfinishedStart\(h\) && onTheDate\(h, today\)\)/);
  assert.doesNotMatch(src, /ends_on|new Date\(|Date\.now\(|localStorage|window\.|document\./);
});

test("the set-up draws the lock and the one line while a length is locked, and no \"More choices\" for a member", () => {
  const quick = read("../src/my-health/views/QuickSetup.tsx"), view = read("../src/my-health/views/Horizon.tsx");
  assert.match(quick, /lengthLocked\(m, founding, completedFirst\)\n\s+\? <button type="button" role="radio" aria-checked=\{false\} aria-disabled="true" disabled key=\{m\} data-quick-length=\{m\} data-quick-locked="yes"/);
  // the line under the lengths is drawn only while one of them is locked: gone with the locks once a horizon is completed
  assert.match(quick, /const anyLocked = LENGTHS\.some\(\(m\) => lengthLocked\(m, founding, completedFirst\)\);/);
  assert.match(quick, /\{anyLocked \? <p [^>]*data-quick="locked-line">\{LENGTH_LOCKED_LINE\}<\/p> : null\}/);
  assert.match(quick, /\{founding \|\| !SETUP_MORE_CHOICES \? null : <button type="button" onClick=\{onMore\} [^>]*data-quick-link="more">More choices<\/button>\}/);
  // whatever was pressed, the length kept is one the account may have
  assert.match(quick, /const length: Length = lengthLocked\(picked, founding, completedFirst\) \? 3 : picked;/);
  // no call in the set-up is left asking the old two-argument question
  assert.doesNotMatch(quick, /lengthLocked\([^)]*founding\)/);
  // unless the page says otherwise, nothing is taken as completed
  assert.match(quick, /founding = false, completedFirst = false, waiting = false \}/);
  // the page hands in who it is drawn for and what the person's own horizons say, and a member never meets the seven-card set-up.
  // `list` is the horizons of the person on the page, the same in the team's Member view as for a real member
  assert.match(view, /showSetup && tester && owner && \(isFounding\.value \|\| !SETUP_MORE_CHOICES \|\| \(!ownTargets && !fullSetup && setupCard <= 1 && \(open\.length > 0 \|\| !done\[0\]\)\)\)\n\s+\? <QuickSetup [^\n]*founding=\{isFounding\.value\} completedFirst=\{hasCompletedHorizon\(list, today\)\}/);
});

test("the function's refusal of a longer horizon has plain words on the page", () => {
  assert.equal(mapError(403, { error: "horizon_length_locked" }), "length_locked");
  assert.equal(ERROR_WORDS.length_locked, "Longer horizons open once you complete your first 12 weeks. Nothing was set.");
  assert.equal(ERROR_WORDS.length_locked, `${LENGTH_LOCKED_LINE} Nothing was set.`, "the refusal says what the line under the locks says");
  // and the older refusal still reads as itself
  assert.equal(mapError(403, { error: "horizon_members_only" }), "members_only");
});

test("\"More choices\" is hidden for everyone, the team too, behind one switch; nothing of the old set-up is deleted", async () => {
  const { SETUP_MORE_CHOICES } = await import("../src/my-health/horizon/member.ts");
  assert.equal(SETUP_MORE_CHOICES, false);
  const quick = read("../src/my-health/views/QuickSetup.tsx"), view = read("../src/my-health/views/Horizon.tsx"), programme = read("../src/my-health/views/Programme.tsx");
  // with no link and no other horizon to cancel back to, the row of small links is not drawn at all
  assert.match(quick, /\{\(founding \|\| !SETUP_MORE_CHOICES\) && !hasOthers \? null : \(/);
  // the seven-card set-up, "My own targets" and the prefilled next horizon are all still in the code
  assert.match(programme, /export function ProgrammeSetup\(/);
  assert.match(view, /\? <ProgrammeSetup /); assert.match(view, /\? <Setup deps=\{deps\}/);
  assert.match(view, /: <Setup deps=\{deps\} person=\{person\} today=\{today\} personId=\{personId\} hasOthers=\{false\} nav=\{null\} prefill=\{prefill\}/);
});

