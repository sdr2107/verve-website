// A member's one-time link (9 December 2026, the founder: one-time link per member in the welcome message; sharing
// it should not work, reusing it should not work): the code in the address, the 24 hours it waits in the browser
// through a sign-in, the words for each of the database's answers, which of them settle the link, and that the page
// never puts the code anywhere but the body of the two calls. The fixture person is Asha. `npm test`.
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import {
  JOIN_KEY, JOIN_KEEP_MS, JOIN_SIGN_IN, JOIN_HEADING, JOIN_CHECK, JOIN_BUTTON, JOIN_WAITING, JOIN_SIGN_OUT, JOIN_HORIZON_BUTTON,
  JOIN_APP_LINE, JOIN_CLOSE, JOIN_FAILED, JOIN_WORDS, JOIN_FINAL, JOIN_KICK, JOIN_WELCOME, JOIN_NO_APP, JOIN_ONLY_YOU, JOIN_HEADING_SAID, JOIN_PRESS,
  afterClaim, afterState, brokenJoinHash, forgetJoin, isFinal, joinCodeOf, joinPanel, joinWords, keepJoin, keptJoin, pageStore, signedInAs, youAreIn,
} from "../src/my-health/join.ts";

const read = (p) => readFileSync(new URL(p, import.meta.url), "utf8");
const store = (seed = {}) => {
  const m = new Map(Object.entries(seed));
  return { getItem: (k) => (m.has(k) ? m.get(k) : null), setItem: (k, v) => { m.set(k, String(v)); }, removeItem: (k) => { m.delete(k); }, keys: () => [...m.keys()] };
};
/** A browser that keeps nothing: every call throws, as a private window with storage off does. */
const refusing = { getItem: () => { throw new Error("no storage"); }, setItem: () => { throw new Error("no storage"); }, removeItem: () => { throw new Error("no storage"); } };
const CODE = "0123456789abcdef0123456789abcdef";
const NOW = Date.parse("2026-12-09T08:00:00Z");
const HOUR = 60 * 60 * 1000;
const ASHA = "asha@example.com";

// ── the code in the address ─────────────────────────────────────────────────

test("the code is the 32 hex characters after #join-, and nothing else is one", () => {
  assert.equal(joinCodeOf(`#join-${CODE}`), CODE);
  // capitals are accepted and lowered: a mail app may change the case of a link
  assert.equal(joinCodeOf(`#join-${CODE.toUpperCase()}`), CODE);
  assert.equal(joinCodeOf("#JOIN-0123456789ABCDEF0123456789abcdef"), CODE);
  // too short, too long
  assert.equal(joinCodeOf(`#join-${CODE.slice(0, 31)}`), null);
  assert.equal(joinCodeOf(`#join-${CODE}0`), null);
  assert.equal(joinCodeOf("#join-"), null);
  // not hex
  assert.equal(joinCodeOf(`#join-${CODE.slice(0, 31)}g`), null);
  assert.equal(joinCodeOf(`#join-${"z".repeat(32)}`), null);
  // the page's own addresses, and anything around a code
  for (const other of ["", "#", "#horizon", "#horizon-new", "#overview-movement", "#settings-profile", "#body-heart", "#clients", `#horizon-${CODE}`, `#join-${CODE}-more`, `#join-${CODE}?x=1`, `join-${CODE}`, ` #join-${CODE}`, `#join-${CODE} `]) assert.equal(joinCodeOf(other), null, other);
  for (const nothing of [null, undefined, 7, {}, []]) assert.equal(joinCodeOf(nothing), null);
});

test("a damaged link is known for what it set out to be, and nothing else is taken for one", () => {
  // cut short when it was copied, or with the message's full stop on its end
  for (const cut of ["#join-", `#join-${CODE.slice(0, 20)}`, `#join-${CODE}.`, `#join-${CODE},`, `#JOIN-${CODE}0`, `#join-${"z".repeat(32)}`, `#join-${CODE}%20`]) {
    assert.equal(brokenJoinHash(cut), true, cut);
    assert.equal(joinCodeOf(cut), null, cut);
  }
  // a good link is not a damaged one, and the page's own addresses are neither
  assert.equal(brokenJoinHash(`#join-${CODE}`), false);
  assert.equal(brokenJoinHash(`#JOIN-${CODE.toUpperCase()}`), false);
  for (const other of ["", "#", "#horizon", "#horizon-new", "#settings-profile", "#joined", "#rejoin-x", `join-${CODE}`, ` #join-${CODE}`]) assert.equal(brokenJoinHash(other), false, other);
  for (const nothing of [null, undefined, 7, {}, []]) assert.equal(brokenJoinHash(nothing), false);
  // it is said in the words for a link that is not ours, with Close and nothing to press for it
  const p = joinPanel("unknown", ASHA);
  assert.deepEqual([p.lines, p.button, p.signOut, p.close], [[JOIN_WORDS.unknown], null, null, JOIN_CLOSE]);
});

