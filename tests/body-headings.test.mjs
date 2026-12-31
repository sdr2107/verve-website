// Body's list under six headings (canvas "Verve · My health, Horizon first", boards 01 and 02; the founder, 31 December
// 2026: "can we tidy it up under appropriate headings?", then "Board 1 - under headings closed"). Every figure here is
// made up. `npm test`.
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { BODY_HEADINGS, BODY_FOLDED, BODY_PAGE_KEYS, bodyPageOf, headingOf, headingTitle, foldedInto, isAppPage, bodyListCounts } from "../src/my-health/derive/bodyHeadings.ts";
import { REPORT_SECTIONS, REPORT_SECTION_KEYS } from "../src/my-health/derive/reportSections.ts";

const read = (p) => readFileSync(new URL(p, import.meta.url), "utf8");
const APP = ["metabolic", "heart", "muscle"];

test("six headings, by what a marker is about, and twelve pages under them", () => {
  assert.deepEqual(BODY_HEADINGS.map((h) => [h.title, [...h.sections]]), [
    ["Heart and metabolism", ["metabolic", "heart"]],
    ["Muscle and strength", ["muscle"]],
    ["Blood", ["blood", "vitamins", "inflammation"]],
    ["Liver and kidney", ["liver", "kidney", "urine"]],
    ["Hormones", ["thyroid", "hormones"]],
    ["Everything else", ["other"]],
  ]);
  assert.equal(BODY_PAGE_KEYS.length, 12);
  assert.equal(new Set(BODY_PAGE_KEYS).size, 12, "no page sits under two headings");
  assert.equal(new Set(BODY_HEADINGS.map((h) => h.key)).size, 6);
  for (const h of BODY_HEADINGS) assert.match(h.key, /^[a-z-]+$/, "a key is safe in an id");
  for (const t of BODY_HEADINGS.map((h) => h.title)) assert.ok(!/[—–!]/.test(t), t);
});

test("nothing leaves the page: every section a report can fill is a page or folds into one of the app's", () => {
  assert.deepEqual(BODY_FOLDED, { "metabolic-more": "metabolic", lipids: "heart", "heart-more": "heart", "muscle-more": "muscle" });
  for (const k of REPORT_SECTION_KEYS) assert.ok(BODY_PAGE_KEYS.includes(k) !== (k in BODY_FOLDED), `${k} is a page or is folded, never both and never neither`);
  for (const k of APP) { assert.ok(BODY_PAGE_KEYS.includes(k)); assert.ok(isAppPage(k)); }
  assert.ok(!isAppPage("blood"));
  assert.deepEqual(foldedInto("heart"), ["lipids", "heart-more"]);
  assert.deepEqual(foldedInto("metabolic"), ["metabolic-more"]);
  assert.deepEqual(foldedInto("muscle"), ["muscle-more"]);
  assert.deepEqual(foldedInto("blood"), []);
  assert.equal(bodyPageOf("lipids"), "heart"); assert.equal(bodyPageOf("thyroid"), "thyroid");
});

test("a section's heading, and a folded section's: the heading of the page it folded into", () => {
  assert.equal(headingOf("heart"), "heart-metabolism"); assert.equal(headingOf("lipids"), "heart-metabolism");
  assert.equal(headingOf("muscle-more"), "muscle-strength"); assert.equal(headingOf("urine"), "liver-kidney");
  assert.equal(headingOf("hormones"), "hormones"); assert.equal(headingOf("other"), "else");
  assert.equal(headingOf("all"), null); assert.equal(headingOf("fitness"), null);
  assert.equal(headingTitle("blood"), "Blood"); assert.equal(headingTitle(null), "");
  assert.equal(REPORT_SECTIONS.find((s) => s.key === "hormones").title, "Other hormones", "it sits beside Thyroid under Hormones");
});

test("the figures in the list: what is on file, a heading the sum of its pages", () => {
  const n = bodyListCounts({ metabolic: 5, heart: 4, muscle: 0 }, { blood: 24, liver: 11, thyroid: 4, lipids: 4, "heart-more": 2, "metabolic-more": 2, "muscle-more": 1 });
  assert.deepEqual(n.sections, { metabolic: 7, heart: 10, muscle: 1, blood: 24, vitamins: 0, inflammation: 0, liver: 11, kidney: 0, urine: 0, thyroid: 4, hormones: 0, other: 0 });
  assert.deepEqual(n.headings, { "heart-metabolism": 17, "muscle-strength": 1, blood: 24, "liver-kidney": 11, hormones: 4, else: 0 });
  // the app's three are always listed; a report's page only with a marker
  assert.deepEqual(n.listed, ["metabolic", "heart", "muscle", "blood", "liver", "thyroid"]);
  const none = bodyListCounts({}, {});
  assert.deepEqual(none.listed, APP, "with nothing on file the list is the app's three");
  assert.ok(Object.values(none.headings).every((v) => v === 0));
});

