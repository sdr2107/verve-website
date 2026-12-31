// A member's bar has one door, and the Horizon page's questions are a member's first visit (31 December 2026).
// The founder, from a recording of his own account on the live site: "when i click on horizon after i have signed in
// - my health should become a part of horizon and not a separate tab on top right - because its asking me answers
// for three questions again"; "The three questions should be seen for a first time user". Read from the source,
// and from the modules the bar and the page share. `npm test`.
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { ACCOUNT_PATH, HORIZON_PAGE_PATH, NAV } from "../src/data/site.ts";
import { KNOWN_EVENT, barFor, questionsShown } from "../src/lib/horizon-page.ts";
import { heldFrom } from "../src/my-health/horizon/held.ts";
import { seenFlags, viewAsFor } from "../src/my-health/horizon/preview.ts";
import { recall, remember } from "../src/my-health/known.ts";

const read = (p) => readFileSync(new URL(p, import.meta.url), "utf8");
const header = read("../src/components/SiteHeader.astro");
const horizon = read("../src/pages/horizon.astro");
const held = read("../src/my-health/horizon/held.ts");

/** A store as the browser's, for the two modules that are handed one. */
const store = () => { const m = new Map(); return { getItem: (k) => (m.has(k) ? m.get(k) : null), setItem: (k, v) => { m.set(k, String(v)); }, removeItem: (k) => { m.delete(k); } }; };

test("the bar's rule: a member has one door, any other signed-in account keeps My health, a stranger has neither", () => {
  const page = HORIZON_PAGE_PATH, own = `${ACCOUNT_PATH}/#horizon`;
  assert.equal(own, "/my-health/#horizon");
  // a stranger: no account entry, and "Horizon" is the page
  assert.deepEqual(barFor({ signed: false, member: false, holds: false }, ACCOUNT_PATH, page), { account: false, horizonHref: page });
  // what a signed-out browser may still hold of an account changes nothing
  assert.deepEqual(barFor({ signed: false, member: true, holds: true }, ACCOUNT_PATH, page), { account: false, horizonHref: page });
  // signed in, Horizon not on: "My health" is the one way in, and "Horizon" is the page that says how to get it
  assert.deepEqual(barFor({ signed: true, member: false, holds: false }, ACCOUNT_PATH, page), { account: true, horizonHref: page });
  assert.deepEqual(barFor({ signed: true, member: false, holds: true }, ACCOUNT_PATH, page), { account: true, horizonHref: page }, "an old horizon kept by an account Horizon is no longer on for opens from My health, as before");
  // a member before their first horizon: one door, and it is the page with the questions
  assert.deepEqual(barFor({ signed: true, member: true, holds: false }, ACCOUNT_PATH, page), { account: false, horizonHref: page });
  // a member who holds a horizon: one door, and it opens their horizon
  assert.deepEqual(barFor({ signed: true, member: true, holds: true }, ACCOUNT_PATH, page), { account: false, horizonHref: own });
});

test("the bar's own script says the same rule, for every account the site can know", () => {
  // the script runs before the bar paints and imports nothing, so its rule is written out a second time: here the
  // two are run side by side, over what known.ts keeps and the view one of the team's accounts may have chosen
  const src = header.match(/function door\(signed, known, view\) \{[\s\S]*?\n    \}/);
  assert.ok(src, "the rule is one function in the bar's script");
  const door = new Function(`${src[0]}; return door;`)();
  const views = [null, "team", "own", "founding", "founding_last_week", "after", "nonsense"];
  // team implies tester (known.ts accessFlags): the database never says one without the other
  const accounts = [null, {}, { tester: false, team: false }, { tester: true, team: false }, { tester: true, team: true }];
  let seen = 0;
  for (const signed of [false, true]) for (const base of accounts) for (const horizon of [undefined, false, true]) for (const view of views) {
    const known = base && horizon !== undefined ? { ...base, horizon } : base;
    const flags = { tester: known?.tester === true, team: known?.team === true };
    const member = seenFlags(flags, viewAsFor(view, flags.team)).tester;
    const want = barFor({ signed, member, holds: known?.horizon === true }, ACCOUNT_PATH, HORIZON_PAGE_PATH);
    const got = door(signed, known, view);
    assert.equal(got.account, want.account, `account entry: signed ${signed}, ${JSON.stringify(known)}, view ${view}`);
    assert.equal(got.own, want.horizonHref !== HORIZON_PAGE_PATH, `"Horizon": signed ${signed}, ${JSON.stringify(known)}, view ${view}`);
    seen++;
  }
  assert.ok(seen > 150);
  // the two cases the founder asked about, by name
  assert.deepEqual(door(true, { tester: true, team: false, horizon: true }, null), { account: false, own: true }, "a member with a horizon");
  assert.deepEqual(door(true, { tester: true, team: false }, null), { account: false, own: false }, "a first-time member");
  // a member's bar on one of the team's accounts, which opens on Member view when nothing is chosen
  assert.deepEqual(door(true, { tester: true, team: true, horizon: true }, null), { account: false, own: true });
  assert.deepEqual(door(true, { tester: true, team: true, horizon: true }, "after"), { account: true, own: false }, "previewing a member after their last day");
});