// ── the 24 hours ────────────────────────────────────────────────────────────

test("a kept code is there for 24 hours, under one key, with the time it was kept", () => {
  const s = store();
  keepJoin(CODE, s, NOW);
  assert.deepEqual(s.keys(), [JOIN_KEY]);
  assert.deepEqual(JSON.parse(s.getItem(JOIN_KEY)), { code: CODE, at: NOW });
  assert.equal(JOIN_KEEP_MS, 24 * HOUR);
  assert.equal(keptJoin(s, NOW), CODE);
  assert.equal(keptJoin(s, NOW + 5 * 60 * 1000), CODE, "back from Apple's page 5 minutes later");
  assert.equal(keptJoin(s, NOW + 24 * HOUR - 1), CODE);
  // reading it does not use it up: a sign-out and a second sign-in find it again
  assert.equal(keptJoin(s, NOW + HOUR), CODE);
  assert.deepEqual(s.keys(), [JOIN_KEY]);
});

test("a code kept 24 hours ago or more is not there, and is taken out of the browser", () => {
  const s = store();
  keepJoin(CODE, s, NOW);
  assert.equal(keptJoin(s, NOW + 24 * HOUR), null);
  assert.deepEqual(s.keys(), [], "an old code is not left lying in the browser");
  const older = store();
  keepJoin(CODE, older, NOW);
  assert.equal(keptJoin(older, NOW + 30 * 24 * HOUR), null);
  // a clock put back by a minute does not lose the code; one a day out does
  const clock = store();
  keepJoin(CODE, clock, NOW);
  assert.equal(keptJoin(clock, NOW - 60 * 1000), CODE);
  assert.equal(keptJoin(clock, NOW - 24 * HOUR), null);
});

test("a newer link replaces the one kept, and forgetting leaves nothing", () => {
  const s = store();
  const second = "ffffffffffffffffffffffffffffffff";
  keepJoin(CODE, s, NOW);
  keepJoin(second, s, NOW + HOUR);
  assert.equal(keptJoin(s, NOW + HOUR), second);
  forgetJoin(s);
  assert.equal(keptJoin(s, NOW + HOUR), null);
  assert.deepEqual(s.keys(), []);
  forgetJoin(s);   // twice is fine
});

test("only a code is kept, and only a code is read back", () => {
  const s = store();
  for (const bad of ["", "abc", CODE.toUpperCase(), `${CODE}0`, `#join-${CODE}`]) keepJoin(bad, s, NOW);
  assert.deepEqual(s.keys(), [], "what is not 32 lower-case hex characters is never written");
  for (const raw of ["", "not json", "null", "7", "[]", JSON.stringify({ code: "abc", at: NOW }), JSON.stringify({ code: CODE }), JSON.stringify({ code: CODE, at: "now" }), JSON.stringify({ code: 7, at: NOW }), JSON.stringify(CODE)]) {
    const kept = store({ [JOIN_KEY]: raw });
    assert.equal(keptJoin(kept, NOW), null, raw);
    assert.deepEqual(kept.keys(), [], `what is not a kept code is taken out: ${raw}`);
  }
  // another key in the browser is nobody's business here
  const beside = store({ "mh-known-u1": "{}" });
  keepJoin(CODE, beside, NOW); forgetJoin(beside);
  assert.deepEqual(beside.keys(), ["mh-known-u1"]);
});

test("a browser that keeps nothing is not an error, and the page's own store holds the code instead", () => {
  assert.equal(keptJoin(null, NOW), null);
  keepJoin(CODE, null, NOW); forgetJoin(null);
  assert.doesNotThrow(() => keepJoin(CODE, refusing, NOW));
  assert.equal(keptJoin(refusing, NOW), null);
  assert.doesNotThrow(() => forgetJoin(refusing));
  const page = pageStore();
  keepJoin(CODE, page, NOW);
  assert.equal(keptJoin(page, NOW + HOUR), CODE);
  assert.equal(keptJoin(page, NOW + 24 * HOUR), null, "the same 24 hours");
  assert.equal(keptJoin(pageStore(), NOW), null, "each page has its own");
});

// ── the words ───────────────────────────────────────────────────────────────