test("the side list: six headings in the markup, closed, each with its pages under it", () => {
  const page = read("../src/pages/my-health.astro");
  const block = page.slice(page.indexOf('<div data-sub="body"'), page.indexOf('<button type="button" class="mh-tab" data-tab="reports">'));
  let at = 0;
  for (const h of BODY_HEADINGS) {
    const app = h.sections.some((s) => APP.includes(s));
    const head = `<button type="button" class="mh-head" data-body-head="${h.key}" aria-expanded="false" aria-controls="bodyunder-${h.key}"${app ? "" : " hidden"}>`;
    const i = block.indexOf(head, at);
    assert.ok(i >= at, `${h.title}: its heading, in order, ${app ? "always listed" : "hidden until it holds a marker"}`);
    assert.ok(block.indexOf(`<span>${h.title}</span><span class="mh-count" data-count></span></button>`, i) > i, h.title);
    const under = block.indexOf(`<div id="bodyunder-${h.key}" data-body-under="${h.key}" role="group" aria-label="${h.title}">`, i);
    assert.ok(under > i, `${h.title}: its pages are in a group, closed from the first byte by the styles (no data-open)`);
    at = under;
    for (const s of h.sections) {
      const title = APP.includes(s) ? s[0].toUpperCase() + s.slice(1) : REPORT_SECTIONS.find((r) => r.key === s).title;
      const row = `<button type="button" class="mh-sub" data-tab-for="body" data-section="${s}"${APP.includes(s) ? "" : " data-report-section hidden"}><span>${title}</span><span class="mh-count" data-count></span></button>`;
      const j = block.indexOf(row, at);
      assert.ok(j > at, `${s} under ${h.title}`);
      at = j;
    }
  }
  assert.equal((block.match(/class="mh-head"/g) ?? []).length, 6);
  assert.equal((block.match(/class="mh-sub"/g) ?? []).length, 12);
  for (const k of Object.keys(BODY_FOLDED)) assert.ok(!block.includes(`data-section="${k}"`), `${k} has no row of its own`);
  assert.ok(!/The app's list|From your reports/.test(block.replace(/<!--[^]*?-->/g, "")), "the old two groups are gone from the list");
});

test("the side list's script: one heading open at a time, closed from Body's own tab, the heading of the page marked", () => {
  const page = read("../src/pages/my-health.astro");
  assert.match(page, /let bodyOpenHead = "";/);
  assert.match(page, /bodyOpenHead = bodyOpenHead === h\.dataset\.bodyHead \? "" : h\.dataset\.bodyHead!; paintBodyHeads\(\);/, "a press opens a heading, or closes the open one: one string, so only one is ever open");
  assert.match(page, /if \(t === "body"\) bodyOpenHead = "";/, "Body's own tab: the six closed");
  assert.match(page, /if \(tab === "body"\) bodyOpenHead = headingOf\(k\) \?\? "";/, "a page that is pressed keeps its heading open");
  assert.match(page, /if \(tab === "body"\) bodyOpenHead = wantSec \? headingOf\(wantSec\) \?\? "" : "";/, "an address that names a page opens its heading");
  assert.match(page, /lastSectionPage\.startsWith\("body\/"\) && lastSectionPage !== "body\/all" && lastSectionPage !== `body\/\$\{sec\}`\) bodyOpenHead = headingOf\(sec\) \?\? "";/, "the arrows at a page's foot carry the list with them");
  assert.match(page, /h\.toggleAttribute\("data-here", h\.dataset\.bodyHead === here\);/);
  assert.match(page, /const open = h\.dataset\.bodyHead === bodyOpenHead && !h\.hidden;/, "a heading with nothing listed never opens");
  assert.match(page, /h\.hidden = !under \|\| !\[\.\.\.under\.querySelectorAll<HTMLElement>\("\[data-section\]"\)\]\.some\(\(b\) => list\.listed\.includes\(b\.dataset\.section!\)\);/);
  assert.match(page, /const list = bodyListCounts\(read, counts\);/);
  // the styles: a closed heading that holds the page is the raised pill; on a phone the headings are not drawn and every page is a chip
  assert.match(page, /#tabbar \.mh-head\[data-here\]\[aria-expanded="false"\] \{ background: var\(--color-card\); border-color: var\(--color-border\); \}/);
  assert.match(page, /#tabbar \[data-body-under\] \{ display: none; /, "a group is closed until it carries data-open");
  assert.match(page, /#tabbar \[data-body-under\]\[data-open\] \{ display: flex; \}/);
  assert.match(page, /if \(under\) under\.toggleAttribute\("data-open", open\);/);
  assert.doesNotMatch(page, /data-body-under="[a-z-]+"[^>]* hidden>/, "never the hidden attribute: the base styles would hide the chips on a phone too");
  assert.match(page, /#tabbar \.mh-head \{ display: none; \}\n\s+#tabbar \[data-body-under\], #tabbar \[data-body-under\]\[data-open\] \{ display: contents; \}/);
  assert.match(page, /const row = b\.closest<HTMLElement>\("\[data-sub\]"\) \?\? b\.parentElement;/, "the lit chip is still brought into view on a phone");
});

test("the page: the app's rows first, then what the reports hold beyond them, on the same page", () => {
  const view = read("../src/my-health/views/Body.tsx");
  assert.match(view, /const alsoRows = terms\.length \|\| !isAppPage\(cur\) \? \[\] : reportSecs\.filter\(\(s\) => foldedInto\(cur\)\.includes\(s\.key\)\)\.flatMap\(\(s\) => s\.rows\)\.sort\(\(a, b\) => a\.label\.localeCompare\(b\.label\)\);/);
  assert.match(view, /<h3 class="t-title text-text">Also on your reports<\/h3>/);
  assert.match(view, /<p class="t-caption mt-1 max-w-3xl text-text-3">\{REPORT_SECTION_LEAD\}<\/p>/, "the same words a report's own page opens with: read against the lab's range, no range of Verve's");
  assert.ok(view.indexOf("{alsoRows.length ? (") > view.indexOf("{list.sections.map((s) => {"), "after the app's card");
  assert.ok(view.indexOf("{alsoRows.length ? (") < view.indexOf("{reportSecs.map((s) => {"));
  assert.match(view, /\{under\} <span aria-hidden="true">&rsaquo;<\/span> \{titleOf\(cur\)\}/, "the line over the page names the heading, then the page");
  assert.match(view, /const cur = present\.includes\(wanted\) \? wanted : APP_BODY_KEYS\[0\];/);
});
