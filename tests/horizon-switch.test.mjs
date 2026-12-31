// Horizon | My health: one switch at the top of My health's left column (canvas "Verve · My health, Horizon first",
// boards 04, 05 and 07; the founder, 31 December 2026: "Way A"). `npm test`.
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { HORIZON_SWITCH, HORIZON_TABS, routeOfPage, isTab } from "../src/my-health/horizon/pages.ts";

const read = (p) => readFileSync(new URL(p, import.meta.url), "utf8");
const page = read("../src/pages/my-health.astro");

test("the switch is on, and one constant turns it off again with nothing deleted", () => {
  assert.equal(HORIZON_SWITCH, true);
  assert.match(page, /const on = HORIZON_SWITCH && horizonDoor\.value, half = !on \? "" : activeTab === "horizon" \? "horizon" : "health";/, "no Horizon, no switch and no half: the column is as it was");
  assert.match(page, /if \(!HORIZON_SWITCH \|\| !horizonSteps\) return \[\];/);
  assert.match(page, /if \(!wanted && HORIZON_SWITCH\) \{/);
  // what the switch stands in for is all still there
  assert.match(page, /<button type="button" class="mh-tab" data-tab="horizon" id="horizontab" style="display:none">/);
  assert.match(read("../src/my-health/views/Snapshot.tsx"), /export function HorizonTabs\(/);
});

test("the markup: two parts, Horizon then My health, above the tabs, hidden until the page knows the account has Horizon", () => {
  const at = ['id="peoplewrap"', 'id="halfswitch"', 'id="tabbar"'].map((x) => page.indexOf(x));
  assert.ok(at[0] > 0 && at[0] < at[1] && at[1] < at[2]);
  assert.match(page, /<div id="halfswitch" role="group" aria-label="Horizon or My health" class="[^"]*\bhidden\b[^"]*\bgrid-cols-2\b/);
  assert.match(page, /<button type="button" id="halfhorizon" data-half-to="horizon" aria-pressed="false">Horizon<\/button>\s*<button type="button" id="halfhealth" data-half-to="health" aria-pressed="false">My health<\/button>/);
  assert.match(page, /<h3 id="horizonhead" class="t-eyebrow mb-2 hidden px-3 lg:block">Horizon<\/h3>/);
});

test("one half of the column at a time, by the aside's data-half", () => {
  for (const rule of [
    '#mhside:not([data-nav="page"]) #halfswitch { display: none; }',
    '#mhside[data-half="horizon"] #tabbar > :not(#horizonhead, [data-sub="horizon"]) { display: none; }',
    '#mhside[data-half="health"] #tabbar > :is(#horizontab, [data-sub="horizon"]) { display: none; }',
    '#mhside:not([data-half="horizon"]) #horizonhead { display: none; }',
    '#halfswitch button[aria-pressed="true"] { background: var(--color-accent-fill); color: var(--color-accent-text); }',
  ]) assert.ok(page.includes(rule), rule);
  assert.match(page, /if \(half\) side\.dataset\.half = half; else delete side\.dataset\.half;/);
  assert.match(page, /bar\.dataset\.activeTab = t;\n\s+if \(t !== "horizon" && t !== "settings"\) lastHealthTab = t;\n\s+paintHalf\(\);/, "every change of tab writes the half");
  assert.match(page, /\$\("horizontab"\)\.style\.display = on \? "" : "none";\n\s+paintHalf\(\);/, "and so does the door opening or closing");
});

test("a press: Horizon opens its first page, My health goes back to the tab it was left on", () => {
  assert.match(page, /if \(b\.dataset\.halfTo === "horizon"\) \{ \$\("horizontab"\)\.click\(\); return; \}/);
  assert.match(page, /if \(activeTab !== "horizon"\) return;\n\s+const back = lastHealthTab;/);
  assert.match(page, /setSectionState\("all"\); setTab\(back\);/);
  assert.match(page, /dim\("horizontab", off\); dim\("halfhorizon", off\);/, "with the backend not in place the Horizon part is dimmed, as the tab was");
});

test("Horizon's half: its four pages are rows of the column, then its steps under their own name", () => {
  assert.deepEqual(HORIZON_TABS.map(([, label]) => label), ["Snapshot", "This week", "Past weeks", "Your plan"]);
  assert.match(page, /return HORIZON_TABS\.map\(\(\[key, label\]\) => `<button type="button" class="mh-tab" data-horizon-page="\$\{key\}">/);
  for (const [key] of HORIZON_TABS) { assert.ok(isTab(key)); assert.match(page, new RegExp(`\\n    ${key}: '<`), `${key} has its mark`); }
  assert.match(page, /openHorizon\(`#horizon-\$\{routeOfPage\(horizonSteps\.id, b\.dataset\.horizonPage as HorizonTab\)\}`\)/);
  assert.equal(routeOfPage("h1", "snapshot"), "h1", "Snapshot is the horizon's own address");
  assert.equal(routeOfPage("h1", "now"), "h1-week"); assert.equal(routeOfPage("h1", "past"), "h1-past"); assert.equal(routeOfPage("h1", "plan"), "h1-plan");
  assert.match(page, /const page = here && horizonSteps && isTab\(horizonSteps\.page\) \? horizonSteps\.page : null;/);
  assert.match(page, /b\.setAttribute\("aria-current", b\.dataset\.horizonPage === page \? "page" : "false"\)/);
  // the steps stay in the column (the founder, 16 December 2026), now under the four pages
  assert.match(page, /rows\[0\]\.includes\("data-horizon-step"\) \? \['<span class="mh-grp">Start and finish<\/span>'\] : \[\]/);
  assert.match(page, /html = \[\.\.\.pages, \.\.\.under, \.\.\.rows\]\.join\(""\);/);
  const view = read("../src/my-health/views/Horizon.tsx");
  assert.match(view, /deps\.onSteps\?\.\(\{ id: h\.id, items: stepList, open: isStep\(seen\) \? seen : null, page: seen \}\);/, "the view says which page is on show");
});

test("on a desk the rows take the place of the row of four on the page; on a phone that row stays and the rows are not drawn", () => {
  assert.match(page, /@media \(min-width: 1024px\) \{[^}]*\n[^]*?#mhside\[data-half\] ~ div #horizonroot \[role="tablist"\]\[aria-label="This horizon"\] \{ display: none; \}/);
  assert.match(page, /@media \(max-width: 1023\.98px\) \{\n[^\n]*\n\s+#mhside #tabbar \[data-horizon-page\] \{ display: none; \}/);
  assert.match(read("../src/my-health/views/Snapshot.tsx"), /role="tablist" aria-label="This horizon" data-five="tabs"/, "the row the styles name");
  assert.ok(page.indexOf('<aside id="mhside"') < page.indexOf('id="horizonroot"'), "the page comes after the column, as the styles' ~ needs");
});

test("an account's own page, opened with no address, lands on Horizon when it has a horizon to show", () => {
  assert.match(page, /if \(horizonDoor\.value && horizonRemembered\.value\) \{ setTab\("horizon"\); return; \}/, "the last visit remembers one: this visit opens there at once");
  assert.match(page, /if \(!landed\) horizonFirst = true;/, "otherwise the Overview now, and only the visit's first address waits for the list");
  assert.match(page, /if \(horizonFirst\) \{ horizonFirst = false; if \(person\?\.self && list\.length && horizonDoor\.value && activeTab === "overview" && sectionSignal\.value === "all"\) quietly\(\(\) => setTab\("horizon"\)\); \}/,
    "once, on the account's own page, with a horizon to show, and only if the person has not moved on");
  // Admin view's own first page still comes first, and an address that names a page is never overruled
  assert.ok(page.indexOf("if (!wanted && adminOnly.value) { openSettings(adminSection); return; }") < page.indexOf("if (!wanted && HORIZON_SWITCH) {"));
});
