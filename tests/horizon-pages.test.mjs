// A horizon's pages: the Snapshot it opens on, its other three tabs and its four steps (16 December 2026), Settings (27 November 2026), the pages of 18 November that are
// hidden behind one switch (boards 22 and 24 of "Verve, Horizon as a programme"), and each one's address. `npm test`.
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { HORIZON_FIVE_STEPS, HORIZON_HOME, HORIZON_OLD_PAGES, HORIZON_PAGES, HORIZON_SNAPSHOT, HORIZON_STEPS, HORIZON_TABS, horizonRoute, isOldPage, isStep, isTab, routeOfPage, shownPage } from "../src/my-health/horizon/pages.ts";
import { cardOfRoute } from "../src/my-health/horizon/setupCards.ts";

const read = (p) => readFileSync(new URL(p, import.meta.url), "utf8");
const ID = "3f6c1d1e-0000-4000-8000-000000000000";
const STEPS = ["questions", "start", "target", "final"];
const SHOWN = ["snapshot", "now", "past", "plan", ...STEPS, "settings"];
const OLD = ["glance", "targets", "week", "science", "notes"];

test("a horizon opens on its Snapshot, then this week, past weeks, your plan; the four steps are pages of their own", () => {
  assert.equal(HORIZON_SNAPSHOT && HORIZON_FIVE_STEPS, true);
  assert.deepEqual(HORIZON_TABS.map(([k, label]) => [k, label]), [["snapshot", "Snapshot"], ["now", "This week"], ["past", "Past weeks"], ["plan", "Your plan"]]);
  assert.equal(HORIZON_HOME, "snapshot");
  assert.deepEqual(HORIZON_STEPS, STEPS);
  assert.deepEqual(SHOWN.filter(isTab), ["snapshot", "now", "past", "plan"]);
  assert.deepEqual(SHOWN.filter(isStep), STEPS);
  for (const p of OLD) assert.deepEqual([isTab(p), isStep(p), isOldPage(p)], [false, false, true], p);
  for (const p of SHOWN) assert.equal(isOldPage(p), false, p);
});

test("the pages of 18 November are hidden, not deleted: one switch, and it is off", () => {
  assert.equal(HORIZON_OLD_PAGES, false);
  // their names are still here, and none shares a tab's name
  assert.deepEqual(HORIZON_PAGES.map(([, label]) => label), ["Glance", "Targets", "The week's plan", "The science"]);
  for (const [, label] of HORIZON_PAGES) assert.equal(HORIZON_TABS.some(([, tab]) => tab === label), false, label);
  // and so is their code: the long page is still in the view, behind the tabs
  const view = read("../src/my-health/views/Horizon.tsx");
  for (const kept of ['on("targets")', 'page === "glance"', "<GuidePlanCard", 'on("notes")', "Check-ins and who sees them"]) assert.ok(view.includes(kept), kept);
  // the link to them is handed to the page only while the switch is on
  assert.match(view, /onMore=\{HORIZON_OLD_PAGES && owner \? \(\) => goPage\("glance"\) : undefined\}/);
  const page = read("../src/my-health/views/SimpleHorizon.tsx");
  assert.match(page, /\{onMore \? <button [^>]*data-simple-link="more">How the numbers are set<\/button> : null\}/);
});

test("each page that is shown has an address; a horizon's own address is its Snapshot", () => {
  assert.equal(routeOfPage(ID, "snapshot"), ID);
  assert.equal(routeOfPage(ID, "now"), `${ID}-week`);
  assert.deepEqual(STEPS.map((s) => routeOfPage(ID, s)), ["questionnaire", "initial", "target", "final"].map((w) => `${ID}-${w}`));
  assert.equal(routeOfPage(ID, "past"), `${ID}-past`);
  assert.equal(routeOfPage(ID, "plan"), `${ID}-plan`);
  assert.equal(routeOfPage(ID, "settings"), `${ID}-settings`);
  assert.deepEqual(horizonRoute(ID), { id: ID, page: "snapshot" });
  for (const page of SHOWN) assert.deepEqual(horizonRoute(routeOfPage(ID, page)), { id: ID, page });
  // an id's own hyphens are not read as a page, and a page's name alone is not a horizon
  assert.deepEqual(horizonRoute("a-b-c"), { id: "a-b-c", page: "snapshot" });
  assert.deepEqual(horizonRoute("-past"), { id: "-past", page: "snapshot" });
  assert.deepEqual(horizonRoute(""), { id: "", page: "snapshot" });
});