test("every answer's words, exactly", () => {
  // the link's own page, signed out (the founder's mock of 29 December 2026, board 03)
  assert.equal(JOIN_KICK, "Verve Horizon");
  assert.equal(JOIN_WELCOME, "Welcome. Your Horizon is ready.");
  assert.equal(JOIN_SIGN_IN, "Sign in with the account you use in the Verve app. Horizon is then switched on for that account.");
  assert.equal(JOIN_NO_APP, "Not got the app yet? Get it first and sign in there. Then open your link again.");
  assert.equal(JOIN_ONLY_YOU, "This link is only for you. It works once, within 30 days.");
  // signed in (board 04)
  assert.equal(JOIN_HEADING, "Is this your account?");
  assert.equal(JOIN_HEADING_SAID, "Your Horizon");
  assert.equal(JOIN_PRESS, "One press switches Horizon on for this account, ends your link and takes you to your set-up.");
  assert.equal(youAreIn("Asha"), "You are in, Asha.");
  assert.equal(youAreIn("  "), "You are in.");
  assert.equal(signedInAs(ASHA), "Signed in as asha@example.com.");
  assert.equal(JOIN_CHECK, "Check it is the address in the Verve app: Settings, then Profile.");
  assert.equal(JOIN_BUTTON, "Start my Horizon");
  assert.equal(JOIN_SIGN_OUT, "Not this account? Sign out");
  assert.equal(JOIN_WAITING, "One moment");
  assert.equal(JOIN_HORIZON_BUTTON, "Set up Horizon");
  assert.equal(JOIN_APP_LINE, "Keep the Verve app signed in with this account. It sends your data to Horizon.");
  assert.equal(JOIN_CLOSE, "Close");
  assert.deepEqual({ ...JOIN_WORDS }, {
    on: "You are in. Horizon is on for this account.",
    yours: "This link is already used by this account. Horizon is on.",
    member: "This account is already a member. Horizon is on.",
    used: "This link has already been used. Each link works once, for one account. Ask for a new one on Skool.",
    expired: "This link has expired. Ask for a new one on Skool.",
    unknown: "This link is not one of ours. Check that you opened all of it.",
    no_email: "This account has no confirmed email address yet. Confirm it, then open your link again.",
    ask: "This address is on the members' list under another account. Nothing was changed. Send a message on Skool and it is sorted by hand.",
    failed: "That did not go through. Nothing was changed. Try again in a minute.",
  });
  assert.equal(JOIN_FAILED, JOIN_WORDS.failed);
  for (const k of Object.keys(JOIN_WORDS)) assert.equal(joinWords(k), JOIN_WORDS[k], k);
});

test("the owner's voice: no dash, no exclamation mark, a goal is never \"met\", nothing internal", () => {
  const all = [JOIN_KICK, JOIN_WELCOME, JOIN_SIGN_IN, JOIN_NO_APP, JOIN_ONLY_YOU, JOIN_HEADING, JOIN_HEADING_SAID, JOIN_PRESS, youAreIn("Asha"), signedInAs(ASHA), JOIN_CHECK, JOIN_BUTTON, JOIN_SIGN_OUT, JOIN_WAITING, JOIN_HORIZON_BUTTON, JOIN_APP_LINE, JOIN_CLOSE, ...Object.values(JOIN_WORDS)];
  for (const s of all) {
    assert.equal(/[—–!]/.test(s), false, s);
    assert.equal(/\bmet\b/i.test(s), false, s);
    assert.equal(/rpc|function|database|claim|p_code|member_link|error|PGRST|null|undefined/i.test(s), false, s);
    assert.equal(/\s{2,}|^\s|\s$/.test(s), false, s);
  }
  // a sentence ends with a full stop; a heading and a control carry none
  for (const s of [JOIN_WELCOME, JOIN_SIGN_IN, JOIN_NO_APP, JOIN_ONLY_YOU, JOIN_PRESS, youAreIn("Asha"), signedInAs(ASHA), JOIN_CHECK, JOIN_APP_LINE, ...Object.values(JOIN_WORDS)]) assert.equal(s.endsWith("."), true, s);
  for (const s of [JOIN_KICK, JOIN_HEADING_SAID, JOIN_BUTTON, JOIN_SIGN_OUT, JOIN_WAITING, JOIN_HORIZON_BUTTON, JOIN_CLOSE]) assert.equal(/[.:]$/.test(s), false, s);
  // membership is Horizon; Pro in the app is separate (the founder, 28 December 2026): no word of the link says "Pro"
  for (const s of all) assert.equal(/\bPro\b/.test(s), false, s);
});

