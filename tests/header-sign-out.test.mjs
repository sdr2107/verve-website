// The header's Sign out on My health is off; Sign out stays in the account menu (29 November 2026).
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { HEADER_SIGN_OUT } from "../src/data/site.ts";

const page = readFileSync(new URL("../src/pages/my-health.astro", import.meta.url), "utf8");

test("the header's Sign out is switched off", () => {
  assert.equal(HEADER_SIGN_OUT, false);
});

test("the page shows the header's Sign out only through the switch", () => {
  assert.match(page, /showIf\("signout", HEADER_SIGN_OUT\)/);
  assert.doesNotMatch(page, /showIf\("signout", true\)/);
});

test("Sign out is still a row of the account menu", () => {
  assert.match(page, /data-acct="signout"/);
  assert.match(page, /k === "signout"\) void signOut\(\)/);
});
