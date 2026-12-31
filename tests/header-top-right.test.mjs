// The header on every page: the mark and the name on the left; How it works, Science and the account entry together
// at the top right. "Get the app" left the bar and stays in the footer. The founder, 29 November 2026: "How it works,
// science and my health can all move to the top right corner of the page. Get the app can go from here as it is there
// at the bottom of the page."
// From 30 December 2026 the group is closer set between 768 and 1024 px, where it also holds Horizon and the button
// to the community (tests/horizon-on-landing.test.mjs).
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { HEADER_GET_APP, NAV } from "../src/data/site.ts";

const header = readFileSync(new URL("../src/components/SiteHeader.astro", import.meta.url), "utf8");
const footer = readFileSync(new URL("../src/components/Footer.astro", import.meta.url), "utf8");
const page = readFileSync(new URL("../src/pages/my-health.astro", import.meta.url), "utf8");
const markup = header.slice(header.indexOf("<header"), header.indexOf("</header>"));

test("the header's Get the app is switched off, and the footer still has it", () => {
  assert.equal(HEADER_GET_APP, false);
  assert.match(footer, />Get the app<\/h2>/);
});

test("Get the app is drawn in the header only through the switch", () => {
  assert.match(markup, /\{HEADER_GET_APP && \(\s*<a\s+href=\{GET_APP_PATH\}/);
  assert.equal((markup.match(/data-nav="app"/g) ?? []).length, 1);
});

test("How it works, Science and the account entry sit in one group at the right", () => {
  const at = markup.indexOf('<div class="flex shrink-0 items-center gap-3 md:gap-5 lg:gap-7">');
  assert.ok(at > 0, "the right-hand group is there");
  const right = markup.slice(at);
  const nav = right.indexOf('<nav class="hidden items-center gap-5 md:flex lg:gap-7" aria-label="Site">');
  const account = right.indexOf('data-nav="signin"');
  assert.ok(nav >= 0 && account > nav, "the places come first, then the account entry");
  // the name's side holds the mark and the breadcrumb, and no nav
  const left = markup.slice(0, at);
  assert.doesNotMatch(left, /aria-label="Site"/);
  assert.deepEqual(NAV.slice(0, 2).map((l) => l.label), ["How it works", "Science"]);
});

test("on a phone the places stay in a row under the name", () => {
  assert.match(markup, /<nav class="flex flex-wrap items-center gap-x-6 gap-y-1 pb-2\.5 md:hidden" aria-label="Site">/);
});

test("My health keeps the account entry at the top right when signed in, and asks for the app button only with ?.", () => {
  assert.match(page, /appLink\?\.classList\.add\("hidden"\); signinLink\?\.classList\.remove\("hidden"\);/);
  assert.doesNotMatch(page, /appLink\.classList/);
});
