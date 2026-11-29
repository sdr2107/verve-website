// Two things the founder met on 29 November 2026, the day his horizon started:
//   - the first visit after a deploy showed the page before it, and a refresh the new one ("why this difference?");
//   - the Monday email's box was empty while the setting was read, and read as "off" ("the email me box was unticked").
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { WEEKLY_CHECKING } from "../src/my-health/account.ts";

const read = (p) => readFileSync(new URL(p, import.meta.url), "utf8");

test("My health is network-first within a wait, and the kept copy only past it or offline", () => {
  const sw = read("../public/sw.js");
  assert.match(sw, /const MY_HEALTH_WAIT_MS = 2500;/);
  assert.match(sw, /event\.respondWith\(myHealth \? networkFirstWithin\(event, request, PAGES, MY_HEALTH_WAIT_MS\) : networkFirst\(request, PAGES\)\);/);
  assert.doesNotMatch(sw, /myHealth \? staleWhileRevalidate/);
  // the network still refreshes the kept copy when it is late
  assert.match(sw, /event\.waitUntil\(network\.then\(\(\) => undefined, \(\) => undefined\)\);/);
  // the hashed bundles stay cache-first
  assert.match(sw, /if \(url\.pathname\.startsWith\("\/_astro\/"\)\) \{ event\.respondWith\(cacheFirst\(request, ASSETS\)\); return; \}/);
});

test("until the Monday email's setting is read, both switches say a word and draw no box", () => {
  assert.equal(WEEKLY_CHECKING, "Checking…");
  const five = read("../src/my-health/views/FiveSteps.tsx"), simple = read("../src/my-health/views/SimpleHorizon.tsx");
  assert.match(five, /: !w \? <span [^>]*data-five="email-checking">\{WEEKLY_CHECKING\}<\/span>\s*: <input type="checkbox" checked=\{w\.state === "on"\}/);
  assert.match(simple, /: !weekly \? <span [^>]*data-setting="email-checking">\{WEEKLY_CHECKING\}<\/span>\s*: <input type="checkbox" checked=\{weekly\.state === "on"\}/);
});