test("a word the page does not know reads as a call that did not go through", () => {
  for (const odd of ["banana", "", "ON", "Open", "signed_out", "open", "checking", "claiming", "toString", "constructor", "__proto__", null, undefined, 7, {}, ["on"], true]) assert.equal(joinWords(odd), JOIN_FAILED, String(odd));
  for (const odd of ["banana", "", "ON", "signed_out", "toString", null, undefined, 7, {}, ["open"], true]) {
    assert.equal(afterState(odd), "failed", String(odd));
    assert.equal(afterClaim(odd), "failed", String(odd));
    assert.equal(joinPanel(afterClaim(odd), ASHA).trouble, JOIN_FAILED);
  }
});

// ── the two calls' answers ──────────────────────────────────────────────────

test("member_link_state: open is the offer, four words are said straight away, the rest did not go through", () => {
  assert.equal(afterState("open"), "open");
  for (const w of ["yours", "used", "expired", "unknown"]) assert.equal(afterState(w), w);
  // it changes nothing, so it cannot have switched anything on; a word that is only the other call's is not believed
  for (const w of ["on", "member", "no_email", "ask", "signed_out", "failed"]) assert.equal(afterState(w), "failed", w);
});

test("claim_member_link: eight words are said, the rest did not go through", () => {
  for (const w of ["on", "yours", "member", "used", "expired", "unknown", "no_email", "ask"]) assert.equal(afterClaim(w), w);
  for (const w of ["open", "signed_out", "failed", "checking", "claiming"]) assert.equal(afterClaim(w), "failed", w);
});

test("which answers settle the link: the code is forgotten for these six and kept for the rest", () => {
  assert.deepEqual([...JOIN_FINAL], ["on", "yours", "member", "used", "expired", "unknown"]);
  for (const s of ["on", "yours", "member", "used", "expired", "unknown"]) assert.equal(isFinal(s), true, s);
  // no confirmed email, an address under another account, a call that did not go through: the person can still put it right
  for (const s of ["no_email", "ask", "failed", "open", "checking", "claiming"]) assert.equal(isFinal(s), false, s);
});

// ── the panel ───────────────────────────────────────────────────────────────

test("the offer: whose account, where to check it, one button and the way out", () => {
  assert.deepEqual(joinPanel("open", ASHA), {
    heading: "Is this your account?",
    lines: ["Signed in as asha@example.com.", "Check it is the address in the Verve app: Settings, then Profile."],
    trouble: null,
    button: { label: "Start my Horizon", does: "claim", disabled: false },
    signOut: { label: "Not this account? Sign out", disabled: false },
    // what the one press does, under the button
    quiet: "One press switches Horizon on for this account, ends your link and takes you to your set-up.", close: null, list: false,
  });
  // an account with no address has nothing to name
  assert.deepEqual(joinPanel("open", "").lines, [JOIN_CHECK]);
});

test("while the database is asked, the button says so and cannot be pressed twice", () => {
  const p = joinPanel("claiming", ASHA);
  assert.deepEqual(p.button, { label: "One moment", does: "claim", disabled: true });
  assert.deepEqual(p.signOut, { label: "Not this account? Sign out", disabled: true });
  assert.deepEqual(p.lines, joinPanel("open", ASHA).lines);
  assert.equal(p.trouble, null);
  // the first question on its way: the heading and one quiet line, so nothing moves when the answer comes
  assert.deepEqual(joinPanel("checking", ASHA), { heading: "Your Horizon", lines: [], trouble: null, button: null, signOut: null, quiet: "One moment", close: null, list: false });
});

test("a try that did not go through: the words, and the button is back", () => {
  const p = joinPanel("failed", ASHA);
  assert.equal(p.trouble, "That did not go through. Nothing was changed. Try again in a minute.");
  assert.deepEqual(p.button, { label: "Start my Horizon", does: "claim", disabled: false });
  assert.deepEqual(p.signOut, { label: "Not this account? Sign out", disabled: false });
  assert.deepEqual(p.lines, joinPanel("open", ASHA).lines);
});

test("on: the greeting by name, the list of what is left, the line about the app, and Close", () => {
  // the page draws the list under the heading (horizon/startList.ts); its first row says Horizon is on and its last carries the button
  assert.deepEqual(joinPanel("on", ASHA, "Asha"), {
    heading: "You are in, Asha.",
    lines: [],
    trouble: null,
    button: null,
    signOut: null,
    quiet: "Keep the Verve app signed in with this account. It sends your data to Horizon.",
    close: "Close",
    list: true,
  });
  // an account with no name yet is greeted without one
  assert.equal(joinPanel("on", ASHA).heading, "You are in.");
  // no other stage draws the list
  for (const s of ["checking", "open", "claiming", "failed", "yours", "member", "used", "expired", "unknown", "no_email", "ask"]) assert.equal(joinPanel(s, ASHA, "Asha").list, false, s);
});

