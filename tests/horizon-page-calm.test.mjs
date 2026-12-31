// The Horizon page without the letter's box, and the footer's row of pages that never leaves one link alone
// (31 December 2026). The founder: "get the first letter does not need to be on horizon page - take it out - the
// newsletter icon serves it well. Remove this too: Or start without leaving an address"; and of the footer's row,
// "Help spills over to the next row, tidy this". Read from the source. `npm test`.
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { FOOTER_LINKS, HORIZON_PAGE_LETTER, NEWSLETTER_PATH } from "../src/data/site.ts";

const read = (p) => readFileSync(new URL(p, import.meta.url), "utf8");
const horizon = read("../src/pages/horizon.astro");
const footer = read("../src/components/Footer.astro");

test("the letter's box and the line under it are switched off on the Horizon page, and nothing was deleted", () => {
  assert.equal(HORIZON_PAGE_LETTER, false);
  // both are still in the source, each behind the one switch
  assert.match(horizon, /\{HORIZON_PAGE_LETTER && <LetterBox questions="#questions" third=\{HORIZON_PUBLIC\} \/>\}/);
  assert.match(horizon, /\{HORIZON_PAGE_LETTER && <p [^>]*data-horizon-start-line>Or start without leaving an address:/);
  assert.equal((horizon.match(/<LetterBox /g) ?? []).length, 1, "the box is drawn in one place only");
  assert.equal((horizon.match(/Or start without leaving an address/g) ?? []).length, 1);
  // the page's script still runs with no box on the page
  assert.match(horizon, /if \(third\) third\.hidden = !yes;/);
  assert.match(horizon, /if \(box\) box\.dataset\.places = /);
});

test("the letter is still one press away: the footer of every page carries Newsletter", () => {
  assert.ok(FOOTER_LINKS.some((l) => l.label === "Newsletter" && l.href === NEWSLETTER_PATH));
});

test("the footer's row of pages wraps as balanced lines, so one link is never alone on a row", () => {
  const nav = footer.slice(footer.indexOf('aria-label="Pages"') - 200, footer.indexOf("</nav>"));
  assert.match(nav, /<nav class="-mx-2\.5 text-balance text-\[14px\] text-text-secondary lg:text-center" aria-label="Pages" data-footer-pages>/);
  assert.match(nav, /<a href=\{l\.href\} class="mx-2\.5 inline-flex min-h-9 items-center whitespace-nowrap /);
  assert.doesNotMatch(nav, /flex-wrap/, "a wrapping flex row is what left Help alone");
  // side by side from 1024 px; under that the three parts stack and the links have the whole width
  const row = footer.slice(footer.indexOf("<footer"), footer.indexOf("<nav "));
  assert.match(row, /<div class="flex flex-col gap-8 lg:flex-row lg:items-start lg:justify-between lg:gap-8">/);
  assert.doesNotMatch(row, /md:flex-row/, "at 768 px the middle column was 96 px wide and the links stood seven deep");
  assert.equal(FOOTER_LINKS.length, 7);
  assert.equal(FOOTER_LINKS.at(-1).label, "Help");
});
