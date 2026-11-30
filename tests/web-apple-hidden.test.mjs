// "Better to hide Apple login from member website." (the founder, 30 November 2026). The switch hides the button and
// the offer to add Apple; nothing is taken from an account that already opens only with Apple. `npm test`.
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { WEB_APPLE_SIGN_IN } from "../src/data/site.ts";

const read = (p) => readFileSync(new URL(p, import.meta.url), "utf8");

test("the Apple button is off on My health's sign-in card, behind one switch", () => {
  assert.equal(WEB_APPLE_SIGN_IN, false);
  const page = read("../src/pages/my-health.astro");
  assert.match(page, /\{WEB_APPLE_SIGN_IN && \(<button type="button" id="apple" data-provider="apple"/);
  // Google stands alone, full width, while Apple is off
  assert.match(page, /<div id="oauth" class=\{`mt-4 grid gap-2\.5 \$\{WEB_APPLE_SIGN_IN \? "sm:grid-cols-2" : ""\}`\}>/);
  // the note under the code no longer sends anyone to a button that is not there
  assert.match(page, /: "A code you can type on any device, so a code read on your phone signs you in on your Mac\. A Gmail address works with either the Google button or the code\."/);
});

test("an account that opens only with Apple still gets in", () => {
  const page = read("../src/pages/my-health.astro");
  // the address that starts Apple's page directly is untouched
  assert.match(page, /if \(start === "apple" \|\| start === "google"\) startProvider\(start\);/);
  // a browser that last came in with Apple is offered Apple in the line that says so
  assert.match(page, /if \(d === "apple" && !WEB_APPLE_SIGN_IN\) \{/);
  assert.match(page, /go\.addEventListener\("click", \(\) => startProvider\("apple"\)\);/);
});

test("Profile › Sign-in methods shows an Apple door an account has, and offers none", () => {
  const view = read("../src/my-health/views/SignInMethods.tsx");
  assert.match(view, /const doors = doorsOf\(user\)\.filter\(\(d\) => WEB_APPLE_SIGN_IN \|\| d\.door !== "apple" \|\| d\.has\);/);
});
