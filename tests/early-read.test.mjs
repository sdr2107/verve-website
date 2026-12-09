// The early read (docs/my-health-architecture.md, step 6): a signed-in person's numbers, read while they are still on
// another page of the site, so My health opens on them at once. The gate is pure and is tested as it runs; the read
// itself needs a browser's storage and a server, so here its order of work is read from its source.
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { EARLY_KEY, PERSON_KEY, dayOf, earlyDue, earlyStamp, savedSession } from "../src/my-health/earlyGate.ts";

const read = (p) => readFileSync(new URL(p, import.meta.url), "utf8");
const UID = "11111111-2222-3333-4444-555555555555";
const raw = (o = {}) => JSON.stringify({ access_token: "a", refresh_token: "r", expires_at: 1_800_000_000, user: { id: UID }, ...o });
const DAY = "2026-12-09";
const ask = (o = {}) => ({ path: "/science", search: "", hash: "", session: savedSession(raw()), stamp: null, day: DAY, person: "", online: true, saveData: false, ...o });

test("the saved sign-in: an account that can be renewed, or nobody", () => {
  assert.deepEqual(savedSession(raw()), { uid: UID, expiresAt: 1_800_000_000_000 });
  assert.deepEqual(savedSession(raw({ expires_at: undefined })), { uid: UID, expiresAt: 0 });
  for (const none of [null, undefined, "", "not json", "null", "{}", raw({ refresh_token: "" }), raw({ user: null }), raw({ user: { id: "" } })]) assert.equal(savedSession(none), null, String(none));
});

test("the gate: a signed-in device, on any page but My health, once a day for that account and person", () => {
  assert.equal(earlyDue(ask()), true);
  for (const path of ["/", "/science", "/science/movement/weekly-volume", "/videos", "/newsletter", "/my-healthy"]) assert.equal(earlyDue(ask({ path })), true, path);
  // a stranger costs nothing
  assert.equal(earlyDue(ask({ session: null })), false);
  // My health reads its own
  for (const path of ["/my-health", "/my-health/"]) assert.equal(earlyDue(ask({ path })), false, path);
  // an answered read stands for the day, for this account and this person only
  assert.equal(earlyDue(ask({ stamp: earlyStamp(DAY, UID, "") })), false);
  assert.equal(earlyDue(ask({ stamp: earlyStamp("2026-12-08", UID, "") })), true);
  assert.equal(earlyDue(ask({ stamp: earlyStamp(DAY, "someone-else", "") })), true);
  assert.equal(earlyDue(ask({ stamp: earlyStamp(DAY, UID, ""), person: "p2" })), true);
  assert.equal(earlyDue(ask({ stamp: earlyStamp(DAY, UID, "p2"), person: "p2" })), false);
  assert.equal(earlyDue(ask({ stamp: "anything else" })), true);
});

test("the gate stays shut for a sign-in on its way back, with no network, and where less data was asked for", () => {
  for (const search of ["?code=abc", "?from=x&code=abc", "?error=access_denied", "?error_code=otp_expired"]) assert.equal(earlyDue(ask({ search })), false, search);
  for (const hash of ["#access_token=abc", "#x=1&access_token=abc", "#error=server_error"]) assert.equal(earlyDue(ask({ hash })), false, hash);
  // a page's own anchors and words are not a sign-in
  for (const o of [{ search: "?from=x" }, { search: "?q=barcode" }, { hash: "#find-your-number" }, { hash: "#terror=1" }]) assert.equal(earlyDue(ask(o)), true, JSON.stringify(o));
  assert.equal(earlyDue(ask({ online: false })), false);
  assert.equal(earlyDue(ask({ saveData: true })), false);
});

