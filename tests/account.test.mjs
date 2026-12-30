// The account in the page's words: the plan line, the trial's rules, "Keep it", the weekly switch. `npm test`.
import { test } from "node:test";
import assert from "node:assert/strict";
import {
  parsePlan, planLine, planRows, trialOffered, trialStartedLine, parseTrial, longDay,
  parseKeep, keepLine, keepRow, alreadyKept, keepCard, KEEP_METHOD, metsText,
  weeklyNote, MONDAY_EMAILS, isSettingsSection, SETTINGS_SECTIONS, ADMIN_SECTIONS, READER_SECTIONS, isAdminSection, settingsSectionOf,
} from "../src/my-health/account.ts";
import { WEB_TRIAL_OFFERED, PRO_VIA_THE_APP } from "../src/data/plans.ts";
import { readFileSync } from "node:fs";

const TODAY = new Date("2026-11-11T08:00:00Z");

test("the plan line says where Pro comes from, and reads Free when the server cannot say", () => {
  assert.equal(planLine(null, TODAY), "Free", "unknown reads as the page read before the server could answer");
  assert.equal(planLine(parsePlan({ error: "action must be start or checkin" }), TODAY), "Free", "an older function's 400 body is not a plan");
  assert.equal(planLine(parsePlan({ plan: "free", through: null, until: null, trial: { available: true, ends_at: null } }), TODAY), "Free");
  assert.equal(planLine(parsePlan({ plan: "pro", through: "app", until: null, trial: { available: false, ends_at: null } }), TODAY), "Pro · through the app");
  assert.equal(planLine(parsePlan({ plan: "pro", through: "vip", until: null, trial: { available: true, ends_at: null } }), TODAY), "Pro · on the VIP list");
  assert.equal(planLine(parsePlan({ plan: "pro", through: "trial", until: "2026-11-25T06:00:00Z", trial: { available: false, ends_at: "2026-11-25T06:00:00Z" } }), TODAY), "Pro · 14-day trial on the website, until 25 November");
  assert.equal(planLine(parsePlan({ plan: "pro", through: "web", until: "2027-01-01T00:00:00Z", trial: { available: false, ends_at: null } }), TODAY), "Pro · on the website");
  // a through on a free plan is ignored: the label never claims more than the plan
  assert.equal(parsePlan({ plan: "free", through: "app", trial: {} }).through, null);
  assert.equal(longDay("2027-01-03T00:00:00Z", TODAY), "3 January 2027", "another year is named");
});

