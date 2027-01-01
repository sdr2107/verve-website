// The Skool community page (17 December 2026): who is waiting, in, leaving or gone; the words for each; and that the
// page is a place of its own in Admin view, drawn for one account, with no member's link on it. `npm test`.
import { test } from "node:test";
import assert from "node:assert/strict";
import { existsSync, readFileSync } from "node:fs";
import { answerWords, dayTime, dayWords, firstMondayOf, groupsOf, kindWords, lastDayWords, memberSteps, nameOf, notReady, shortDay, signsInLine, stateLine, weekBar, weekDay } from "../src/my-health/members/members.ts";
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

// ── a member's section (the founder, 1 January 2027: each member a section, "when she has signed in - when she
// started horizon ... her start and end date of horizon"; before it, 29 December 2026: a record of who has started) ──

const step = (steps, key) => { const { head, when, tone } = steps.find((x) => x.key === key); return [head, when, tone]; };

test("the days are written one way: a day, a day with its weekday, a moment", () => {
  assert.equal(shortDay("2027-01-13", "2027-01-20"), "13 Jan");
  assert.equal(shortDay("2027-01-13", "2026-12-20"), "13 Jan 2027", "another year is named");
  assert.equal(weekDay("2027-03-28", "2027-01-01"), "Sun 28 Mar");
  assert.equal(weekDay("2027-01-04", "2027-01-01"), "Mon 4 Jan");
  assert.equal(dayTime(new Date("2026-12-12T18:20:00").toISOString(), TODAY), "12 Dec · 18:20");
  assert.equal(dayTime(new Date("2026-12-12T09:05:00").toISOString(), TODAY), "12 Dec · 09:05");
});

test("week 1 begins on the first Monday on or after the day a horizon was set", () => {
  assert.equal(firstMondayOf("2027-01-01"), "2027-01-04", "set on a Friday");
  assert.equal(firstMondayOf("2027-01-03"), "2027-01-04", "set on a Sunday");
  assert.equal(firstMondayOf("2026-12-14"), "2026-12-14", "set on a Monday: that day");
  assert.equal(firstMondayOf("2026-12-15"), "2026-12-21", "set on a Tuesday");
});

test("a member who is waiting: the email's moment, then how long the link has gone unused", () => {
  const asha = memberSteps(ROWS[1], {}, TODAY);
  assert.deepEqual(asha.map((x) => x.key), ["email", "link", "horizon", "end"]);
  assert.deepEqual(step(asha, "email"), ["Welcome email sent", "17 Dec · 12:00", "done"]);
  assert.deepEqual(step(asha, "link"), ["Link used", "Not yet", "todo"]);
  assert.deepEqual(step(asha, "horizon"), ["Horizon started", "Not yet", "todo"]);
  assert.deepEqual(step(asha, "end"), ["Week 12 ends", "Not set", "todo"]);
  // worth a look from the third day
  assert.deepEqual(step(memberSteps(row("A", { emailed_at: at("2026-12-16") }), {}, TODAY), "link"), ["Link used", "Not yet · 1 day", "todo"]);
  assert.deepEqual(step(memberSteps(row("A", { emailed_at: at("2026-12-15") }), {}, TODAY), "link"), ["Link used", "Not yet · 2 days", "todo"]);
  assert.deepEqual(step(memberSteps(ROWS[0], {}, TODAY), "link"), ["Link used", "Not yet · 4 days", "late"]);
  assert.deepEqual(step(memberSteps(row("A", { works_until: "2026-12-16" }), {}, TODAY), "link"), ["Link used", "The link ran out", "late"]);
  // an email that did not go, and a link made by hand (no email of ours, so nobody is late for it)
  assert.deepEqual(step(memberSteps(row("A", { emailed_at: null }), {}, TODAY), "email"), ["Welcome email", "Not sent", "late"]);
  const hand = memberSteps(row("A", { email: null, emailed_at: null, made_at: at("2026-12-01") }), {}, TODAY);
  assert.deepEqual(step(hand, "email"), ["Link made by hand", "1 Dec · 12:00", "done"]);
  assert.deepEqual(step(hand, "link"), ["Link used", "Not yet · 16 days", "todo"]);
});