test("every other answer: its words alone, with Close and no button", () => {
  for (const s of ["yours", "member", "used", "expired", "unknown", "no_email", "ask"]) {
    assert.deepEqual(joinPanel(s, ASHA), { heading: "Your Horizon", lines: [JOIN_WORDS[s]], trouble: null, button: null, signOut: null, quiet: null, close: "Close", list: false }, s);
  }
});

test("no stage leaves the person with nothing to press, but for the moment the first question is on its way", () => {
  for (const s of ["open", "claiming", "failed", "on", "yours", "member", "used", "expired", "unknown", "no_email", "ask"]) {
    const p = joinPanel(s, ASHA);
    assert.equal(!!(p.button || p.close || p.list), true, s);
  }
  // every answer that settles the link can be closed
  for (const s of JOIN_FINAL) assert.equal(joinPanel(s, ASHA).close, "Close", s);
});

// ── the page ────────────────────────────────────────────────────────────────

const page = read("../src/pages/my-health.astro");
const script = page.slice(page.lastIndexOf("<script>"));

test("the code comes off the address before anything else on the page runs", () => {
  // kept, then the address is the page's own again: no hash but one the caller restores, never the code
  assert.match(script, /function takeJoin\(restore = ""\): boolean \{\n\s+const code = joinCodeOf\(location\.hash\);\n\s+if \(!code && !brokenJoinHash\(location\.hash\)\) return false;\n\s+if \(code\) \{ keepJoin\(code, joinStore, Date\.now\(\)\); joinBroken = false; \} else joinBroken = true;\n\s+history\.replaceState\(null, "", location\.pathname \+ location\.search \+ restore\);\n\s+return true;\n\s+\}\n\s+takeJoin\(\);/);
  // a damaged link's flag is declared before the first take, so the take at the top of the script can set it
  assert.equal(script.indexOf("let joinBroken = false;") > 0 && script.indexOf("let joinBroken = false;") < script.indexOf("\n  takeJoin();"), true);
  // straight after the imports: before the ruler, the views and boot
  const taken = script.indexOf("\n  takeJoin();");
  assert.equal(taken > 0, true);
  assert.equal(script.lastIndexOf("\n  import ", taken) < taken, true);
  assert.equal(script.indexOf("\n  import ", taken), -1, "nothing is imported after it");
  for (const later of ['mark("script");', "mountOverview(", "mountHorizon(", "\n  boot();"]) assert.equal(script.indexOf(later) > taken, true, later);
  // a link put on the address of a page already open is taken the same way, before the address is read as a tab
  assert.match(script, /window\.addEventListener\("popstate", \(\) => \{\n[^\n]*\n\s+if \(takeJoin\(userId \? hashFor\(activeTab, sectionSignal\.value\) : ""\)\) \{ drawJoin\(\); return; \}\n\s+if \(!userId\) return;/);
  assert.match(script, /window\.addEventListener\("hashchange", \(\) => \{ if \(takeJoin\(userId \? hashFor\(activeTab, sectionSignal\.value\) : ""\)\) drawJoin\(\); \}\);/);
  // the browser's storage when it can be written, the page's own when it cannot
  assert.match(script, /const joinStore: JoinStore = \(\(\) => \{\n\s+try \{[^\n]*localStorage\.setItem\(probe, "1"\); localStorage\.removeItem\(probe\); return localStorage; \}\n\s+catch \{ return pageStore\(\); \}/);
});

test("the code goes to the database in the body of the two calls, and nowhere else: never a query string, a log or an address", () => {
  // one place sends it, as the argument the two functions take
  assert.match(script, /async function askJoin\(fn: "member_link_state" \| "claim_member_link", code: string\): Promise<unknown> \{\n\s+try \{ const \{ data, error \} = await supabase\.rpc\(fn, \{ p_code: code \}\); return error \? null : data; \}\n\s+catch \{ return null; \}/);
  assert.equal((page.match(/p_code/g) ?? []).length, 1);
  assert.equal((script.match(/askJoin\(/g) ?? []).length, 3, "its definition, the question and the press");
  assert.match(script, /afterState\(await askJoin\("member_link_state", joinCode\)\)/);
  assert.match(script, /afterClaim\(await askJoin\("claim_member_link", joinCode\)\)/);
  // no address on the page is built with it
  assert.equal(/[?&](join|p_code|code|link|member_link)=\$\{/.test(page), false);
  assert.equal(/[?&](join|p_code|member_link)=/.test(page), false);
  assert.equal(/searchParams\.(set|append)\(/.test(page), false);
  // every line that handles the code: none logs it, sends it anywhere else, or puts it in an address or in the page
  const body = (name) => { const at = script.indexOf(`function ${name}(`); return script.slice(at, script.indexOf("\n  }", at)).split("\n"); };
  const handling = [
    ...script.split("\n").filter((l) => /joinCode\b|joinCodeOf\(|keepJoin\(|keptJoin\(|askJoin\(|p_code/.test(l) && !/^\s*(\/\/|\*|\/\*)/.test(l)),
    ...body("takeJoin"), ...body("askJoin"),
  ];
  assert.equal(handling.length >= 16, true);
  for (const l of handling) assert.equal(/console\.|fetch\(|sendBeacon|window\.open|location\.(href|assign|replace)\b|searchParams|encodeURIComponent|href=|innerHTML|textContent|sessionStorage|document\.cookie|mark\(|\$\{code\}|\$\{joinCode\}/.test(l), false, l);
  // the only address written while a code is in hand is the page's own path
  assert.equal((script.match(/history\.replaceState\(null, "", location\.pathname \+ location\.search \+ restore\)/g) ?? []).length, 1);
  // and the module keeps it under its one key, in the store it is handed
  const mod = read("../src/my-health/join.ts");
  assert.equal(/console\.|fetch\(|location\.|document\.|window\./.test(mod.replace(/\/\*[\s\S]*?\*\/|\/\/[^\n]*/g, "")), false);
});

test("signed out, one line over the sign-in card; signed in, the panel at the top of the page, above every tab", () => {
  // the line: the card's first lines, above the Sign in / Create account switch, hidden until a code waits
  const card = page.slice(page.indexOf('<section id="auth"'), page.indexOf('<section id="pwreset"'));
  assert.match(card, /<p id="joinline" role="status" class="t-body mb-4 hidden [^"]*"><\/p>/);
  assert.equal(card.indexOf('id="joinline"') < card.indexOf('data-mode="signin"'), true);
  assert.match(script, /function showJoinLine\(\) \{\n\s+const waiting = !!keptJoin\(joinStore, Date\.now\(\)\);\n[^\n]*\n\s+const words = waiting \? JOIN_SIGN_IN : joinBroken \? JOIN_WORDS\.unknown : "";\n\s+\$\("joinline"\)\.textContent = words; show\("joinline", !!words\);/);
  // the panel: in the signed-in page's own column, after the team's strip and before the greeting and the tabs' content
  const home = page.slice(page.indexOf('<section id="home"'));
  const at = home.indexOf('<section id="joinpanel"');
  assert.equal(at > home.indexOf('id="previewline"') && at < home.indexOf('id="pagehead"') && at < home.indexOf('id="tab-overview"'), true);
  assert.match(home, /<section id="joinpanel" tabindex="-1" aria-labelledby="joinhead" aria-live="polite" class="mt-5 hidden max-w-3xl rounded-\[16px\] border border-border-strong bg-alt p-5"><\/section>/);
  // boot: the signed-in branch asks for this account; the signed-out branch takes the last account's panel off and draws the line
  assert.match(script, /show\("home", true\); show\("auth", false\);[^\n]*\n[^\n]*\n\s+void openJoin\(\);/);
  assert.match(script, /show\("keepline", !!waiting\);\n[^\n]*\n\s+closeJoin\(\); showJoinLine\(\);/);
  // nothing is drawn for anyone without a kept code, and the team's preview has no part in it
  assert.match(script, /joinCode = keptJoin\(joinStore, Date\.now\(\)\);\n[^\n]*\n\s+const broken = !joinCode && joinBroken;\n\s+joinBroken = false;\n\s+joinStage = joinCode \? "checking" : broken \? "unknown" : null;\n\s+paintJoin\(\);\n\s+if \(!joinCode\) return;/);
  assert.match(script, /if \(!joinStage\) \{ el\.classList\.add\("hidden"\); el\.innerHTML = ""; return; \}/);
  const block = script.slice(script.indexOf("// ── a member's one-time link: the line and the panel"), script.indexOf("mountReports("));
  assert.equal(/seenAs|viewAs|isTeam|previewline/.test(block), false);
});

test("the panel's type is the site's own classes: no size written by hand, no colour of its own", () => {
  const block = script.slice(script.indexOf("function paintJoin()"), script.indexOf("function closeJoin()"));
  assert.equal(/text-\[\d|font-size|style=|#[0-9a-fA-F]{3,8}\b|rgb\(/.test(block), false);
  for (const cls of ["t-title", "t-body", "t-small"]) assert.equal(block.includes(cls), true, cls);
  assert.equal(/text-\[\d/.test(page.match(/<p id="joinline"[^>]*>/)[0]), false);
  // every word in it comes from the module, escaped
  assert.equal((block.match(/\$\{esc\(/g) ?? []).length, 7);
  assert.equal(/>[A-Z][a-z]+ [a-z]+[^<$]*</.test(block), false, "no sentence is written into the panel's markup by hand");
});

test("the press, the answers, and the kept code", () => {
  // a settled link forgets the code; any other answer keeps it
  assert.match(script, /function settleJoin\(stage: JoinStage\) \{\n\s+if \(isFinal\(stage\)\) forgetJoin\(joinStore\);\n\s+joinStage = stage; paintJoin\(\);/);
  assert.equal((script.match(/forgetJoin\(/g) ?? []).length, 1, "nothing else forgets it");
  // the press cannot be made twice, and an answer for an account that has since signed out is dropped
  assert.match(script, /async function claimJoin\(\) \{\n\s+if \(!joinCode \|\| joinStage === "claiming"\) return;\n\s+const turn = \+\+joinTurn;\n\s+joinStage = "claiming"; paintJoin\(\);\n[^\n]*\n\s+if \(turn !== joinTurn\) return;\n\s+settleJoin\(stage\);\n\s+if \(stage === "on"\) freshenMembership\(\);/);
  // Close takes the panel off the page and leaves the code alone
  assert.match(script, /function closeJoin\(\) \{ joinTurn\+\+; joinStage = null; joinCode = null; paintJoin\(\); \}/);
  // "Not this account? Sign out" is the page's own sign-out, and that sign-out clears nothing of the link
  assert.match(script, /else if \(does === "signout"\) void signOut\(\);/);
  const signOut = script.slice(script.indexOf("async function signOut()"), script.indexOf('document.getElementById("signout")'));
  assert.match(signOut, /await supabase\.auth\.signOut\(\);\n\s+boot\(\);/);
  assert.equal(/join|localStorage\.clear/i.test(signOut), false);
  assert.equal(/(localStorage|sessionStorage)\.clear\(/.test(page), false);
});

test("after on: the page asks again what the account holds, and Set up Horizon opens the tab", () => {
  // the way boot asks it: the kept answers are dropped, the flags and the plan's line are read again
  assert.match(script, /function freshenMembership\(\) \{\n\s+const uid = userId;\n\s+forgetAccess\(\); forgetTester\(\);\n\s+void accessAnswer\(supabase as any, uid\)\.then\(\(a\) => \{\n\s+if \(userId !== uid \|\| a == null\) return;[^\n]*\n\s+const flags = accessFlags\(a\);\n\s+accountTester\.value = flags\.tester; accountTeam\.value = flags\.team; testerState\.value = "known"; remember\(uid, flags\);\n\s+\}\);\n\s+horizonView\.refresh\(\);\n\s+void settingsView\.refreshPlan\(true\);/);
  // the tab when the page knows the account has Horizon; otherwise the page is loaded again at Horizon's address, with no code in it
  assert.match(script, /function setUpHorizon\(\) \{\n\s+closeJoin\(\);\n\s+if \(horizonDoor\.value\) \{ setSectionState\("all"\); setTab\("horizon"\); window\.scrollTo\(\{ top: 0 \}\); return; \}\n\s+history\.replaceState\(null, "", location\.pathname \+ "#horizon"\);\n\s+location\.reload\(\);/);
  // boot's own road for an address on Horizon that arrives before the answer is still there
  assert.match(script, /if \(tab === "horizon" && !horizonDoor\.value\) \{ setTab\("overview"\); wantHorizon\(wanted\); return; \}/);
});

// ── the link is a page of its own (the founder's mock "Verve · joining Horizon from Skool", 29 December 2026) ──

test("signed out with a link waiting, the sign-in page is the link's own: the welcome, and two small lines under the card", () => {
  const card = page.slice(page.indexOf('<section id="auth"'), page.indexOf('<section id="pwreset"'));
  // what steps aside is named in the markup, and the two lines have their place after the card's status line
  assert.match(card, /<ol id="authstory" class="mt-1 hidden list-none flex-col gap-3\.5 p-0 lg:flex">/);
  assert.match(card, /<p id="authlogin" class="hidden [^"]*lg:block">The login is the one you use in the app\.<\/p>/);
  assert.match(card, /<p id="joinfoot" class="t-small mt-4 hidden text-text-3"><\/p>/);
  assert.equal(card.indexOf('id="joinfoot"') > card.indexOf('id="authmsg"'), true);
  // the line over the card calls it, so every way the line is drawn (boot, sign-out, a link on a page already open) draws the welcome too
  assert.match(script, /\$\("joinline"\)\.textContent = words; show\("joinline", !!words\);\n\s+joinWelcome\(waiting\);/);
  const fn = script.slice(script.indexOf("function joinWelcome(on: boolean)"), script.indexOf("function showJoinLine()") > script.indexOf("function joinWelcome(on: boolean)") ? script.indexOf("function showJoinLine()") : script.indexOf("/** One word from the database"));
  assert.match(fn, /kick\.textContent = JOIN_KICK; title\.textContent = JOIN_WELCOME;/);
  // the page's own heading is kept and put back when no link waits
  assert.match(fn, /authOwn \?\?= \{ kick: kick\.textContent \?\? "", title: title\.textContent \?\? "" \};/);
  assert.match(fn, /else if \(authOwn\) \{ kick\.textContent = authOwn\.kick; title\.textContent = authOwn\.title; authOwn = null; \}/);
  assert.match(fn, /show\("authlede", !on\);\n\s+\$\("authstory"\)\.classList\.toggle\("lg:flex", !on\);\n\s+\$\("authlogin"\)\.classList\.toggle\("lg:block", !on\);/);
  assert.match(fn, /\[JOIN_NO_APP, JOIN_ONLY_YOU\]/);
  // written as text, never as markup
  assert.equal(/innerHTML/.test(fn), false);
  // a coach's or a clinician's door does not take the heading from a member whose link waits
  assert.match(script, /You land on your patients: who shares a page with you, and what is due\.";\n\s+\}\n[^\n]*\n\s+if \(keptJoin\(joinStore, Date\.now\(\)\)\) joinWelcome\(true\);/);
});

test("signed in, the panel is the whole page while it is up, and the page is back on Close", () => {
  // one attribute on the signed-in page, set from whether there is a stage; the styles hide the rest
  assert.match(script, /function paintJoin\(\) \{\n\s+const el = \$\("joinpanel"\);\n[^\n]*\n\s+\$\("home"\)\.toggleAttribute\("data-joinpage", !!joinStage\); paintStart\(\);\n\s+if \(!joinStage\)/);
  assert.equal((script.match(/data-joinpage/g) ?? []).length, 2, "set in one place; the other is its comment");
  const styles = page.slice(page.indexOf("<style is:global>"), page.indexOf("</style>", page.indexOf("<style is:global>")));
  assert.match(styles, /#home\[data-joinpage\] #mhside, #home\[data-joinpage\] #previewline, #home\[data-joinpage\] #joinpanel ~ \*, #home\[data-joinpage\] ~ #loading \{ display: none !important; \}/);
  // the page's own "Reading your numbers" line is after the signed-in page, in the same <main>: it steps aside too
  assert.match(page, /<\/section>\s*<p id="loading" class="[^"]*">Checking your session…<\/p>\s*<\/main>/);
  assert.match(styles, /#home\[data-joinpage\] #joinpanel \{ margin: 28px auto 0; max-width: 520px; \}/);
  // everything the page draws for a person comes after the panel in the same column, so the one rule covers it
  const home = page.slice(page.indexOf('<section id="home"'));
  for (const id of ["startlist", "pagehead", "tab-overview", "tab-horizon", "tab-settings"]) assert.equal(home.indexOf(`id="${id}"`) > home.indexOf('<section id="joinpanel"'), true, id);
  // the greeting is by the name the page greets with
  assert.match(script, /const p = joinPanel\(joinStage, userEmail, firstNameSignal\.value\);/);
});

test("after the press the team is told once, and nothing on the page waits for it", () => {
  assert.match(script, /if \(stage === "on"\) freshenMembership\(\);\n[^\n]*\n\s+if \(stage === "on" \|\| stage === "yours"\) void tellJoined\(supabase as any\);/);
  assert.equal((script.match(/tellJoined\(/g) ?? []).length, 1);
  const api = read("../src/my-health/horizon/api.ts");
  assert.match(api, /export async function tellJoined\(sb: SupabaseClient\): Promise<void> \{\n\s+await callHorizon\(sb, \{ action: "joined" \}\);\n\}/);
  // the one call carries the action and nothing of the link: the function reads who is asking from the sign-in
  assert.equal(/joined[^\n]*(code|join)/i.test(api.slice(api.indexOf("export async function tellJoined"), api.indexOf("const fail ="))), false);
});