test("an old address still lands somewhere sensible, never on a hidden page", () => {
  const at = (word) => horizonRoute(`${ID}-${word}`).page;
  // the old science and plan pages are Your plan; the old notes are Settings; the old glance and targets are the page it opens on
  assert.equal(at("science"), "plan");
  assert.equal(at("plan"), "plan");
  assert.equal(at("weekplan"), "plan");
  assert.equal(at("notes"), "settings");
  assert.equal(at("more"), "snapshot");
  assert.equal(at("targets"), "snapshot");
  assert.equal(at("target"), "target", "the step, and not the old page with an s");
  for (const word of ["science", "plan", "weekplan", "notes", "more", "targets", "week", "past", "settings"]) assert.equal(isOldPage(at(word)), false, word);
  // and asking the code for a hidden page gives the address of the tab that took its place
  assert.equal(routeOfPage(ID, "science"), `${ID}-plan`);
  assert.equal(routeOfPage(ID, "week"), `${ID}-plan`);
  assert.equal(routeOfPage(ID, "notes"), `${ID}-settings`);
  assert.equal(routeOfPage(ID, "glance"), ID);
  assert.equal(routeOfPage(ID, "targets"), ID);
});

test("the address Monday's email links to still opens this week", () => {
  // the horizon function writes "#horizon-<id>-week" (week.ts): it was the week's small page, and is now the tab of that name
  assert.deepEqual(horizonRoute(`${ID}-week`), { id: ID, page: "now" });
});

test("what a reader is shown: the tabs for anyone, Settings for the owner alone, and no hidden page for anybody", () => {
  for (const tab of ["snapshot", "now", "past", "plan", ...STEPS]) for (const owner of [true, false]) assert.equal(shownPage(tab, owner), tab);
  assert.equal(shownPage("settings", true), "settings");
  assert.equal(shownPage("settings", false), "snapshot");
  assert.deepEqual(OLD.map((p) => shownPage(p, true)), ["snapshot", "snapshot", "plan", "plan", "settings"]);
  assert.deepEqual(OLD.map((p) => shownPage(p, false)), ["snapshot", "snapshot", "plan", "plan", "snapshot"]);
  // the view asks this before it draws anything, and draws the tabs for a shared page too while the old pages are hidden
  const view = read("../src/my-health/views/Horizon.tsx");
  assert.match(view, /const simpleOn = owner \|\| !HORIZON_OLD_PAGES;\n\s+const seen = shownPage\(page, owner\);/);
  assert.match(view, /if \(simpleOn && seen === "settings"\) \{/);
  assert.match(view, /if \(simpleOn && isTab\(seen\)\) \{/);
  // Settings and "Set another" are the owner's
  assert.match(view, /onSettings=\{owner \? \(\) => goPage\("settings"\) : undefined\}/);
  assert.match(view, /onSetAnother=\{owner \? onSetAnother : undefined\}/);
});

test("a page of a horizon is never taken for a card of the set-up, nor a card for a page", () => {
  for (const page of [...SHOWN, ...OLD]) assert.equal(cardOfRoute(routeOfPage(ID, page)), 0);
  assert.equal(cardOfRoute(`${ID}-week`), 0);
  assert.deepEqual(horizonRoute("new-4"), { id: "new-4", page: "snapshot" });
  assert.equal(cardOfRoute("new-4"), 4);
});

test("Settings is three lines and nothing else, with the way back", () => {
  const page = read("../src/my-health/views/SimpleHorizon.tsx");
  const i = page.indexOf("export function SimpleSettings("), settings = page.slice(i);
  assert.ok(i > 0);
  assert.deepEqual([...settings.matchAll(/data-setting="(\w+)"/g)].map((m) => m[1]), ["email", "pause", "delete"]);
  for (const words of ["Email me my week on Mondays", "Pause a week", "Delete this horizon", "← {backTo}"]) assert.ok(settings.includes(words), words);
  // the way back names the page a horizon opens on
  assert.match(read("../src/my-health/views/Horizon.tsx"), /onBack=\{\(\) => goPage\(HORIZON_HOME\)\} backTo=\{HORIZON_TABS\[0\]\[1\]\}/);
  // none of the horizon's older switches is drawn here
  for (const gone of ["Monday morning check-in", "A Guide read at each month", "Send each check-in", "Email me each check-in", "midweek"]) assert.equal(settings.includes(gone), false, gone);
  // the email is the account's own switch, by the call the account's Settings makes; the pause and delete are the existing ones
  const view = read("../src/my-health/views/Horizon.tsx");
  assert.match(view, /setWeekly\(await saveWeekly\(deps\.supabase, uid, on, browserZone\(\)\)\);/);
  assert.match(view, /pauseAsk=\{pause && pauseAsk \? <PauseAsk /);
  // Delete is drawn in the team's view only (29 November 2026: a member cannot delete their horizon), and to the owner
  // of a Start that did not finish, which the database lets them delete (horizon/member.ts deleteShown)
  assert.match(view, /onDelete=\{deleteShown\(\{ team: isTeam\.value, unfinished: owner && unfinishedStart\(h\) \}\) \? \(\) => void remove\(\) : undefined\}/);
  assert.match(page, /\{onDelete \? \(\n\s+<div class=\{row\} data-setting="delete">/);
});
