// The Skool community page (17 December 2026): who is waiting, in, leaving or gone; the words for each; and that the
// page is a place of its own in Admin view, drawn for one account, with no member's link on it. `npm test`.
import { test } from "node:test";
import assert from "node:assert/strict";
import { existsSync, readFileSync } from "node:fs";
import { answerWords, dayWords, groupsOf, horizonLine, kindWords, lastDayWords, nameOf, notReady, shortDay, signsInLine, stateLine } from "../src/my-health/members/members.ts";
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
  assert.equal(lastDayWords("set", "Asha", "2027-01-14", TODAY), "Asha keeps Horizon until 14 January 2027.");
  assert.equal(lastDayWords("set", "Asha", TODAY, TODAY), "Asha keeps Horizon until the end of today.");
  assert.equal(lastDayWords("off", "Asha", null, TODAY), "Asha has no last day now. Horizon stays on.");
  assert.match(lastDayWords("past", "Asha", "2026-12-01", TODAY), /Choose today or a later day/);
  assert.match(lastDayWords("", "Asha", null, TODAY), /did not go through/);
  assert.equal(dayWords("2026-12-08", TODAY), "8 December");
});

test("a page of its own: the first row of Admin view, and not in Settings", () => {
  assert.equal(SETTINGS_SECTIONS.find(([k]) => k === "skool")[1], "Skool community");
  assert.match(page, /<nav id="adminnav" aria-label="Admin" class="[^"]*">\s*<button type="button" class="mh-tab" data-admin="skool">/);
  // at the top of the column, under the switch: at its foot it could not be found
  const at = ['id="adminswitch"', 'id="adminnav"', 'id="peoplewrap"', 'id="tabbar"'].map((x) => page.indexOf(x));
  assert.ok(at.every((i) => i > 0) && at[0] < at[1] && at[1] < at[2] && at[2] < at[3], JSON.stringify(at));
  assert.match(page, /<section id="settings-skool" data-settings-section="skool"[^>]*class="hidden">/);
  // it is a page apart from the letter, the list and the notes, so it is not confused with them
  assert.doesNotMatch(read("../src/my-health/views/TesterPanel.tsx"), /members_list|<Members/);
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

// ── a member's horizon (the founder, 29 December 2026: a record of who has started, for the day somebody cancels) ──

test("a member who is in: whether their horizon is started, on which day, and which week it is in", () => {
  const maya = ROWS[2];                                         // in since 8 December; today is the 17th
  const started = (starts_on, ends_on, on = "2026-12-09") => ({ Maya: { started_at: at(on), starts_on, ends_on } });
  // not started: the days since they used their link, worth a look from the third day
  assert.deepEqual(horizonLine(maya, {}, TODAY), { text: "Horizon not started · 9 days", late: true });
  assert.deepEqual(horizonLine({ ...maya, joined_at: at(TODAY) }, {}, TODAY), { text: "Horizon not started", late: false });
  assert.deepEqual(horizonLine({ ...maya, joined_at: at("2026-12-16") }, {}, TODAY), { text: "Horizon not started · 1 day", late: false });
  assert.deepEqual(horizonLine({ ...maya, joined_at: at("2026-12-15") }, {}, TODAY), { text: "Horizon not started · 2 days", late: false });
  assert.deepEqual(horizonLine({ ...maya, joined_at: at("2026-12-14") }, {}, TODAY), { text: "Horizon not started · 3 days", late: true });
  // started: the day Start was pressed, then the week, counted from the Monday week 1 begins
  assert.deepEqual(horizonLine(maya, started("2026-12-14", "2027-03-07"), TODAY), { text: "Horizon started 9 Dec · week 1 of 12", late: false });
  assert.equal(horizonLine(maya, started("2026-12-07", "2027-02-28"), TODAY).text, "Horizon started 9 Dec · week 2 of 12");
  assert.equal(horizonLine(maya, started("2026-12-07", "2027-02-28"), "2027-02-28").text, "Horizon started 9 Dec 2026 · week 12 of 12");
  // before its first Monday, and after its last day
  assert.equal(horizonLine(maya, started("2026-12-21", "2027-03-14"), TODAY).text, "Horizon started 9 Dec · week 1 begins 21 Dec");
  assert.equal(horizonLine(maya, started("2026-09-07", "2026-11-29", "2026-09-02"), TODAY).text, "Horizon started 2 Sep · ended 29 Nov");
  // a horizon of another length says its own number of weeks
  assert.equal(horizonLine(maya, started("2026-12-14", "2027-02-07"), TODAY).text, "Horizon started 9 Dec · week 1 of 8");
  assert.equal(shortDay("2027-01-13", "2027-01-20"), "13 Jan");
  // somebody leaving still has the line: it is the record wanted on the day they cancel
  assert.equal(horizonLine(ROWS[4], { Leela: { started_at: at("2026-12-02"), starts_on: "2026-12-07", ends_on: "2027-02-28" } }, TODAY).text, "Horizon started 2 Dec · week 2 of 12");
});

test("no line about a horizon where there is nothing to say, and none until the database has been read", () => {
  const maya = ROWS[2];
  assert.equal(horizonLine(maya, null, TODAY), null, "not read, or the database has no such function yet");
  assert.equal(horizonLine(ROWS[1], {}, TODAY), null, "waiting: the link is not used");
  assert.equal(horizonLine(row("Nia", { state: "left", until: "2026-12-01" }), {}, TODAY), null);
  assert.equal(horizonLine({ ...maya, id: null }, {}, TODAY), null, "put on the list by hand: no link to read it by");
});

test("the page reads the horizons beside the members, and a read that fails changes nothing", () => {
  assert.match(api, /export async function readMemberHorizons\(sb: SupabaseClient\): Promise<Record<string, MemberHorizon> \| null> \{\n\s+try \{\n\s+const \{ data, error \} = await sb\.rpc\("members_horizons"\);\n\s+if \(error \|\| !Array\.isArray\(data\)\) return null;/);
  assert.match(view, /const \[got, started\] = await Promise\.all\(\[readMembers\(sb\), readMemberHorizons\(sb\)\]\);/);
  assert.match(view, /if \(started\) setHorizons\(started\);/);
  assert.match(view, /horizon = horizonLine\(r, horizons, today\)/);
  assert.match(view, /\{horizon \? <div data-member-horizon class=\{`text-\[12\.5px\] \$\{horizon\.late \? "font-semibold text-caution" : "text-text-2"\}`\}>\{horizon\.text\}<\/div> : null\}/);
});

test("membership is Horizon: no word on the page says Pro", () => {
  const words = [...groupsOf([row("L", { state: "left" })]).flatMap((g) => [g.head, g.note]), lastDayWords("set", "Asha", "2027-01-14", TODAY), lastDayWords("off", "Asha", null, TODAY)];
  for (const w of words) assert.doesNotMatch(w, /\bPro\b/, w);
  assert.doesNotMatch(view.replace(/\/\*\*[\s\S]*?\*\//g, ""), /\bPro\b/);
});