test("the day and the keys are the page's own: the store's day, and the person My health remembers", () => {
  // the document store paints only numbers kept the same day, by this same reading of the day
  assert.match(read("../src/my-health/store.ts"), /new Date\(row\.savedAt\)\.toLocaleDateString\("en-CA"\) !== new Date\(\)\.toLocaleDateString\("en-CA"\)/);
  assert.equal(dayOf(new Date(2026, 11, 9, 7, 41)), "2026-12-09");
  assert.equal(dayOf(new Date(2026, 11, 9, 23, 59)), "2026-12-09");
  assert.equal(earlyStamp(DAY, UID, ""), `${DAY}|${UID}|`);
  const page = read("../src/pages/my-health.astro");
  assert.match(page, new RegExp(`const PERSON_KEY = "${PERSON_KEY}";`));
  assert.match(page, new RegExp(`sessionStorage\\.getItem\\("${PERSON_KEY}"\\)`));
  assert.equal(EARLY_KEY, "mh-early");
});

test("the gate imports nothing: it is in every page's first script", () => {
  const gate = read("../src/my-health/earlyGate.ts").replace(/\/\*[\s\S]*?\*\//g, "");
  assert.doesNotMatch(gate, /\bimport\b/);
  assert.doesNotMatch(gate, /localStorage|sessionStorage|document\.|window\./);
});

test("the read: the kept numbers first, the client only when they are missing, and kept as My health keeps them", () => {
  const src = read("../src/my-health/early.ts").replace(/\/\*[\s\S]*?\*\//g, "");
  const at = (x) => { const i = src.indexOf(x); assert.ok(i >= 0, x); return i; };
  // the heavy client is not in the file's own imports: it is fetched only past the kept-numbers check
  assert.doesNotMatch(src, /^import .*lib\/supabase/m);
  assert.ok(at("await readDocument(saved.uid, o.person, true)") < at('await import("../lib/supabase")'));
  // the session comes from the client, which renews one that has run out; another account's is not used
  assert.ok(at('await import("../lib/supabase")') < at("supabase.auth.getSession()"));
  assert.match(src, /if \(!session \|\| session\.user\.id !== saved\.uid\) return "none";/);
  // the same request My health makes, and the same two names it keeps the answer under
  assert.match(src, /supabase\.rpc\("my_health_document", o\.person \? \{ person: o\.person \} : \{\}\)/);
  const page = read("../src/pages/my-health.astro");
  assert.match(page, /supabase\.rpc\("my_health_document", personId \? \{ person: personId \} : \{\}\)/);
  assert.match(page, /void writeDocument\(userId, personId \?\? "", d\); if \(d\.person\?\.id && d\.person\.id !== personId\) void writeDocument\(userId, d\.person\.id, d\);/);
  assert.match(src, /await writeDocument\(saved\.uid, o\.person, doc\);\n\s*if \(doc\.person\?\.id && doc\.person\.id !== o\.person\) await writeDocument\(saved\.uid, doc\.person\.id, doc\);/);
  // an answered read is stamped whether or not it gave numbers; signed out meanwhile, nothing is kept
  assert.ok(at("supabase.rpc(") < at("stamp();\n  if (error || !data)"));
  assert.ok(at("if (savedSession(stored(o.sessionKey))?.uid !== saved.uid) return \"none\";") < at("await writeDocument(saved.uid, o.person, doc);"));
});

test("the header asks the gate on every page and fetches the read only when it is due", () => {
  const header = read("../src/components/SiteHeader.astro");
  assert.match(header, /<header [^>]*data-session-key=\{sessionKey\}>/);
  assert.match(header, /import \{ EARLY_KEY, PERSON_KEY, dayOf, earlyDue, savedSession \} from "\.\.\/my-health\/earlyGate";/);
  assert.match(header, /if \(!due\) return;\n[^\n]*\n\s*void import\("\.\.\/my-health\/early"\)\.then\(\(m\) => m\.readEarly\(\{ sessionKey, person \}\)\)\.catch\(\(\) => \{\}\);/);
  // never the read or the client in the header's own imports
  assert.doesNotMatch(header, /^\s*import .*from "\.\.\/my-health\/early";/m);
  assert.doesNotMatch(header, /import .*supabase-js/);
  // a tab opened behind waits until it is shown
  assert.match(header, /if \(document\.visibilityState === "visible"\) soon\(\);/);
});
