// The founder's account, on 29 November 2026, in his own words: "the members view still shows messages and sharing
// tabs on the horizon?", and "for me as an admin - create a simple tab method by which i can click or toggle to check
// between admin view (lets call it admin view) and member view - keep it easy to access in the left bar column".
// What a founding member (and the team's Member view) is shown, and the one switch between the two views.
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { adminSwitch, viewStrip, seenFlags, VIEW_AS_KEY, ADMIN_VIEW_WORDS, MEMBER_VIEW_WORDS } from "../src/my-health/horizon/preview.ts";
import { MESSAGES_FOR_FOUNDING, SHARING_FOR_FOUNDING, messagesTabShown, sharingShown, newHorizonLink, guidePageShown } from "../src/my-health/horizon/member.ts";

const TEAM = { tester: true, team: true };
const page = readFileSync(new URL("../src/pages/my-health.astro", import.meta.url), "utf8");

test("the switch: for the team's account only, two segments, Admin view and Member view, the one in force marked", () => {
  for (const view of ["team", "founding", "founding_last_week", "after"]) assert.equal(adminSwitch(view, false), null, "a member never sees it: " + view);
  assert.deepEqual(adminSwitch("team", true).segments, [
    { label: "Admin view", to: "team", on: true },
    { label: "Member view", to: "founding", on: false },
  ]);
  assert.deepEqual(adminSwitch("founding", true).segments.map((g) => g.on), [false, true]);
  // a rarer preview is a member's page: Member view is the one marked
  assert.deepEqual(adminSwitch("after", true).segments.map((g) => g.on), [false, true]);
  assert.equal(ADMIN_VIEW_WORDS, "Admin view"); assert.equal(MEMBER_VIEW_WORDS, "Member view");
});

test("the switch and the strip read and write the one setting", () => {
  // the same two views on both: the strip's press leads where the switch's other segment does
  assert.equal(viewStrip("founding", true).to, adminSwitch("founding", true).segments.find((g) => !g.on).to);
  assert.equal(viewStrip("team", true).to, adminSwitch("team", true).segments.find((g) => !g.on).to);
  // both are drawn from seenAs and both write through setViewAs, which keeps VIEW_AS_KEY
  assert.match(page, /adminSwitch\(seenAs\.value, accountTeam\.value\)/);
  assert.match(page, /setViewAs\(b\.dataset\.viewTo as ViewAs\)/);
  assert.match(page, /\$\("previewback"\)\.addEventListener\("click", \(\) => setViewAs\(stripTo\)\)/);
  assert.equal(VIEW_AS_KEY, "mh-view-as");
  // it sits at the top of the left column, before the people switch, and is hidden until it is drawn for the team
  assert.ok(page.indexOf('id="adminswitch"') > page.indexOf('id="mhside"') && page.indexOf('id="adminswitch"') < page.indexOf('id="peoplewrap"'));
  assert.match(page, /<div id="adminswitch"[^>]*class="[^"]*\bhidden\b/);
});

test("Messages and Sharing: hidden for a founding member and in the Member view, kept in Admin view", () => {
  assert.equal(MESSAGES_FOR_FOUNDING, false); assert.equal(SHARING_FOR_FOUNDING, false);
  const member = seenFlags(TEAM, "founding");
  const admin = seenFlags(TEAM, "team");
  assert.equal(messagesTabShown(member), false); assert.equal(sharingShown(member), false);
  assert.equal(messagesTabShown({ tester: true, team: false }), false, "a real founding member");
  assert.equal(messagesTabShown(admin), true); assert.equal(sharingShown(admin), true);
  assert.equal(messagesTabShown({ tester: false, team: false }), true, "anyone who is not a founding member keeps them");
  // the same rule as the Guide's page
  for (const f of [member, admin, { tester: false, team: false }]) assert.equal(messagesTabShown(f), guidePageShown(f));
});

test("the page obeys: the tab, the access entry and Settings › Sharing hidden, and every way into Messages lands on Horizon", () => {
  assert.match(page, /if \(t === "messages" && !messagesTabOn\.value\) t = horizonDoor\.value \? "horizon" : "overview";/);
  assert.match(page, /messagesShown as messagesTabOn/);
  assert.match(page, /\$\("messagestab"\)\.classList\.toggle\("hidden", !msgs\)/);
  assert.match(page, /\$\("accesswrap"\)\.classList\.toggle\("hidden", !share\)/);
  assert.match(page, /\[data-settings="sharing"\]'\)\?\.classList\.toggle\("hidden", !share\)/);
  assert.match(page, /asked === "sharing" && !sharingOpen\.value \? "profile" : asked/);
  assert.match(page, /if \(!sharingOpen\.value\) return;/);
  // nothing deleted: the tab and the entry are still in the markup
  assert.match(page, /data-tab="messages" id="messagestab"/);
  assert.match(page, /id="accessgo"/);
});

test("the left column offers a new horizon by the page's own rule: not to a member with one under way", () => {
  assert.equal(newHorizonLink({ settable: true, team: false, openCount: 1 }), false, "Member view, one open: no Set another");
  assert.equal(newHorizonLink({ settable: true, team: true, openCount: 1 }), true, "Admin view keeps it");
  assert.equal(newHorizonLink({ settable: true, team: false, openCount: 0 }), true, "a member with none open sets their first");
  assert.equal(newHorizonLink({ settable: false, team: true, openCount: 0 }), false, "nowhere a horizon cannot be set");
  assert.match(page, /newHorizonLink\(\{ settable: horizonSettable\.value, team: isTeamSignal\.value, openCount: list\.filter\(\(h\) => !h\.done\)\.length \}\)/);
  assert.doesNotMatch(page, /if \(horizonSettable\.value\) rows\.push\(/);
});
