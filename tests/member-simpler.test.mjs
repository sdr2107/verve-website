// The founder's account, on 29 November 2026, in his own words: "For the horizon we do not need one more card below
// horizon that says build fitness 22 feb - there is only horizon anyways for members as of now. The admin and member
// view tabs on the left side are enough - remove it from top of horizon page, For member view hide the people under
// me, and add a person, share and who can see this page - this is not required as of now for skool community".
// Three switches, all off; a founding member and the team's Member view see none of it, Admin view sees all of it.
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { HORIZON_LIST_FOR_FOUNDING, PEOPLE_FOR_FOUNDING, horizonListShown, peopleShown } from "../src/my-health/horizon/member.ts";
import { VIEW_STRIP_SHOWN, seenFlags } from "../src/my-health/horizon/preview.ts";

const page = readFileSync(new URL("../src/pages/my-health.astro", import.meta.url), "utf8");
const people = readFileSync(new URL("../src/my-health/views/People.tsx", import.meta.url), "utf8");
const TEAM = { tester: true, team: true };
const FOUNDING = { tester: true, team: false };
const ORDINARY = { tester: false, team: false };

test("the three switches are off", () => {
  assert.equal(HORIZON_LIST_FOR_FOUNDING, false);
  assert.equal(PEOPLE_FOR_FOUNDING, false);
  assert.equal(VIEW_STRIP_SHOWN, false);
});

test("the list under Horizon: hidden for a founding member and in Member view, kept in Admin view and for anyone else", () => {
  assert.equal(horizonListShown(FOUNDING), false);
  assert.equal(horizonListShown(seenFlags(TEAM, "founding")), false, "Member view is a founding member's page");
  assert.equal(horizonListShown(seenFlags(TEAM, "team")), true, "Admin view keeps it");
  assert.equal(horizonListShown(ORDINARY), true);
  // the left column asks the seen rule before it draws a single row, and redraws when the view changes
  // (since 16 December 2026 the steps of the horizon on the page are there for everyone, and are all a member has)
  const fn = page.slice(page.indexOf("function drawHorizonSubLinks("), page.indexOf("function drawHorizonSubLinks(") + 900);
  assert.match(fn, /if \(!horizonListOn\.value\) \{ fillHorizonSlot\(steps\); return; \}/);
  assert.ok(fn.indexOf("if (!horizonListOn.value)") < fn.indexOf("list.map("));
  assert.match(page, /void horizonListOn\.value; if \(!horizonOff && horizonListDrawn\) drawHorizonSubLinks/);
});

test("the people menu, the My health / Clients switch and the share line: the same rule", () => {
  assert.equal(peopleShown(FOUNDING), false);
  assert.equal(peopleShown(seenFlags(TEAM, "founding")), false);
  assert.equal(peopleShown(seenFlags(TEAM, "team")), true);
  assert.equal(peopleShown(ORDINARY), true);
  // the menu holds Add a person, Ask someone to share with you and Who can see this page: it is not drawn at all
  const menu = people.slice(people.indexOf("export function PersonMenu"), people.indexOf("export function SpaceSwitch"));
  assert.match(menu, /if \(!peopleOn\.value\) return null;/);
  assert.ok(menu.indexOf("if (!peopleOn.value) return null;") < menu.indexOf("Add a person"));
  const space = people.slice(people.indexOf("export function SpaceSwitch"), people.indexOf("export function PersonHead"));
  assert.match(space, /!peopleOn\.value\) return null;/);
  const head = people.slice(people.indexOf("export function PersonHead"), people.indexOf("export function TabHead"));
  assert.ok(head.indexOf("if (!peopleOn.value) return null;") < head.indexOf("ownerLine("), "the shared-with line is not drawn");
  // and its place in the left column goes with it: kept, it was an empty band over "Your page" (the founder, 16 December 2026)
  assert.match(page, /\$\("peoplewrap"\)\.classList\.toggle\("hidden", !peopleOn\.value\);/);
  // a switch to Member view while another page is open goes back to the account's own
  assert.match(page, /if \(peopleOn\.value\) return;[\s\S]{0,260}actions\.person\("health"\)/);
});

test("the strip at the top of the page is not drawn; the left column's switch does its job", () => {
  assert.match(page, /strip = VIEW_STRIP_SHOWN \? viewStrip\(view, accountTeam\.value\) : null/);
  // the effect that redraws the page on a change of view still runs: only the strip's words are gone
  assert.match(page, /if \(view !== viewDrawn\) \{/);
  assert.match(page, /adminSwitch\(seenAs\.value, accountTeam\.value\)/);
});