test("a member who is in: when the link was used, when Start was pressed, and the day week 12 ends", () => {
  const maya = ROWS[2];                                         // in since 8 December; today is the 17th
  // set on Wednesday 9 December: week 1 begins Monday the 14th, week 12 ends Sunday 7 March
  const started = { Maya: { started_at: at("2026-12-09"), starts_on: "2026-12-09", ends_on: "2027-03-07" } };
  const steps = memberSteps(maya, started, TODAY);
  assert.deepEqual(step(steps, "link"), ["Link used", "8 Dec · 12:00", "done"]);
  assert.deepEqual(step(steps, "horizon"), ["Horizon started", "9 Dec · 12:00", "done"]);
  assert.deepEqual(step(steps, "end"), ["Week 12 ends", "Sun 7 Mar 2027", "todo"]);
  assert.ok(steps.every((x) => x.figure), "a day or a moment is a figure");
  // not started: the days since they used their link, worth a look from the third day
  assert.deepEqual(step(memberSteps(maya, {}, TODAY), "horizon"), ["Horizon started", "Not yet · 9 days", "late"]);
  assert.deepEqual(step(memberSteps({ ...maya, joined_at: at(TODAY) }, {}, TODAY), "horizon"), ["Horizon started", "Not yet", "todo"]);
  assert.deepEqual(step(memberSteps({ ...maya, joined_at: at("2026-12-15") }, {}, TODAY), "horizon"), ["Horizon started", "Not yet · 2 days", "todo"]);
  assert.deepEqual(step(memberSteps({ ...maya, joined_at: at("2026-12-14") }, {}, TODAY), "horizon"), ["Horizon started", "Not yet · 3 days", "late"]);
  assert.deepEqual(step(memberSteps(maya, {}, TODAY), "end"), ["Week 12 ends", "Not set", "todo"]);
  // the horizons could not be read: the step says so and claims nothing
  assert.deepEqual(step(memberSteps(maya, null, TODAY), "horizon"), ["Horizon started", "Not read yet", "todo"]);
  // after its last day, and a horizon of another length
  assert.deepEqual(step(memberSteps(maya, started, "2027-03-08"), "end"), ["Week 12 ended", "Sun 7 Mar", "done"]);
  assert.deepEqual(step(memberSteps(maya, { Maya: { started_at: at("2026-12-09"), starts_on: "2026-12-14", ends_on: "2027-02-07" } }, TODAY), "end"), ["Week 8 ends", "Sun 7 Feb 2027", "todo"]);
  // put on the list by hand: no link, so no steps (the page says their one line)
  assert.equal(memberSteps({ ...maya, id: null }, started, TODAY), null);
});

test("a member who is leaving or gone: the last step is their last day", () => {
  const h = { Leela: { started_at: at("2026-12-02"), starts_on: "2026-12-02", ends_on: "2027-02-28" } };
  assert.deepEqual(step(memberSteps(ROWS[4], h, TODAY), "end"), ["Last day", "Thu 14 Jan 2027", "late"]);
  assert.deepEqual(step(memberSteps(ROWS[4], h, TODAY), "horizon"), ["Horizon started", "2 Dec · 12:00", "done"], "the record wanted on the day they cancel");
  assert.deepEqual(step(memberSteps(row("Leela", { state: "leaving", joined_at: at("2026-12-01"), until: TODAY }), h, TODAY), "end"), ["Last day", "Today", "late"]);
  const gone = row("Nia", { state: "left", joined_at: at("2026-11-01"), until: "2026-12-01" });
  assert.deepEqual(step(memberSteps(gone, {}, TODAY), "end"), ["Last day was", "Tue 1 Dec", "done"]);
  assert.equal(step(memberSteps(gone, {}, TODAY), "horizon")[2], "todo", "nobody who has left is worth a look for a horizon not started");
});

test("the weeks as a bar: one block a week, counted from the Monday week 1 begins", () => {
  const maya = ROWS[2];
  const of = (starts_on, ends_on, today, r = maya) => weekBar(r, { [r.id]: { started_at: at(starts_on), starts_on, ends_on } }, today);
  // set on Wednesday 9 December: on the 17th it is in week 1, which began on Monday the 14th
  const one = of("2026-12-09", "2027-03-07", TODAY);
  assert.equal(one.head, "Week 1 of 12"); assert.equal(one.note, "11 weeks and 3 days left");
  assert.deepEqual(one.blocks, ["now", ...Array(11).fill("todo")]);
  assert.deepEqual(one.from, { label: "Week 1 began", day: "Mon 14 Dec" });
  assert.deepEqual(one.to, { label: "Week 12 ends", day: "Sun 7 Mar 2027" });
  const three = of("2026-12-09", "2027-03-07", "2026-12-29");
  assert.equal(three.head, "Week 3 of 12"); assert.deepEqual(three.blocks.slice(0, 4), ["done", "done", "now", "todo"]);
  // set on a Friday: the days to the Sunday are before week 1, and no block is lit
  const before = of("2027-01-01", "2027-03-28", "2027-01-01");
  assert.equal(before.head, "Before week 1"); assert.equal(before.note, "Week 1 begins in 3 days");
  assert.deepEqual(before.blocks, Array(12).fill("todo"));
  assert.deepEqual(before.from, { label: "Week 1 begins", day: "Mon 4 Jan" });
  assert.deepEqual(before.to, { label: "Week 12 ends", day: "Sun 28 Mar" });
  assert.equal(of("2027-01-01", "2027-03-28", "2027-01-03").note, "Week 1 begins tomorrow");
  assert.equal(of("2027-01-01", "2027-03-28", "2027-01-04").head, "Week 1 of 12", "the Monday itself is week 1");
  // the last week, the last day, and the day after
  assert.equal(of("2027-01-01", "2027-03-28", "2027-03-22").note, "6 days left");
  const last = of("2027-01-01", "2027-03-28", "2027-03-28");
  assert.equal(last.head, "Week 12 of 12"); assert.equal(last.note, "The last day is today");
  assert.deepEqual(last.blocks, [...Array(11).fill("done"), "now"]);
  const over = of("2027-01-01", "2027-03-28", "2027-03-29");
  assert.equal(over.head, "The 12 weeks are done"); assert.equal(over.note, "Ended Sun 28 Mar");
  assert.deepEqual(over.blocks, Array(12).fill("done")); assert.equal(over.to.label, "Week 12 ended");
  // a horizon of another length has its own number of blocks
  const eight = of("2026-12-14", "2027-02-07", TODAY);
  assert.equal(eight.head, "Week 1 of 8"); assert.equal(eight.blocks.length, 8); assert.equal(eight.to.label, "Week 8 ends");
});

