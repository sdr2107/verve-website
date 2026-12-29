// The founder's account, on 29 November 2026, in his own words: "the members view still shows messages and sharing
// tabs on the horizon?", and "for me as an admin - create a simple tab method by which i can click or toggle to check
// between admin view (lets call it admin view) and member view - keep it easy to access in the left bar column".
// What a founding member (and the team's Member view) is shown, and the one switch between the two views.
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { adminSwitch, viewStrip, seenFlags, VIEW_AS_KEY, ADMIN_VIEW_WORDS, MEMBER_VIEW_WORDS } from "../src/my-health/horizon/preview.ts";
import { MESSAGES_FOR_FOUNDING, SHARING_FOR_FOUNDING, SHARING_FOR_EVERYONE, holdsShare, messagesTabShown, sharingShown, newHorizonLink, guidePageShown } from "../src/my-health/horizon/member.ts";

const TEAM = { tester: true, team: true };
const page = readFileSync(new URL("../src/pages/my-health.astro", import.meta.url), "utf8");

test("the switch: for the team's account only, two segments, Admin view and Member view, the one in force marked", () => {
  for (const view of ["team", "own", "founding", "founding_last_week", "after"]) assert.equal(adminSwitch(view, false), null, "a member never sees it: " + view);
  assert.deepEqual(adminSwitch("team", true).segments, [
    { label: "Admin view", to: "team", on: true },
    { label: "Member view", to: "founding", on: false },
  ]);
  assert.deepEqual(adminSwitch("founding", true).segments.map((g) => g.on), [false, true]);
  assert.equal(adminSwitch("team", true).note, null); assert.equal(adminSwitch("founding", true).note, null);
  // a rarer preview is a member's page: Member view is the one marked, and a line under the switch says which page it is
  assert.deepEqual(adminSwitch("after", true).segments.map((g) => g.on), [false, true]);
  assert.equal(adminSwitch("after", true).note, "Previewing as a member after the last day");
  // the team's own pages with the test features on are neither: both are one press away
  assert.deepEqual(adminSwitch("own", true).segments.map((g) => g.on), [false, false]);
  assert.equal(adminSwitch("own", true).note, "Your own pages, with test features on");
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

test("Messages and Sharing: hidden for a founding member and in the Member view, kept on the team's own pages", () => {
  assert.equal(MESSAGES_FOR_FOUNDING, false); assert.equal(SHARING_FOR_FOUNDING, false);
  const member = seenFlags(TEAM, "founding");
  const admin = seenFlags(TEAM, "own");
  assert.equal(messagesTabShown(member), false); assert.equal(sharingShown(member), false);
  assert.equal(messagesTabShown({ tester: true, team: false }), false, "a real founding member");
  assert.equal(messagesTabShown(admin), true); assert.equal(sharingShown(admin), true);
  // the same rule as the Guide's page, for a member and for the team
  for (const f of [member, admin]) assert.equal(messagesTabShown(f), guidePageShown(f));
});

// The founder, 29 December 2026, on the page of a new account that is not a member: "people tab has messages sharing
// still actrive - i think we should hide this?", then "yes" to hiding both for everyone except the team.
test("Messages and Sharing are the team's: an account that is neither the team's nor a member's has them only where it already holds a share", () => {
  assert.equal(SHARING_FOR_EVERYONE, false);
  const other = { tester: false, team: false };
  assert.equal(messagesTabShown(other), false, "a new account: no Messages");
  assert.equal(sharingShown(other), false, "a new account: no Sharing");
  assert.equal(messagesTabShown(other, true), true, "a thread already there can still be read");
  assert.equal(sharingShown(other, true), true, "who sees the page can still be changed or stopped");
  assert.equal(messagesTabShown(seenFlags(TEAM, "own")), true); assert.equal(sharingShown(seenFlags(TEAM, "own")), true);
  // a member is decided by the member's switches, share or no share
  assert.equal(messagesTabShown({ tester: true, team: false }, true), false); assert.equal(sharingShown({ tester: true, team: false }, true), false);
  // what counts as holding a share: any of the document's five lists, in either direction or waiting for an answer
  assert.equal(holdsShare(null), false); assert.equal(holdsShare(undefined), false); assert.equal(holdsShare({}), false);
  assert.equal(holdsShare({ grants_to_me: [], sharing: [], invites: [], asked: [], requests: [] }), false);
  for (const k of ["grants_to_me", "sharing", "invites", "asked", "requests"]) assert.equal(holdsShare({ [k]: [{}] }), true, k);
});

test("the page learns of a share from its document, forgets it at sign-out, and hides every other way into sharing with the entry", () => {
  const state = readFileSync(new URL("../src/my-health/state.ts", import.meta.url), "utf8");
  const menu = readFileSync(new URL("../src/my-health/views/People.tsx", import.meta.url), "utf8");
  assert.match(state, /messagesTabShown\(seenFlagsNow\.value, sharesHeld\.value\)/);
  assert.match(state, /sharingShown\(seenFlagsNow\.value, sharesHeld\.value\)/);
  assert.match(page, /if \(holdsShare\(d\)\) sharesHeld\.value = true;/);
  assert.equal((page.match(/sharesSeen\(/g) ?? []).length, 4, "the four places a document arrives: the store, two fetches and the fresh copy");
  assert.match(page, /sharesHeld\.value = false;/);
  assert.match(page, /\$\("glanceask"\)\.classList\.toggle\("hidden", !share\)/);
  assert.match(page, /\$\("glanceaddrline"\)\.classList\.toggle\("hidden", !share\)/);
  assert.match(menu, /sharingOpen\.value \? plain\("Ask someone to share with you"/);
  assert.match(menu, /sharingOpen\.value && w && cur\.id \? plain\("Who can see this page"/);
  // "Add a person" is not sharing: it stays for everyone who has the people menu
  assert.match(menu, /\{inClients \? null : plain\("Add a person"/);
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

// ── 17 December 2026, the founder: "i want the admin view page to be simple to do only admin related tasks - no
// horizons overview in depth etc should be here - can we separate that out and keep the admin page simple" ──
const read = (p) => readFileSync(new URL(p, import.meta.url), "utf8");
const account = await import("../src/my-health/account.ts");

test("Admin view's left column is its own six pages and nothing else", () => {
  const nav = page.slice(page.indexOf('<nav id="adminnav"'), page.indexOf("</nav>", page.indexOf('<nav id="adminnav"')));
  const rows = [...nav.matchAll(/data-admin="([a-z]+)">.*?<span>([^<]+)<\/span>/g)].map((m) => [m[1], m[2]]);
  assert.deepEqual(rows.map(([k]) => k), [...account.ADMIN_SECTIONS]);
  // a row's words are its page's own heading
  for (const [k, words] of rows) assert.equal(account.SETTINGS_SECTIONS.find(([x]) => x === k)[1], words);
  for (const w of ["Overview", "In depth", "Horizon", "Body", "Reports", "Messages", "Sharing"]) assert.ok(!nav.includes(">" + w + "<"), w);
  // one navigation at a time: in Admin view the people menu, the health tabs and Settings' list are not drawn
  assert.match(page, /#mhside:not\(\[data-nav="page"\]\) :is\(#peoplewrap, #tabbar\) \{ display: none; \}/);
  assert.match(page, /#mhside:not\(\[data-nav="settings"\]\) #settingsnav \{ display: none; \}/);
  assert.match(page, /#mhside:not\(\[data-nav="admin"\]\) #adminnav \{ display: none; \}/);
  assert.match(page, /<aside id="mhside" data-nav="page"/, "a page nobody has signed in to draws no admin row");
});

test("no health page in Admin view, and no admin page outside it", () => {
  assert.match(read("../src/my-health/state.ts"), /export const adminOnly = computed\(\(\) => accountTeam\.value && seenAs\.value === "team"\);/, "one of the team's accounts, and only in Admin view");
  // a health page asked for while it is on turns Member view on; an admin page asked for from a health page turns Admin view on
  assert.match(page, /if \(t !== "settings" && adminOnly\.value\) setViewAs\("founding"\);/);
  assert.match(page, /if \(accountTeam\.value && !adminOnly\.value\) \{ askedPage = false; setViewAs\("team"\); \}/);
  // the page follows the switch both ways
  assert.match(page, /if \(on\) openSettings\(adminSection\); else if \(here\) setTab\(lastPageTab\);/);
  assert.match(page, /if \(firstKnown\) quietly\(move\); else move\(\);/, "a first visit's answer is not a press");
  // the column is Admin view's only for an admin page that Admin view is on for
  assert.match(page, /const admin = settings && adminOnly\.value && isAdminSection\(settingsSection\);/);
});

test("each admin page is drawn by one root of its own, and reads nothing until it is open", () => {
  assert.match(page, /ADMIN_SECTIONS\.filter\(\(k\) => k !== "skool"\)/);
  assert.match(page, /<div data-admin-root=\{k\}><\/div>/);
  const team = read("../src/my-health/views/TesterPanel.tsx");
  const at = [/if \(settingsOpen\.value !== part\) return null;/, /if \(!isTeam\.value\) return/, /if \(part === "answers"\)/].map((r) => team.search(r));
  assert.ok(at.every((i) => i > 0) && at[0] < at[1] && at[1] < at[2], JSON.stringify(at));
});

test("a team account that is not the list's reader: the three rows with addresses go, and it lands on a page it has", () => {
  assert.match(page, /b\.classList\.toggle\("hidden", reads === false\)/);
  assert.match(page, /if \(READER_SECTIONS\.includes\(adminSection\)\) adminSection = "answers";/);
  assert.ok(!account.READER_SECTIONS.includes("answers"));
});

test("a kept address opens at the top of its page, with the heading and the switch in sight", () => {
  assert.match(page, /\[data-settings-section\] \{ scroll-margin-top: 200vh; \}/);
});

test("signing out leaves no admin page's address behind, and moves no view", () => {
  // found on the stand-in: the address left was read by the next sign-in as a page he had asked for, and Admin view went off
  assert.match(page, /bootedFor = who;[\s\S]{0,260}landed = false; adminSection = "skool";\s*if \(!who && adminOnly\.value\) history\.replaceState\(null, "", location\.pathname \+ location\.search\);/);
  assert.match(page, /if \(!landed \|\| !userId\) return;/);
});
