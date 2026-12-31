// My health's header: the mark and the name only. The founder, 29 November 2026: "When i click on my health page -
// inside of it i still see how it works and science - let that stay on the main page - nothing on top of horizon
// page." Every other page keeps How it works, Science and the account entry.
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { MY_HEALTH_HEADER_PLAIN } from "../src/data/site.ts";

const header = readFileSync(new URL("../src/components/SiteHeader.astro", import.meta.url), "utf8");
const page = readFileSync(new URL("../src/pages/my-health.astro", import.meta.url), "utf8");
const markup = header.slice(header.indexOf("<header"), header.indexOf("</header>"));

test("the switch is on", () => {
  assert.equal(MY_HEALTH_HEADER_PLAIN, true);
});

test("My health asks for the plain header through the switch", () => {
  assert.match(page, /<SiteHeader current="my-health" bare=\{MY_HEALTH_HEADER_PLAIN\}>/);
});

test("bare leaves out the places on a desktop and on a phone, and the account entry", () => {
  assert.match(markup, /\{!bare && \(<nav class="hidden items-center gap-5 md:flex lg:gap-7" aria-label="Site">/);
  assert.match(markup, /\{!back && !bare && \(\s*<nav class="flex flex-wrap/);
  assert.match(markup, /\{!bare && \(<a\s+href=\{ACCOUNT_PATH\}\s+data-nav="signin"/);
  // and the button to the community, in the bar since 30 December 2026 (tests/horizon-on-landing.test.mjs)
  assert.match(markup, /\{!bare && HEADER_JOIN && \(\s*<a\s+href=\{COMMUNITY_URL\}/);
});

test("bare keeps the mark that leads home, and the extra slot", () => {
  const right = markup.indexOf('<div class="flex shrink-0 items-center gap-3 md:gap-5 lg:gap-7">');
  assert.ok(right > 0, "the right-hand group is there");
  const left = markup.slice(0, right);
  assert.match(left, /<a href="\/" class="flex min-h-11 shrink-0 items-center gap-2\.5" aria-label="Verve, home">/);
  assert.match(markup, /<slot name="extra" \/>/);
});

test("My health finds the account entry only with ?., so its absence breaks nothing", () => {
  assert.doesNotMatch(page, /signinLink\.classList/);
  assert.match(page, /signinLink\?\.classList\.remove\("hidden"\)/);
});
