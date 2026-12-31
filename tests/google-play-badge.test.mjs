// Google's badge in the footer (31 December 2026, the founder: "Build Google badge in downloads"). `npm test`.
//
// The badge is Google's own file, unchanged, and Google's rules for it are few: never redrawn or recoloured, as tall as
// the other store's badge beside it, clear space of a quarter of its height, and Google's line wherever it is shown.
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync, existsSync } from "node:fs";
import { PLAY_STORE_URL, PLAY_TRADEMARK_LINE } from "../src/data/site.ts";

const read = (p) => readFileSync(new URL("../src/" + p, import.meta.url), "utf8");
const BADGE = new URL("../src/assets/badges/google-play.svg", import.meta.url);

test("Google's badge is Google's file: a picture with nothing that runs and nothing fetched", () => {
  assert.ok(existsSync(BADGE), "the file is where the badge component looks for it");
  const svg = readFileSync(BADGE, "utf8");
  assert.match(svg, /<svg id="artwork"[^>]* viewBox="0 0 238\.96 70\.87"/, "the Digital badge, as Google exports it");
  assert.match(svg, /Generator: Adobe Illustrator/, "Google's export, not a redrawing");
  assert.ok(!/<script|\son[a-z]+=|href=|url\(|<image|<foreignObject|<use/i.test(svg), "no script, no handler, no link, nothing loaded from elsewhere");
  for (const colour of ["#4285f4", "#34a853", "#fbbc04", "#ea4335"]) assert.ok(svg.includes(colour), `${colour} is Google's own colour, untouched`);
});

test("both badges are drawn by one component at one height, with room between them", () => {
  const badge = read("components/StoreBadge.astro"), footer = read("components/Footer.astro");
  assert.match(badge, /<img src=\{official\} alt=\{WORDS\[store\]\} height="40" class="h-10 w-auto"/, "40 px tall, the width left to the artwork: neither badge is squeezed");
  assert.ok(!/<svg|<path/.test(badge), "the component draws no mark of its own");
  // a quarter of 40 px is 10 px of clear space; the row keeps 16 px across and 8 px of the link's own 44 px box above and below
  assert.match(footer, /<div class="flex flex-wrap items-center gap-x-4 gap-y-2">\s*<StoreBadge store="app-store"[^>]*\/>\s*\{PLAY_STORE_URL \? <StoreBadge store="google-play"/);
});

test("Google's line is in the footer whenever the Play link is", () => {
  assert.equal(PLAY_TRADEMARK_LINE, "Google Play and the Google Play logo are trademarks of Google LLC.");
  assert.ok(PLAY_STORE_URL, "the app is on Google Play");
  assert.match(read("components/Footer.astro"), /\{PLAY_STORE_URL \? <p data-footer-play-line>\{PLAY_TRADEMARK_LINE\}<\/p> : null\}/);
});
