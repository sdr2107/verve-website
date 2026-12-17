// The Skool community page (17 December 2026): who is waiting, in, leaving or gone; the words for each; and that the
// page is a place of its own in Admin view, drawn for one account, with no member's link on it. `npm test`.
import { test } from "node:test";
import assert from "node:assert/strict";
import { existsSync, readFileSync } from "node:fs";
import { answerWords, dayWords, groupsOf, kindWords, lastDayWords, nameOf, notReady, signsInLine, stateLine } from "../src/my-health/members/members.ts";
import { SETTINGS_SECTIONS } from "../src/my-health/account.ts";

const read = (p) => readFileSync(new URL(p, import.meta.url), "utf8");
const page = read("../src/pages/my-health.astro"), view = read("../src/my-health/views/SkoolCommunity.tsx"), api = read("../src/my-health/members/api.ts");
const TODAY = "2026-12-17";
// written at local noon on a day, so the day is the same in any zone the tests run in
const at = (day) => new Date(`${day}T12:00:00`).toISOString();
const row = (name, o = {}) => ({ id: name, name, email: `${name.toLowerCase()}@example.com`, signs_in_with: null, kind: "paying", state: "waiting", made_at: at(TODAY), emailed_at: at(TODAY), works_until: "2027-01-16", joined_at: null, until: null, place: null, ...o });
const ROWS = [
  row("Dev", { kind: "free", emailed_at: at("2026-12-13") }),
  row("Asha"),
  row("Maya", { state: "active", joined_at: at("2026-12-08"), place: "maya@example.com" }),
  row("Rohan", { state: "active", joined_at: at("2026-12-10"), place: "rohan@example.com" }),
  row("Leela", { state: "leaving", joined_at: at("2026-12-01"), until: "2027-01-14", place: "leela@example.com" }),
];

test("three lists always, and Left once somebody has", () => {
  const g = groupsOf(ROWS);
  assert.deepEqual(g.map((x) => [x.head, x.rows.map((r) => r.name)]), [["Waiting", ["Asha", "Dev"]], ["Active", ["Rohan", "Maya"]], ["Leaving", ["Leela"]]]);
  assert.deepEqual(groupsOf([]).map((x) => [x.key, x.rows.length]), [["waiting", 0], ["active", 0], ["leaving", 0]]);
  const more = groupsOf([...ROWS, row("Nia", { state: "left", until: "2026-12-01" })]);
  assert.deepEqual(more.map((x) => x.key), ["waiting", "active", "leaving", "left"]);
  assert.equal(more.reduce((n, x) => n + x.rows.length, 0), 6, "everybody is in one list");
});

test("the line beside a name: when they were emailed, and what is worth looking at", () => {
  assert.deepEqual(stateLine(row("A"), TODAY), { text: "Emailed today", late: false });
  assert.deepEqual(stateLine(row("A", { emailed_at: at("2026-12-16") }), TODAY), { text: "Emailed yesterday", late: false });
  assert.deepEqual(stateLine(row("A", { emailed_at: at("2026-12-15") }), TODAY), { text: "Emailed 2 days ago", late: false });
  assert.deepEqual(stateLine(row("A", { emailed_at: at("2026-12-14") }), TODAY), { text: "Emailed 3 days ago", late: true });
  assert.deepEqual(stateLine(row("A", { emailed_at: null }), TODAY), { text: "Email not sent", late: true });
  assert.deepEqual(stateLine(row("A", { works_until: "2026-12-16" }), TODAY), { text: "Link ran out", late: true });
  assert.deepEqual(stateLine(row("A", { email: null, emailed_at: null }), TODAY), { text: "Link made by hand", late: false });
  assert.equal(stateLine(ROWS[2], TODAY).text, "Since 8 December");
  assert.equal(stateLine(ROWS[4], TODAY).text, "Last day 14 January 2027");
  assert.equal(stateLine(row("A", { state: "leaving", until: TODAY }), TODAY).text, "Last day is today");
  assert.equal(stateLine(row("A", { state: "left", until: "2026-12-01" }), TODAY).text, "Last day was 1 December");
  assert.equal(stateLine(row("A", { state: "left" }), TODAY).text, "Taken off the list");
});

test("who signs in is said only when it is another address", () => {
  assert.equal(signsInLine(row("Asha")), null);
  assert.equal(signsInLine(row("Asha", { signs_in_with: "ASHA@example.com" })), null);
  assert.equal(signsInLine(row("Asha", { signs_in_with: "other@example.com" })), "Signs in as other@example.com");
  assert.equal(signsInLine(row("Asha", { signs_in_with: "x1@privaterelay.appleid.com" })), "Signs in with Apple, address hidden");
  assert.equal(nameOf(row("A", { name: null })), "a@example.com"); assert.equal(nameOf(row("A", { name: " ", email: null })), "No name");
  assert.deepEqual(["paying", "free", null].map(kindWords), ["Paying", "Free", ""]);
});