// The founder, 29 December 2026, asked whether the website's "Start 14 days of Pro, no card" should go: "yes".
test("the website's own trial is not offered while its switch is off: no button, and Keep it starts nothing", () => {
  assert.equal(WEB_TRIAL_OFFERED, false);
  const free = parsePlan({ plan: "free", through: null, until: null, trial: { available: true, ends_at: null } });
  assert.equal(trialOffered(free), false, "the one account that was offered it");
  assert.equal(trialOffered(null), false);
  const src = (p) => readFileSync(new URL(`../${p}`, import.meta.url), "utf8");
  // the two places that ask: the button in Settings, and "Keep it"
  assert.match(src("src/my-health/views/Settings.tsx"), /\{trialOffered\(info\) && \(/);
  assert.match(src("src/pages/my-health.astro"), /const trial = trialOffered\(info\) \? await startWebTrial\(supabase as any\) : null;/);
  // the two public sentences that named it follow the same switch, and nothing is deleted
  assert.match(src("src/pages/index.astro"), /\{WEB_TRIAL_OFFERED \? `14 days of Pro on the website, no card\. \$\{priceLine\}` : PRO_VIA_THE_APP\}/);
  assert.match(src("src/components/FirstNumber.astro"), /a six-digit code arrives\.\{WEB_TRIAL_OFFERED && " 14 days of Pro on the website, no card\."\}/);
  assert.match(src("src/my-health/views/Settings.tsx"), /Start 14 days of Pro, no card/);
  assert.equal(PRO_VIA_THE_APP, "Pro bought in the Verve app works here too, on the same sign-in.");
  // a number kept with no trial: the card says only that
  assert.deepEqual(keepCard({ kept: true, mets: 8, trial: null, weekly: false }, TODAY), { title: "Your number is on your page.", lines: ["8.0 METs, on Fitness."], foot: null });
});

test("switched on, a trial is offered, and so started, only on Free with the trial unspent", () => {
  const free = parsePlan({ plan: "free", through: null, until: null, trial: { available: true, ends_at: null } });
  const used = parsePlan({ plan: "free", through: null, until: null, trial: { available: false, ends_at: "2026-10-01T00:00:00Z" } });
  const vip = parsePlan({ plan: "pro", through: "vip", until: null, trial: { available: true, ends_at: null } });
  const app = parsePlan({ plan: "pro", through: "app", until: null, trial: { available: true, ends_at: null } });
  assert.equal(trialOffered(free, true), true);
  assert.equal(trialOffered(used, true), false);
  assert.equal(trialOffered(vip, true), false, "someone on the VIP list would spend their one trial for nothing");
  assert.equal(trialOffered(app, true), false, "an app subscriber is Pro already");
  assert.equal(trialOffered(null, true), false, "the server cannot say: nothing is started");
  assert.equal(trialStartedLine("2026-11-25T06:00:00Z", TODAY), "Pro on the website until 25 November. Nothing free is taken away when it ends.");
  assert.deepEqual(parseTrial({ started: false, reason: "used", status: "trialing", ends_at: "2026-11-20T00:00:00Z" }), { started: false, reason: "used", ends_at: "2026-11-20T00:00:00Z" });
  assert.equal(parseTrial({ message: "function not found" }), null);
});

test("the plan's rows say where it is managed, and that there are no receipts while no till is open", () => {
  const app = planRows(parsePlan({ plan: "pro", through: "app", until: null, trial: { available: false, ends_at: null } }), TODAY);
  assert.match(app.renews.note, /App Store or Google Play/);
  assert.match(app.payment.note, /No card is held here/);
  const trial = planRows(parsePlan({ plan: "pro", through: "trial", until: "2026-11-25T06:00:00Z", trial: { available: false, ends_at: null } }), TODAY);
  assert.equal(trial.renews.value, "Does not renew");
  assert.match(trial.renews.note, /^Pro on the website until 25 November\./);
  assert.match(trial.payment.note, /No card was asked for/);
  const free = planRows(null, TODAY);
  assert.match(free.payment.note, /not open for payment/);
  assert.match(free.receipts, /^None yet\./);
});

const KEEP = { test: "walk6", distance_m: 600, age: 45, sex: "male", weight_kg: 80, mets: 8, vo2: 28.1, tier: "Below average", on: "2026-11-11", weekly: false };

test("Keep it: the number is read only when it is one the page can file", () => {
  const k = parseKeep(JSON.stringify(KEEP));
  assert.equal(k.mets, 8); assert.equal(k.weekly, false);
  assert.equal(keepLine(k), "Sign in to keep your number: 8.0 METs.");
  assert.equal(metsText(9.25), "9.3");
  assert.equal(parseKeep(null), null);
  assert.equal(parseKeep("not json"), null);
  assert.equal(parseKeep(JSON.stringify({ ...KEEP, test: "bike" })), null, "a test the page does not know");
  assert.equal(parseKeep(JSON.stringify({ ...KEEP, mets: 40 })), null, "a number nobody has");
  assert.equal(parseKeep(JSON.stringify({ ...KEEP, on: "11/11/2026" })), null, "a date it cannot file under");
  assert.equal(parseKeep(JSON.stringify({ ...KEEP, weekly: "yes" })).weekly, false, "the weekly email is asked for only by a literal true");
  assert.equal(parseKeep(JSON.stringify({ ...KEEP, weekly: true })).weekly, true);
});

test("Keep it: the row carries the method exactly as the server reads it, and is written once", () => {
  const k = parseKeep(JSON.stringify(KEEP));
  const row = keepRow(k, { userId: "u1", personId: "p1" });
  assert.deepEqual(row, { user_id: "u1", person_id: "p1", measured_on: "2026-11-11", met_capacity: 8, vo2max: 28.1, method: "six-minute walk", source: "website" });
  assert.equal(KEEP_METHOD.run12, "twelve-minute run");
  assert.equal(alreadyKept(k, []), false);
  assert.equal(alreadyKept(k, [{ measured_on: "2026-11-11", method: "twelve-minute run" }]), false, "another test on the same day is another number");
  assert.equal(alreadyKept(k, [{ measured_on: "2026-11-11", method: "six-minute walk" }]), true);
});

test("Keep it: the card says only what happened", () => {
  const started = keepCard({ kept: true, mets: 8, trial: { started: true, ends_at: "2026-11-25T06:00:00Z" }, weekly: false }, TODAY);
  assert.equal(started.title, "14 days of Pro on the website. No card.");
  assert.equal(started.lines[0], "Your number is on your page: 8.0 METs.");
  assert.equal(started.lines.length, 3);
  assert.match(started.foot, /^Pro on the website until 25 November\./);
  assert.match(started.foot, /nothing free is taken away/);
  const withWeek = keepCard({ kept: true, mets: 8, trial: { started: true, ends_at: "2026-11-25T06:00:00Z" }, weekly: true }, TODAY);
  assert.equal(withWeek.lines.at(-1), "Your week arrives by email on Mondays.");
  // the trial was used before, or the server could not be asked: no trial is claimed
  for (const trial of [{ started: false, reason: "used", ends_at: null }, null]) {
    const plain = keepCard({ kept: true, mets: 8, trial, weekly: false }, TODAY);
    assert.equal(plain.title, "Your number is on your page.");
    assert.equal(plain.foot, null);
    assert.ok(!plain.lines.join(" ").includes("Pro"));
  }
  assert.equal(keepCard({ kept: false, mets: 8, trial: null, weekly: false }, TODAY), null, "nothing was kept: no card");
});

test("the weekly email's switch has three states; it goes every Monday whether or not the app was opened, and the check-in's own rule is said once", () => {
  assert.equal(weeklyNote({ state: "off", timezone: null }, TODAY), "Off unless you turn it on.");
  assert.equal(weeklyNote({ state: "unavailable", timezone: null }, TODAY), "Not switched on for this account yet.");
  assert.equal(weeklyNote({ state: "on", timezone: "Asia/Dubai", since: "2026-11-11T05:00:00Z" }, TODAY), "On since 11 November. Every Monday morning, with the figures from the app's last sync.");
  assert.equal(weeklyNote({ state: "on", timezone: null }, TODAY), "On. Every Monday morning, with the figures from the app's last sync.");
  assert.equal(/once the app has synced the week\.$/.test(weeklyNote({ state: "on", timezone: null }, TODAY)), false, "Your week no longer waits for the app");
  // one email a week, on Monday (27 November 2026): nothing is promised a second email
  assert.match(MONDAY_EMAILS, /^Horizon emails once a week, on Monday\./);
  assert.match(MONDAY_EMAILS, /With Your week on, that is the email/);
  assert.match(MONDAY_EMAILS, /With Your week off, a horizon's own switch sends its Monday check-in instead/);
  assert.match(MONDAY_EMAILS, /are kept on your page; Your week names them the Monday after\.$/);
  assert.equal(/its own email|follows/.test(MONDAY_EMAILS), false, "a late check-in, a month's read and the whole road no longer have an email of their own");
});

test("Settings has its sections, Admin view has its own, and each knows its own link", () => {
  assert.deepEqual(SETTINGS_SECTIONS.map(([k]) => k), ["profile", "plan", "email", "sharing", "devices", "data", "appearance", "offer", "skool", "answers", "letter", "list", "notes", "testing"]);
  assert.equal(isSettingsSection("plan"), true);
  assert.equal(isSettingsSection("billing"), false);
  // Admin view's pages are the last six, in the order its left column draws them, and none of them is one of Settings'
  assert.deepEqual([...ADMIN_SECTIONS], ["skool", "answers", "letter", "list", "notes", "testing"]);
  for (const k of ["profile", "plan", "email", "sharing", "devices", "data", "appearance", "offer"]) assert.equal(isAdminSection(k), false, k);
  for (const k of ADMIN_SECTIONS) assert.equal(isAdminSection(k), true, k);
  // the ones that hold people's addresses are the reader's alone
  assert.deepEqual([...READER_SECTIONS], ["skool", "letter", "list"]);
  // an address kept from before 17 December 2026, and one nobody knows
  assert.equal(settingsSectionOf("team"), "list"); assert.equal(settingsSectionOf("skool"), "skool"); assert.equal(settingsSectionOf("billing"), "profile");
});

test("a member of the community: the line carries no date, and the rows say it is paid for and cancelled on Skool", () => {
  const today = new Date("2026-11-25T08:00:00Z");
  // the server's word for the list is still "founding"
  const info = parsePlan({ plan: "pro", through: "founding", until: "2027-02-23T12:00:00Z", trial: { available: true, ends_at: null } });
  assert.equal(info.through, "founding");
  // the same words whatever the last day is: far off, in this year, or not given
  for (const until of ["2027-02-23T12:00:00Z", "2036-12-09T12:00:00Z", "2026-12-20T12:00:00Z", null]) {
    assert.equal(planLine({ ...info, until }, today), "Horizon · community member", String(until));
    assert.deepEqual(planRows({ ...info, until }, today), {
      renews: { value: "On Skool", note: "Horizon comes with your membership of the community. You pay and cancel on Skool. Pro in the app is separate: you buy and cancel it in the app's store." },
      payment: { value: "—", note: "Paid on Skool. No card is held here." },
      receipts: "Your receipts are on Skool. None are kept here.",
    }, String(until));
  }
  // nothing of the first offer is left in what a member reads here: no "founding", no free weeks, no date
  const read = [planLine(info, today), ...Object.values(planRows(info, today)).map((r) => (typeof r === "string" ? r : `${r.value} ${r.note}`))].join(" ");
  assert.doesNotMatch(read, /founding|free weeks|Given by Verve|Does not renew|until|20\d\d|February|\bmet\b/i);
});