test("the bar reads what the site already keeps, asks nothing, and swaps one link", () => {
  // the keys are the ones known.ts and preview.ts write
  const s = store(); remember("u-1", { tester: true, team: false, horizon: true }, s);
  assert.deepEqual(JSON.parse(s.getItem("mh-known-u-1")), { tester: true, team: false, horizon: true });
  assert.match(header, /known = JSON\.parse\(localStorage\.getItem\("mh-known-" \+ uid\) \|\| "null"\);/);
  assert.match(header, /view = localStorage\.getItem\("mh-view-as"\);/);
  assert.match(read("../src/my-health/horizon/preview.ts"), /export const VIEW_AS_KEY = "mh-view-as";/);
  const script = header.slice(header.indexOf("<script is:inline"), header.indexOf("</script>", header.indexOf("<script is:inline")));
  const runs = script.replace(/\/\*[\s\S]*?\*\//g, "").replace(/^\s*\/\/.*$/gm, "");   // without its comments
  assert.doesNotMatch(runs, /fetch\(|supabase|import /, "no request and nothing imported: it runs before the bar paints");
  // the account entry, on a desktop and in the phone's row, is drawn by the rule
  assert.match(script, /var d = door\(signed, known, view\);/);
  assert.match(script, /if \(onHorizon\) entries\[i\]\.classList\.toggle\("hidden", !d\.account\);/);
  // "Horizon" carries both addresses, in both rows of places, and no other place does
  assert.match(header, /const memberDoor = \(key: NavKey\) => \(key === "horizon" \? `\$\{ACCOUNT_PATH\}\/#horizon` : undefined\);/);
  assert.match(header, /const publicDoor = \(key: NavKey, href: string\) => \(key === "horizon" \? href : undefined\);/);
  assert.equal((header.match(/data-member-door=\{memberDoor\(l\.key\)\}\s*data-public-door=\{publicDoor\(l\.key, l\.href\)\}/g) ?? []).length, 2, "the desktop's places and the phone's");
  assert.equal(NAV.find((l) => l.key === "horizon")?.href, HORIZON_PAGE_PATH);
  assert.match(script, /var doors = onHorizon \? document\.querySelectorAll\("\[data-member-door\]"\) : \[\];/);
  assert.match(script, /doors\[j\]\.setAttribute\("href", doors\[j\]\.getAttribute\(d\.own \? "data-member-door" : "data-public-door"\)\);/);
  // it draws again when the Horizon page has kept something new, as it does on a sign-in or a sign-out
  assert.equal(KNOWN_EVENT, "verve:known");
  assert.match(script, /document\.addEventListener\("verve:known", name\);/);
  assert.match(script, /document\.addEventListener\("verve:session", name\);/);
});

test("the questions are for a member who holds no horizon, and for nobody until that is known", () => {
  assert.equal(questionsShown(true, false), true, "a first-time member");
  assert.equal(questionsShown(true, true), false, "a member with a horizon is not asked again");
  assert.equal(questionsShown(true, null), false, "not known yet: nothing is asked");
  for (const holds of [null, false, true]) assert.equal(questionsShown(false, holds), false, "never to an account Horizon is not on for");
});

test("/horizon: the part that holds the questions is drawn by that rule, from the database's answer", () => {
  // the part is found by what it holds, so the page's served markup is as it was (tests/horizon-door.test.mjs)
  assert.match(horizon, /const questions = openParts\.filter\(\(el\) => !!el\.querySelector\("#questions"\)\);/);
  assert.match(horizon, /let holds: boolean \| null = null;/);
  assert.match(horizon, /openParts\.forEach\(\(el\) => \{ el\.hidden = !yes \|\| \(questions\.includes\(el\) && !questionsShown\(yes, holds\)\); \}\);/);
  const gate = horizon.slice(horizon.indexOf("const gate = async"), horizon.indexOf("void gate();"));
  // every ask starts from "not known"; what the last visit kept is drawn at once
  assert.match(gate, /const mine = \+\+asks;\s*holds = null;/);
  assert.match(gate, /if \(typeof known\.horizon === "boolean"\) holds = known\.horizon;/);
  // only a member is asked about, after the database has said they are one
  assert.match(gate, /drawn\(on\(flags\)\);\s*told\(\);\s*if \(!on\(flags\)\) return;/);
  assert.match(gate, /const held = await \(heldSoon \?\? ownHorizonHeld\(supabase, uid\)\);/);
  assert.match(gate, /const heldSoon = known\.tester === true \? ownHorizonHeld\(supabase, uid\) : null;/);
  // an answer that lands after someone else signed in is dropped; a real answer is kept for the next visit, under the
  // key My health keeps it under; an ask that failed shows the questions, as every member saw them before this rule
  assert.match(gate, /if \(mine !== asks\) return;/);
  assert.match(gate, /if \(held != null\) remember\(uid, \{ horizon: held \}\);\s*holds = held \?\? false;\s*drawn\(on\(flags\)\);\s*told\(\);/);
  assert.match(horizon, /const told = \(\) => document\.dispatchEvent\(new Event\(KNOWN_EVENT\)\);/);
  const s = store(); remember("u-2", { tester: true, team: false }, s); remember("u-2", { horizon: true }, s);
  assert.deepEqual(recall("u-2", s), { tester: true, team: false, horizon: true }, "what the page keeps is what My health reads back");
  // the button under the questions still leads to the set-up, and a member with a horizon is no longer shown it
  assert.match(horizon, /<a href=\{`\$\{ACCOUNT_PATH\}\/#horizon-new`\} data-start /);
});

test("holding a horizon is My health's rule: an open one, or one read to its date", () => {
  assert.equal(heldFrom([], []), false, "nothing set");
  assert.equal(heldFrom([{ id: "a", closed_at: null }], []), true, "one under way");
  assert.equal(heldFrom([{ id: "a", closed_at: "2026-10-01T00:00:00Z" }], ["a"]), true, "read to its date");
  assert.equal(heldFrom([{ id: "a", closed_at: "2026-10-01T00:00:00Z" }], []), false, "stopped the old way: it opens no door in My health either");
  assert.equal(heldFrom([{ id: "a", closed_at: "2026-10-01T00:00:00Z" }, { id: "b", closed_at: null }], []), true);
  assert.equal(heldFrom([{ id: "a", closed_at: "2026-10-01T00:00:00Z" }], ["b"]), false, "another horizon's final read is not this one's");
  // one rule, said once
  assert.match(held, /import \{ isShownHorizon \} from "\.\/access\.ts";/);
  assert.match(held, /rows\.some\(\(h\) => isShownHorizon\(/);
  // the read is light and the account's own: its person, its horizons' ids and closing days, the final reads' ids
  const runs = held.replace(/\/\*[\s\S]*?\*\//g, "").replace(/^\s*\/\/.*$/gm, "");
  assert.match(runs, /sb\.from\("people"\)\.select\("id"\)\.eq\("account_id", uid\)/);
  assert.match(runs, /sb\.from\("horizons"\)\.select\("id, closed_at"\)\.in\("person_id", people\)/);
  assert.match(runs, /sb\.from\("horizon_checkins"\)\.select\("horizon_id"\)\.in\("horizon_id", closed\)\.eq\("kind", "final"\)/);
  assert.equal((runs.match(/\.select\(/g) ?? []).length, 3, "three small reads at most, and no figure in any");
  assert.doesNotMatch(runs, /\.(insert|update|upsert|delete|rpc)\(/, "it writes nothing");
  // it never throws: a failed ask is null, and the page then shows what it showed before
  assert.match(runs, /catch \{ return null; \}/);
});
