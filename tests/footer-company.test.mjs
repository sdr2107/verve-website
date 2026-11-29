// The footer's company line is the name and a link; the details live on /company (29 November 2026).
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { COMPANY, COMPANY_PATH, FOOTER_COMPANY_IN_FULL } from "../src/data/site.ts";

const footer = readFileSync(new URL("../src/components/Footer.astro", import.meta.url), "utf8");
const page = readFileSync(new URL("../src/pages/company.astro", import.meta.url), "utf8");

test("the footer prints the short line by default", () => {
  assert.equal(FOOTER_COMPANY_IN_FULL, false);
  assert.equal(COMPANY_PATH, "/company");
  assert.match(footer, /FOOTER_COMPANY_IN_FULL \?/);
  assert.match(footer, /href=\{COMPANY_PATH\}[^>]*>Company details</);
});

test("the company page carries every detail, from the one source", () => {
  for (const k of ["name", "cin", "registeredOffice", "email"]) assert.match(page, new RegExp(`COMPANY\\.${k}`));
  assert.ok(COMPANY.cin.length > 0 && COMPANY.registeredOffice.length > 0 && COMPANY.email.includes("@"));
});
