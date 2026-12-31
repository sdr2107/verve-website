// Horizon on the landing page, the button to the community in the top bar, and sign-in on the Horizon page
// (30 December 2026). The founder's mock "Verve · Horizon on the landing page", six boards, and his words: "lets show
// the horizon on the website landing page"; "i want 'Join my Skool community' as the fourth tab on the top right of
// website - clicking on that should take the user directly to about my page of skool"; "you can fold the sign in page
// inside of horizon". Read from the source, and from the two small modules the pages share. `npm test`.
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { ACCOUNT_PATH, HEADER_JOIN, HORIZON_PAGE_LINKED, HORIZON_PAGE_PATH, JOIN_LABEL, LANDING_HORIZON_BAND, NAV, SIGN_IN_ON_HORIZON } from "../src/data/site.ts";
import { HORIZON_COMES_WITH, HORIZON_HEAD, HORIZON_LEDE, HORIZON_PILLARS, HORIZON_SAMPLE, SIGNED_IN_CARD, SIGN_IN_CARD } from "../src/data/horizon-words.ts";
import { SESSION_EVENT, cell, horizonMember, signedInButton } from "../src/lib/horizon-page.ts";
import { COMMUNITY_URL } from "../src/data/community.ts";
import { HORIZON_PUBLIC } from "../src/data/story.ts";