test("the form says what is missing before anything is sent", () => {
  assert.equal(notReady("Asha Rao", "asha@example.com"), null);
  assert.equal(notReady("Asha Rao", "  Asha@Example.com "), null);
  assert.equal(notReady(" ", "asha@example.com"), "Type their name.");
  for (const bad of ["", "asha", "asha@example", "asha @example.com", "a@example.com, b@example.com", "Asha <asha@example.com>"]) assert.equal(notReady("Asha", bad), "That is not an email address.", bad);
  assert.match(notReady("a".repeat(81), "a@example.com"), /too long/);
});

test("every word the server can answer is said, and only a sent email is good news", () => {
  const who = { name: "Asha", email: "asha@example.com", until: "2027-01-14" };
  const words = ["sent", "not_sent", "waiting", "active", "leaving", "used", "gone", "no_email", "bad_name", "bad_email", "", "something new"];
  for (const w of words) assert.equal(answerWords(w, who, TODAY).good, w === "sent", w);
  assert.equal(answerWords("sent", who, TODAY).text, "Sent to asha@example.com. Asha stays under Waiting until they use their link.");
  assert.equal(answerWords("sent", { ...who, again: true }, TODAY).text, "Sent again to asha@example.com. It is the same link, good for 30 more days.");
  assert.match(answerWords("leaving", who, TODAY).text, /until 14 January 2027\. To keep them, press Change/);
  assert.equal(answerWords("something new", who, TODAY).text, answerWords("", who, TODAY).text);
  // the words the database and the function answer (METTracker 20261217_members_page.sql, member-welcome) all have their own sentence
  assert.equal(new Set(words.slice(0, 10).map((w) => answerWords(w, who, TODAY).text)).size, 10);
});

test("a last day, in words", () => {
  assert.equal(lastDayWords("set", "Asha", "2027-01-14", TODAY), "Asha keeps Pro and Horizon until 14 January 2027.");
  assert.equal(lastDayWords("set", "Asha", TODAY, TODAY), "Asha keeps Pro and Horizon until the end of today.");
  assert.equal(lastDayWords("off", "Asha", null, TODAY), "Asha has no last day now. Pro and Horizon stay on.");
  assert.match(lastDayWords("past", "Asha", "2026-12-01", TODAY), /Choose today or a later day/);
  assert.match(lastDayWords("", "Asha", null, TODAY), /did not go through/);
  assert.equal(dayWords("2026-12-08", TODAY), "8 December");
});

test("a page of its own: its own row in the left column and in Settings, both hidden until the reader is in Admin view", () => {
  assert.equal(SETTINGS_SECTIONS.find(([k]) => k === "skool")[1], "Skool community");
  assert.match(page, /<nav id="adminnav" aria-label="Admin" class="[^"]*\bhidden\b[^"]*">\s*<button type="button" id="skoolgo"/);
  // at the top of the column, under the switch and above the name: at its foot it could not be found
  const at = ['id="adminswitch"', 'id="adminnav"', 'id="peoplewrap"', 'id="tabbar"'].map((x) => page.indexOf(x));
  assert.ok(at.every((i) => i > 0) && at[0] < at[1] && at[1] < at[2] && at[2] < at[3], JSON.stringify(at));
  assert.match(page, /id="settingsskoolnav" class="mh-tab hidden" data-settings="skool"/);
  assert.match(page, /<section id="settings-skool" data-settings-section="skool"[^>]*class="hidden">/);
  // the rows are drawn only after the database has said this account is the reader, and go at once with the view
  assert.match(page, /skoolDoor\(false\);\s*if \(on\) void listReader\(supabase as any\)\.then\(\(yes\) => skoolDoor\(yes && isTeamSignal\.value\)\);/);
  assert.match(page, /\$\("skoolgo"\)\.addEventListener\("click", \(\) => openSettings\("skool"\)\)/);
  // it is not one of the team page's tabs, so it is not confused with the letter or the list
  assert.doesNotMatch(read("../src/my-health/views/TesterPanel.tsx"), /SkoolCommunity|members_list|tab\("members"/);
  assert.match(view, /return reader \? <Members sb=\{sb\} \/> :/);
});

test("the page never holds a member's link, and never writes the tables itself", () => {
  for (const src of [view, api]) { assert.doesNotMatch(src, /#join-|\bcode\b/); assert.doesNotMatch(src, /\.from\(/); }
  assert.match(api, /rpc\("members_list"\)/); assert.match(api, /rpc\("member_last_day", \{ p_place: place, p_day: day \}\)/); assert.match(api, /rpc\("member_remove", \{ p_id: id \}\)/);
  assert.match(api, /functions\/v1\/member-welcome/);
});

test("the picture the welcome email shows is on the website", () => {
  assert.ok(existsSync(new URL("../public/members/your-steps.png", import.meta.url)), "METTracker member-welcome/letter.ts STEPS_PATH");
});

test("the house voice: no exclamation mark and no em dash in the page's words", () => {
  const words = [...groupsOf([row("L", { state: "left" })]).flatMap((g) => [g.head, g.note])];
  for (const w of words) assert.doesNotMatch(w, /!|—|–/);
  assert.doesNotMatch(view.replace(/\/\*\*[\s\S]*?\*\//g, ""), /—|–/);
});