test("a last day before the horizon's own: the weeks after it are drawn as cut", () => {
  // set on Monday 2 November, so week 12 would end on Sunday 24 January; the last day is Thursday 14 January, in week 11
  const leela = row("Leela", { state: "leaving", joined_at: at("2026-10-30"), until: "2027-01-14", place: "leela@example.com" });
  const bar = weekBar(leela, { Leela: { started_at: at("2026-10-31"), starts_on: "2026-11-02", ends_on: "2027-01-24" } }, "2026-12-31");
  assert.equal(bar.head, "Week 9 of 12"); assert.equal(bar.note, "Stops on 14 January 2027, in week 11");
  assert.deepEqual(bar.blocks, [...Array(8).fill("done"), "now", "todo", "todo", "cut"]);
  assert.deepEqual(bar.to, { label: "Week 12 would end", day: "Sun 24 Jan 2027" });
  // a last day after the horizon's own changes nothing on the bar
  const later = weekBar({ ...leela, until: "2027-02-14" }, { Leela: { started_at: at("2026-10-31"), starts_on: "2026-11-02", ends_on: "2027-01-24" } }, "2026-12-31");
  assert.equal(later.to.label, "Week 12 ends"); assert.ok(!later.blocks.includes("cut"));
});

test("no bar where there is no horizon to draw, and none until the database has been read", () => {
  const maya = ROWS[2], h = { Maya: { started_at: at("2026-12-09"), starts_on: "2026-12-09", ends_on: "2027-03-07" } };
  assert.equal(weekBar(maya, null, TODAY), null, "not read, or the database has no such function yet");
  assert.equal(weekBar(maya, {}, TODAY), null, "not started");
  assert.equal(weekBar(ROWS[1], {}, TODAY), null, "waiting: the link is not used");
  assert.equal(weekBar(row("Nia", { state: "left", until: "2026-12-01" }), { Nia: h.Maya }, TODAY), null);
  assert.equal(weekBar({ ...maya, id: null }, h, TODAY), null, "put on the list by hand: no link to read it by");
});

test("the page reads the horizons beside the members, and a read that fails changes nothing", () => {
  assert.match(api, /export async function readMemberHorizons\(sb: SupabaseClient\): Promise<Record<string, MemberHorizon> \| null> \{\n\s+try \{\n\s+const \{ data, error \} = await sb\.rpc\("members_horizons"\);\n\s+if \(error \|\| !Array\.isArray\(data\)\) return null;/);
  assert.match(view, /const \[got, started\] = await Promise\.all\(\[readMembers\(sb\), readMemberHorizons\(sb\)\]\);/);
  assert.match(view, /if \(started\) setHorizons\(started\);/);
});

test("each member is a section: the steps and the weeks are drawn from the rules, not worked out on the page", () => {
  assert.match(view, /const steps = memberSteps\(r, horizons, today\), bar = weekBar\(r, horizons, today\), line = steps \? null : stateLine\(r, today\);/);
  assert.match(view, /\{steps \? <Steps steps=\{steps\} \/> : null\}\n\s+\{bar \? <Weeks bar=\{bar\} \/> : null\}/);
  assert.match(view, /<li class="[^"]*rounded-\[14px\] border border-border bg-card[^"]*" data-member=\{r\.state\}>/, "a card of its own for each member");
  // the page does no sums with days: no week is counted in the view
  assert.doesNotMatch(view.replace(/\/\*\*[\s\S]*?\*\//g, ""), /daysBetween|starts_on|ends_on|addDays/);
  // amber and green are never the only sign: a reader of the screen is told in words
  assert.match(view, /<span class="sr-only">\{st\.tone === "done" \? "Done: " : st\.tone === "late" \? "Worth a look: " : ""\}<\/span>/);
});

test("membership is Horizon: no word on the page says Pro", () => {
  const words = [...groupsOf([row("L", { state: "left" })]).flatMap((g) => [g.head, g.note]), lastDayWords("set", "Asha", "2027-01-14", TODAY), lastDayWords("off", "Asha", null, TODAY)];
  for (const w of words) assert.doesNotMatch(w, /\bPro\b/, w);
  assert.doesNotMatch(view.replace(/\/\*\*[\s\S]*?\*\//g, ""), /\bPro\b/);
});