const read = (p) => readFileSync(new URL(p, import.meta.url), "utf8");
const header = read("../src/components/SiteHeader.astro");
const bar = header.slice(header.indexOf("<header"), header.indexOf("</header>"));
const band = read("../src/components/HorizonBand.astro");
const card = read("../src/components/HorizonSignIn.astro");
const landing = read("../src/pages/index.astro");
const horizon = read("../src/pages/horizon.astro");
/** A source file without its comments: what is drawn and what runs. */
const bare = (s) => s.replace(/\/\*[\s\S]*?\*\//g, "").replace(/<!--[\s\S]*?-->/g, "").replace(/^\s*\/\/.*$/gm, "");

test("the three switches are on, and each is one value", () => {
  assert.equal(SIGN_IN_ON_HORIZON, true);
  assert.equal(HEADER_JOIN, true);
  assert.equal(LANDING_HORIZON_BAND, true);
  assert.equal(JOIN_LABEL, "Join my Skool community");
  // the gate is another switch, and this work does not touch it
  assert.equal(HORIZON_PUBLIC, false);
});

// ── the top bar ──

test("the bar ends in one outlined button to the community's About page, in a new tab", () => {
  assert.equal(COMMUNITY_URL, "https://www.skool.com/evidence-based-fitness-3586/about");
  assert.match(bar, /\{!bare && HEADER_JOIN && \(\s*<a\s+href=\{COMMUNITY_URL\}\s+target="_blank"\s+rel="noopener"\s+data-nav="join"/);
  assert.equal((bar.match(/data-nav="join"/g) ?? []).length, 1);
  assert.match(bar, /\{JOIN_LABEL\}\s*<\/a>/);
  // outlined, not filled: the page's own first button stays the loudest thing on it
  const pill = bar.slice(bar.indexOf('data-nav="join"'), bar.indexOf("{JOIN_LABEL}"));
  assert.match(pill, /rounded-full border-\[1\.5px\] border-accent /);
  assert.doesNotMatch(pill, /bg-accent /);
  // it comes after the places and the account entry: the fourth thing a stranger reads
  assert.ok(bar.indexOf('data-nav="join"') > bar.indexOf('data-nav="signin"'));
  assert.deepEqual(NAV.map((l) => l.label), ["How it works", "Science", "Horizon"]);
  // on a page with a back link the phone's bar has no room for it; nor has a tablet's bar beside a breadcrumb, where
  // the page's own name gives way first and the places it sits under keep their words
  assert.match(pill, /back && "max-md:hidden",\s*crumb\.length > 0 && "md:max-lg:hidden",/);
  assert.match(bar, /<span class:list=\{\["hidden min-w-0 items-center gap-2\.5 md:flex", c\.href && "shrink-0"\]\}>/);
});

test("a stranger reads no 'Sign in' in the bar; a person this browser has a session for reads 'My health'", () => {
  // served hidden, so nothing flashes before the script has looked
  assert.match(bar, /\(back \|\| SIGN_IN_ON_HORIZON\) && "max-md:hidden",\s*SIGN_IN_ON_HORIZON && "hidden",/);
  assert.match(bar, /<span data-account-label>\{SIGN_IN_ON_HORIZON \? "My health" : "Sign in"\}<\/span>/);
  // on a phone the entry is one more place in the row under the name
  assert.match(bar, /\{SIGN_IN_ON_HORIZON && \(\s*<a\s+href=\{ACCOUNT_PATH\}\s+data-account\s+data-account-phone/);
  assert.match(bar, /class:list=\{\["vrv-nav-phone hidden /);
  assert.match(header, /\.vrv-nav-phone \{ display: inline-flex;/);
  // the script shows both only where a session is kept, and hears the Horizon page's card
  assert.match(header, /<script is:inline define:vars=\{\{ sessionKey, onHorizon: SIGN_IN_ON_HORIZON \}\}>/);
  // since 31 December 2026 an account Horizon is on for is not shown it either: its bar has one door, "Horizon"
  // (tests/member-bar.test.mjs has the rule)
  assert.match(header, /if \(onHorizon\) entries\[i\]\.classList\.toggle\("hidden", !d\.account\);/);
  assert.match(header, /document\.addEventListener\("verve:session", name\);/);
  assert.equal(SESSION_EVENT, "verve:session");
});

// ── the landing page ──

test("the band is third on the landing page: after what the studies found, before what Verve reads", () => {
  assert.match(landing, /const horizonBand = LANDING_HORIZON_BAND && HORIZON_PAGE_LINKED;/);
  const found = landing.indexOf(">What the studies found<"), at = landing.indexOf("{horizonBand && <HorizonBand />}"), reads = landing.indexOf(">What Verve reads<");
  assert.ok(found > 0 && at > found && reads > at);
  assert.equal(HORIZON_PAGE_LINKED, true);
});

test("the band says what Horizon is in the Horizon page's own words, with the three pillars in his order", () => {
  assert.match(band, /<h2 id="horizonband" class="[^"]*">\{HORIZON_HEAD\}<\/h2>\s*<p class="[^"]*">\{HORIZON_LEDE\}<\/p>/);
  assert.match(horizon, /<h1 class=\{h1\}>\{HORIZON_HEAD\}<\/h1>\s*<p class="[^"]*">\{HORIZON_LEDE\}<\/p>/);
  assert.deepEqual(HORIZON_PILLARS.map((p) => p.name), ["Fitness", "Nutrition", "Accountability"]);
  assert.deepEqual(HORIZON_PILLARS.map((p) => p.line), [
    "A fitness test at the start, and again at week 12.",
    "Lessons on food, built on research and evidence.",
    "Your week by email every Monday, and a call every Monday evening.",
  ]);
  assert.equal(HORIZON_COMES_WITH, "Horizon comes with the community: Lead a healthy lifestyle, on Skool.");
});

test("the band has ONE button, 'See Horizon', to the Horizon page: the way to join is the bar's", () => {
  const drawn = bare(band);
  assert.equal((drawn.match(/<a /g) ?? []).length, 1);
  assert.match(drawn, /<a href=\{HORIZON_PAGE_PATH\} [^>]*>See Horizon<\/a>/);
  assert.equal(HORIZON_PAGE_PATH, "/horizon");
  assert.doesNotMatch(drawn, /COMMUNITY_URL|skool\.com|Join on Skool/);
});

test("the sample is a made-up member, says so, and adds up", () => {
  assert.match(band, />Sample figures<\/span>/);
  const { dose, climb, steps } = HORIZON_SAMPLE;
  assert.equal(dose.done - dose.before, dose.gain, "the gain is this week less the same days last week");
  assert.equal(climb.all.at(-1), climb.total);
  assert.equal(climb.total - climb.before[climb.all.length - 1], climb.gain);
  assert.equal(climb.all.length, climb.days.indexOf(climb.today) + 1, "drawn up to today");
  assert.equal(climb.before.length, 7);
  climb.all.forEach((v, i) => { assert.ok(climb.zone2[i] <= v, "zone 2 is part of the whole"); if (i) assert.ok(v >= climb.all[i - 1], "minutes only add up"); });
  climb.before.forEach((v, i) => { if (i) assert.ok(v >= climb.before[i - 1]); });
  assert.deepEqual(steps.map((s) => s.label), ["Questionnaire", "Initial assessment", "Set target", "Weeks 1 to 12", "Final assessment"]);
  assert.equal(steps.filter((s) => s.state === "now").length, 1);
  // on a phone the five steps are left out, as the mock's board 02 does
  assert.match(band, /class="hidden [^"]*sm:flex[^"]*" data-horizon-steps/);
  // figures in the site's two figure styles only
  const sizes = [...bare(band).matchAll(/class(?::list)?=["{][^>]*?(t-figure(?:-row)?)\b/g)].map((m) => m[1]);
  assert.ok(sizes.length >= 2);
  assert.doesNotMatch(bare(band).replace(/<svg[\s\S]*?<\/svg>/g, ""), /font-mono[^"]*text-\[(1[6-9]|[2-9]\d)px\]/, "no figure in a size of its own");
});

test("no price, no promise, and no dash or exclamation mark in any of the new words", () => {
  const words = [HORIZON_HEAD, HORIZON_LEDE, HORIZON_COMES_WITH, JOIN_LABEL, ...HORIZON_PILLARS.flatMap((p) => [p.name, p.line]),
    ...Object.values(SIGN_IN_CARD), SIGNED_IN_CARD.eyebrow, SIGNED_IN_CARD.member, SIGNED_IN_CARD.other, ...SIGNED_IN_CARD.notOn,
    HORIZON_SAMPLE.goal, HORIZON_SAMPLE.when, ...HORIZON_SAMPLE.steps.map((s) => s.label)];
  for (const w of words) {
    assert.doesNotMatch(w, /[—–!]| - /, w);
    assert.doesNotMatch(w, /[$€£₹]|\bprice|\bfree\b|guarantee|\bmet\b/i, w);
  }
  assert.match(HORIZON_LEDE, /Verve promises no result\./);
});

// ── the Horizon page ──

test("the Horizon page carries the sign-in card: beside the words on a desktop, after 'how to get it' on a phone", () => {
  assert.match(horizon, /\{SIGN_IN_ON_HORIZON && <div class="lg:col-start-2 lg:row-span-2 lg:row-start-1"><HorizonSignIn \/><\/div>\}/);
  // in the source's order: the words and how to get it, the card, then the guidance line and the letter's box (the box is switched off: HORIZON_PAGE_LETTER)
  const closed = horizon.indexOf("data-horizon-community"), at = horizon.indexOf("<HorizonSignIn />"), letter = horizon.indexOf("<LetterBox ");
  assert.ok(closed > 0 && at > closed && letter > at);
  // a phone reads one line that jumps to the card, since the card is a scroll away there
  assert.match(horizon, /<a href="#sign-in" class="[^"]*lg:hidden" data-hz-jump>\{SIGN_IN_CARD\.jump\}<\/a>/);
  assert.match(card, /<section id="sign-in" [^>]*data-horizon-signin data-account-path=\{ACCOUNT_PATH\}/);
  assert.equal(SIGN_IN_CARD.jump, "Already a member? Sign in");
  // the questions stay under the two columns, and stay served hidden
  assert.match(horizon, /<div class:list=\{\["flex flex-col gap-7", below\]\} data-horizon-open hidden=\{!HORIZON_PUBLIC\}>\s*<div id="questions"/);
});

test("the card: Apple, Google, or email with a password or a code. No 'Create account'", () => {
  assert.equal(SIGN_IN_CARD.eyebrow, "Members");
  assert.equal(SIGN_IN_CARD.head, "Sign in to your Horizon");
  assert.equal(SIGN_IN_CARD.how, "Sign in the same way you do in the Verve app: Apple, Google or email.");
  assert.equal(SIGN_IN_CARD.justJoined, "Just joined? Open the link in your welcome email first.");
  const drawn = bare(card);
  // Apple and Google are started by My health's own page, which keeps their bookkeeping in one place
  assert.match(drawn, /<a href=\{`\$\{ACCOUNT_PATH\}\/\?start=apple`\} class=\{second\} data-hz-door="apple">/);
  assert.match(drawn, /<a href=\{`\$\{ACCOUNT_PATH\}\/\?start=google`\} class=\{second\} data-hz-door="google">/);
  assert.match(read("../src/pages/my-health.astro"), /searchParams\.get\("start"\)/);
  assert.match(drawn, /supabase\.auth\.signInWithPassword\(\{ email: address, password: password\.value \}\)/);
  // a code is sent only to an address that already has an account: this card makes nobody
  assert.match(drawn, /supabase\.auth\.signInWithOtp\(\{ email: address, options: \{ shouldCreateUser: false, emailRedirectTo: back \} \}\)/);
  assert.match(drawn, /supabase\.auth\.resetPasswordForEmail\(address, \{ redirectTo: back \}\)/);
  assert.match(drawn, /supabase\.auth\.verifyOtp\(\{ email: codeEmail, token, type: recovering \? "recovery" : "email" \}\)/);
  assert.match(drawn, /const back = `\$\{location\.origin\}\$\{accountPath\}\/`;/);
  assert.doesNotMatch(drawn, /Create account|create an account|signUp\(|shouldCreateUser: true/i);
  assert.match(drawn, />Forgot password</);
  assert.match(drawn, />Email me a code</);
  assert.match(drawn, /<a href=\{`\$\{HELP_PATH\}\/#signing-in`\} [^>]*data-hz-help>Trouble signing in\?<\/a>/);
  assert.match(drawn, /<p class="[^"]*">\{C\.justJoined\}<\/p>/);
  // nothing personal goes into an address
  assert.doesNotMatch(drawn, /[?&](email|address|token|code)=/);
});

test("signed in, the card is one button: a member opens their Horizon, anyone else opens My health and reads why", () => {
  const words = { member: SIGNED_IN_CARD.member, other: SIGNED_IN_CARD.other };
  assert.deepEqual(signedInButton(true, ACCOUNT_PATH, words), { label: "Open my Horizon", href: "/my-health/#horizon", notOn: false });
  assert.deepEqual(signedInButton(false, ACCOUNT_PATH, words), { label: "Open My health", href: "/my-health/", notOn: true });
  // not known yet, or an ask that failed: no verdict is printed about anyone
  assert.deepEqual(signedInButton(null, ACCOUNT_PATH, words), { label: "Open My health", href: "/my-health/", notOn: false });
  assert.deepEqual([...SIGNED_IN_CARD.notOn], [
    "Horizon is not on for this account.",
    "Signed in another way in the app? Sign out and use that one.",
    "Not a member yet? Horizon comes with the community.",
  ]);
  assert.match(card, /<div class="[^"]*" data-hz-noton hidden>/, "served hidden");
  assert.match(card, /<a href=\{`\$\{ACCOUNT_PATH\}\/`\} class=\{primary\} data-hz-open data-member=\{D\.member\} data-other=\{D\.other\}>\{D\.other\}<\/a>/);
  assert.match(card, /<button type="button" [^>]*data-hz-signout>Sign out<\/button>/);
});

test("the card and the page's gate share one answer, and the gate asks again after every sign-in and sign-out", () => {
  // one value, told to whoever watches, at once and on every change
  const c = cell(null), seen = [];
  c.watch((v) => seen.push(v));
  c.set(true); c.set(false);
  assert.deepEqual(seen, [null, true, false]);
  assert.equal(c.get(), false);
  assert.equal(horizonMember.get(), null, "nobody is a member until the database says so");
  assert.match(card, /horizonMember\.watch\(/);
  assert.match(horizon, /const drawn = \(yes: boolean\) => \{ show\(yes\); horizonMember\.set\(yes\); \};/);
  // the last answer is put away first, so the account that just signed in is asked about, not the one before it
  assert.match(horizon, /document\.addEventListener\(SESSION_EVENT, \(\) => \{ forgetTester\(\); show\(false\); horizonMember\.set\(null\); void gate\(\); \}\);/);
  assert.match(card, /const tell = \(\) => document\.dispatchEvent\(new Event\(SESSION_EVENT\)\);/);
});

test("signing out on the card clears what My health clears with a session", () => {
  const out = card.slice(card.indexOf('q<HTMLButtonElement>("[data-hz-signout]")'));
  assert.match(out, /await clearDocuments\(id\)/);
  assert.match(out, /clearSetup\(\); forgetAccess\(\); forgetTester\(\); if \(id\) forgetKnown\(id\);/);
  assert.match(out, /await supabase\.auth\.signOut\(\)/);
  assert.ok(out.indexOf("clearDocuments(id)") < out.indexOf("supabase.auth.signOut()"), "what was kept goes first");
  // My health's own list, so the two cannot drift apart unnoticed
  const mine = read("../src/pages/my-health.astro");
  for (const call of ["clearDocuments(", "clearSetup()", "forgetAccess()", "forgetTester()", "forgetKnown("]) assert.ok(mine.includes(call), `My health clears ${call}`);
});

test("My health keeps its own sign-in card: a member's link, the app and old bookmarks still land on one", () => {
  const mine = read("../src/pages/my-health.astro");
  assert.match(mine, /id="auth"/);
  assert.match(mine, /signInWithPassword/);
});
