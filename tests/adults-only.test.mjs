// Adults only (the founder, 4 December 2026: an age check of 18 and above). One source, src/data/age.ts; every door
// that takes an address or makes an account carries the box, the stored sentence carries the tick, the footer says
// who Verve is for. Read from the source. `npm test`.
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { MIN_AGE, ADULT_LINE, ADULT_CONFIRM, ADULT_REFUSAL, adultConsent } from "../src/data/age.ts";
import { LETTER_CONSENT } from "../src/data/letter.ts";
import { NEWSLETTER_CONSENT } from "../src/data/fitness-tiers.ts";
import { firstNumber } from "../src/data/first-number.ts";

const read = (p) => readFileSync(new URL(p, import.meta.url), "utf8");
const letter = read("../src/components/LetterBox.astro");
const sheet = read("../src/components/SheetBox.astro");
const page = read("../src/pages/my-health.astro");
const footer = read("../src/components/Footer.astro");

test("the words: 18, said once", () => {
  assert.equal(MIN_AGE, 18);
  assert.equal(ADULT_LINE, "Verve is for adults 18 and over.");
  assert.equal(ADULT_CONFIRM, "I am 18 or over.");
  assert.match(ADULT_REFUSAL, /^Verve is for adults 18 and over\./);
  assert.equal(adultConsent("We use your address."), "We use your address. I am 18 or over.");
});

test("the stored sentence stays inside the table's bounds (20 to 600 characters)", () => {
  for (const c of [LETTER_CONSENT, NEWSLETTER_CONSENT]) {
    const stored = adultConsent(c);
    assert.ok(stored.length >= 20 && stored.length <= 600, stored.length);
    assert.ok(stored.endsWith(ADULT_CONFIRM));
  }
});

test("the letter box: a box, a refusal before the save, the tick in the row", () => {
  assert.match(letter, /data-letter-adult/);
  assert.match(letter, /if \(!adult\.checked\) \{ say\(ADULT_REFUSAL\); adult\.focus\(\); return; \}/);
  assert.match(letter, /consent_text: adultConsent\(LETTER_CONSENT\)/);
  assert.ok(letter.indexOf("if (!adult.checked)") < letter.indexOf("button.disabled = true"), "refused before anything is disabled or saved");
});

test("the sheet box: the same, and the sheet stays behind the box", () => {
  assert.match(sheet, /id="sheetadult"/);
  assert.match(sheet, /if \(!adult\.checked\) \{ say\(ADULT_REFUSAL\); adult\.focus\(\); return; \}/);
  assert.match(sheet, /consent_text: adultConsent\(NEWSLETTER_CONSENT\)/);
  assert.ok(sheet.indexOf("if (!adult.checked)") < sheet.indexOf("finish()"), "no sheet without the tick");
});

test("create account: the box shows in sign-up mode only, and the tick travels with the account", () => {
  assert.match(page, /<label id="adultrow" class="hidden/);
  assert.match(page, /\$\("adultrow"\)\.classList\.toggle\("hidden", m !== "signup"\)/);
  assert.match(page, /if \(!adultTicked\(\)\) \{ msg\("authmsg", ADULT_REFUSAL, true\); \$\("adult"\)\.focus\(\); return; \}/);
  assert.match(page, /\.\.\.adultMetadata\(\)/);
  assert.match(page, /adult_confirmed_at: new Date\(\)\.toISOString\(\), adult_confirm_text: ADULT_CONFIRM/);
});

test("Apple and Google: the box before the door in sign-up mode, written on the return once", () => {
  const start = page.slice(page.indexOf("async function startProvider"), page.indexOf("signInWithOAuth"));
  assert.match(start, /if \(authMode === "signup"\)/);
  assert.match(start, /localStorage\.setItem\(PENDING_ADULT/);
  assert.match(page, /void confirmAdultIfPending\(session\.user\)/);
  const confirm = page.slice(page.indexOf("async function confirmAdultIfPending"), page.indexOf("function askForNewsletter"));
  assert.match(confirm, /if \(user\.user_metadata\?\.adult_confirmed_at\) return;/);
  assert.match(confirm, /updateUser\(\{ data: \{ adult_confirmed_at: at, adult_confirm_text: ADULT_CONFIRM \} \}\)/);
});

test("the footer says who Verve is for, on every page", () => {
  assert.match(footer, /data-adult-line>\{ADULT_LINE\}</);
});

test("the first-number form keeps the same floor from the same source", () => {
  const base = { test: "walk6", sex: "male", weightKg: 80, metres: 600 };
  assert.equal(firstNumber({ ...base, age: 17 }).reason, "Verve is for adults: 18 and over.");
  assert.equal(firstNumber({ ...base, age: 18 }).ok, true);
  assert.doesNotMatch(read("../src/data/first-number.ts"), /i\.age < 18/);
});
