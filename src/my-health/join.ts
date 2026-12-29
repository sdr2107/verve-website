/**
 * A member's one-time link: the code it carries, where the code waits while the person signs in, and the words
 * the page says for each answer.
 *
 * The founder, 9 December 2026: one-time link per member in the welcome message; sharing it should not work,
 * reusing it should not work. Each new member is sent one address, https://verve-app.health/my-health#join-<code>.
 * They open it, sign in with the account they use in the Verve app, press one button, and that account is put on
 * the members' list.
 *
 * 28 and 29 December 2026, the founder: membership is Horizon, and Pro in the app is separate, bought in the app by
 * whoever wants it. So no word here says "Pro". The link is a page of its own (his mock "Verve · joining Horizon
 * from Skool", boards 03 to 05): signed out, the sign-in page says only "Welcome. Your Horizon is ready."; signed
 * in, one question and one button, "Start my Horizon"; after the press, the short list of what is left
 * (./horizon/startList.ts).
 *
 * The database decides everything, and answers each call with one word: member_link_state says what a link is and
 * changes nothing; claim_member_link uses it. This file holds no rule of its own about who is a member. It reads
 * those words and says them in plain English.
 *
 *   THE CODE          32 hex characters after "#join-". That part of an address is never sent to the server the
 *                     page comes from, and the page takes it off the address as soon as it has read it, so a
 *                     refresh, a bookmark or a copied address does not carry it. It goes to the database in the
 *                     body of the two calls and nowhere else: never a query string, a log line or an error report.
 *   A DAMAGED LINK    "#join-" with a code that is not one: cut short when it was copied, or with a full stop from the
 *                     message stuck on its end. It is taken off the address like a good one and said once as
 *                     "not one of ours", so the person is not left on a page that says nothing.
 *   WHILE SIGNING IN  A trip to Apple or Google, or a link in an email, comes back to /my-health/ without the
 *                     "#join-" part. So the code waits in this browser under one key, with the time it was kept,
 *                     and a code kept 24 hours ago or more is not there. Signing out does not clear it: a person
 *                     who signed in with the wrong account signs out and in again, and the link is still theirs.
 *   WHEN IT IS DONE   An answer that settles the link (on, yours, member, used, expired, unknown) forgets the
 *                     code. One the person can still put right (no confirmed email, an address under another
 *                     account, a call that did not go through) keeps it.
 *   NOT GONE THROUGH  "signed_out", a call that failed, and any word this page does not know all read the same
 *                     way: nothing was changed, and the button is back. The two functions not being in the
 *                     database yet is one of those failures, so the page is calm before they are.
 *
 * Pure but for the storage and the clock it is handed, so tests/join.test.mjs runs it under node. The two calls
 * and the panel are in ../pages/my-health.astro.
 */

export type JoinStore = { getItem(key: string): string | null; setItem(key: string, value: string): void; removeItem(key: string): void };

/** The one key the code waits under in this browser. */
export const JOIN_KEY = "verve-join";
/** How long a kept code waits: long enough for a sign-in by email, short enough that it is not left lying in a browser. */
export const JOIN_KEEP_MS = 24 * 60 * 60 * 1000;

const CODE = /^[0-9a-f]{32}$/;

/** The code in "#join-<32 hex characters>", in lower case. Any other hash, a shorter code and a code that is not hex are null. */
export function joinCodeOf(hash: unknown): string | null {
  const found = /^#join-([0-9a-f]{32})$/i.exec(typeof hash === "string" ? hash : "");
  return found ? found[1].toLowerCase() : null;
}

/** An address that set out to be a member's link ("#join-…") and whose code is not one. Nothing is kept for it. */
export const brokenJoinHash = (hash: unknown): boolean => typeof hash === "string" && /^#join-/i.test(hash) && joinCodeOf(hash) === null;

/** Keep the code for the sign-in's round trip, with the time it was kept. Anything that is not a code is not kept. */
export function keepJoin(code: string, store: JoinStore | null, nowMs: number): void {
  if (!store || !CODE.test(code)) return;
  try { store.setItem(JOIN_KEY, JSON.stringify({ code, at: nowMs })); } catch { /* the browser keeps nothing: the page holds it instead (pageStore) */ }
}

/**
 * The kept code, or null: nothing kept, not a code, or kept 24 hours ago or more. What is there and is no longer a
 * code this page would use is taken out of the store, so an old one is not left in the browser.
 */
export function keptJoin(store: JoinStore | null, nowMs: number): string | null {
  if (!store) return null;
  let raw: string | null;
  try { raw = store.getItem(JOIN_KEY); } catch { return null; }
  if (raw == null) return null;
  let kept: unknown = null;
  try { kept = JSON.parse(raw); } catch { /* not ours */ }
  const o = kept && typeof kept === "object" ? (kept as { code?: unknown; at?: unknown }) : null;
  // a day either side of now: a clock put back by a minute does not lose the code, one a day out does
  if (o && typeof o.code === "string" && CODE.test(o.code) && typeof o.at === "number" && Number.isFinite(o.at) && Math.abs(nowMs - o.at) < JOIN_KEEP_MS) return o.code;
  forgetJoin(store);
  return null;
}

/** The link is settled, or the code is too old: nothing of it stays in this browser. */
export function forgetJoin(store: JoinStore | null): void {
  if (!store) return;
  try { store.removeItem(JOIN_KEY); } catch { /* fine */ }
}

/**
 * A store that lasts as long as the page. Where the browser will keep nothing (a private window with storage
 * off), the code is still held through a sign-in that does not leave the page: a password, or a code typed in.
 */
export function pageStore(): JoinStore {
  const held = new Map<string, string>();
  return { getItem: (k) => held.get(k) ?? null, setItem: (k, v) => { held.set(k, v); }, removeItem: (k) => { held.delete(k); } };
}

// ── the words ─────────────────────────────────────────────────────────────

/** Signed out with a link waiting: what the sign-in page says in place of its own words (board 03). */
export const JOIN_KICK = "Verve Horizon";
export const JOIN_WELCOME = "Welcome. Your Horizon is ready.";
/** The one line over the sign-in card. */
export const JOIN_SIGN_IN = "Sign in with the account you use in the Verve app. Horizon is then switched on for that account.";
/** Two small lines under the card. */
export const JOIN_NO_APP = "Not got the app yet? Get it first and sign in there. Then open your link again.";
export const JOIN_ONLY_YOU = "This link is only for you. It works once, within 30 days.";
/** Signed in, over the offer (board 04). */
export const JOIN_HEADING = "Is this your account?";
/** Over every answer that is not the offer. */
export const JOIN_HEADING_SAID = "Your Horizon";
export const signedInAs = (email: string): string => `Signed in as ${email}.`;
export const JOIN_CHECK = "Check it is the address in the Verve app: Settings, then Profile.";
export const JOIN_BUTTON = "Start my Horizon";
/** What the one press does, under the button. */
export const JOIN_PRESS = "One press switches Horizon on for this account, ends your link and takes you to your set-up.";
/** On the button while the database is asked, and in the panel while it is first read. */
export const JOIN_WAITING = "One moment";
export const JOIN_SIGN_OUT = "Not this account? Sign out";
export const JOIN_HORIZON_BUTTON = "Set up Horizon";
export const JOIN_APP_LINE = "Keep the Verve app signed in with this account. It sends your data to Horizon.";
export const JOIN_CLOSE = "Close";
export const JOIN_FAILED = "That did not go through. Nothing was changed. Try again in a minute.";

/** What the database's eight words, and a call that did not go through, mean to the person. */
export const JOIN_WORDS = {
  on: "You are in. Horizon is on for this account.",
  yours: "This link is already used by this account. Horizon is on.",
  member: "This account is already a member. Horizon is on.",
  used: "This link has already been used. Each link works once, for one account. Ask for a new one on Skool.",
  expired: "This link has expired. Ask for a new one on Skool.",
  unknown: "This link is not one of ours. Check that you opened all of it.",
  no_email: "This account has no confirmed email address yet. Confirm it, then open your link again.",
  ask: "This address is on the members' list under another account. Nothing was changed. Send a message on Skool and it is sorted by hand.",
  failed: JOIN_FAILED,
} as const;
export type JoinSaid = keyof typeof JOIN_WORDS;

const said = (word: unknown): word is JoinSaid => typeof word === "string" && Object.prototype.hasOwnProperty.call(JOIN_WORDS, word);
/** The words for an answer. A word this page does not know reads as a call that did not go through. */
export const joinWords = (answer: unknown): string => (said(answer) ? JOIN_WORDS[answer] : JOIN_FAILED);

// ── what the page is showing ──────────────────────────────────────────────

/**
 * Where the panel stands: the first question on its way, the offer, the press on its way, or what was answered
 * (the database's eight words, and "failed" for a call that did not go through).
 */
export type JoinStage = "checking" | "open" | "claiming" | JoinSaid;

/** What member_link_state may say that the page shows. It changes nothing, so it never says "on". */
const STATE_SAYS: readonly string[] = ["open", "yours", "used", "expired", "unknown"];
/** What claim_member_link may say that the page shows. */
const CLAIM_SAYS: readonly string[] = ["on", "yours", "member", "used", "expired", "unknown", "no_email", "ask"];

/** member_link_state's word as a stage. "signed_out", no answer (the call failed) and any other word are "failed". */
export const afterState = (word: unknown): JoinStage => (typeof word === "string" && STATE_SAYS.includes(word) ? (word as JoinStage) : "failed");
/** claim_member_link's word as a stage, by the same rule. */
export const afterClaim = (word: unknown): JoinStage => (typeof word === "string" && CLAIM_SAYS.includes(word) ? (word as JoinStage) : "failed");

/** The answers that settle the link: the code is forgotten once one of them is on the page. */
export const JOIN_FINAL: readonly JoinStage[] = ["on", "yours", "member", "used", "expired", "unknown"];
export const isFinal = (stage: JoinStage): boolean => JOIN_FINAL.includes(stage);

export type JoinPanel = {
  heading: string;
  /** The sentences under the heading, in order. */
  lines: string[];
  /** A try that did not go through: said over the button, which is back. */
  trouble: string | null;
  /** The one button: its words, what it does, and whether it can be pressed. */
  button: { label: string; does: "claim" | "horizon"; disabled: boolean } | null;
  /** The way out for a person signed in with the wrong account, while the link is still theirs to use. */
  signOut: { label: string; disabled: boolean } | null;
  /** One quiet line at the foot. */
  quiet: string | null;
  /** The control that takes the panel off the page: on every answer that leaves nothing to press for the link. */
  close: string | null;
  /** After the press: the page draws the list of what is left under the heading (./horizon/startList.ts), and its last row carries the button. */
  list: boolean;
};

/** "You are in, Alexa." with the name the account is greeted by; "You are in." with none. */
export const youAreIn = (name: string): string => { const who = name.replace(/\s+/g, " ").trim(); return who ? `You are in, ${who}.` : "You are in."; };

/**
 * The panel for a stage, as words and controls; the page only draws it. There is never a control that does
 * nothing: the offer has its button and the way out, every answer has Close, and "on" has the list of what is
 * left, whose last row is the next step.
 */
export function joinPanel(stage: JoinStage, email: string, name = ""): JoinPanel {
  const base: JoinPanel = { heading: JOIN_HEADING_SAID, lines: [], trouble: null, button: null, signOut: null, quiet: null, close: null, list: false };
  if (stage === "checking") return { ...base, quiet: JOIN_WAITING };
  if (stage === "open" || stage === "claiming" || stage === "failed") {
    const waiting = stage === "claiming";
    return {
      ...base,
      heading: JOIN_HEADING,
      // an account with no address has nothing to name; the database then answers "no_email"
      lines: [...(email ? [signedInAs(email)] : []), JOIN_CHECK],
      trouble: stage === "failed" ? JOIN_FAILED : null,
      button: { label: waiting ? JOIN_WAITING : JOIN_BUTTON, does: "claim", disabled: waiting },
      signOut: { label: JOIN_SIGN_OUT, disabled: waiting },
      quiet: JOIN_PRESS,
    };
  }
  // the list's own first row says Horizon is on, so the sentence is not said twice
  if (stage === "on") return { ...base, heading: youAreIn(name), quiet: JOIN_APP_LINE, close: JOIN_CLOSE, list: true };
  return { ...base, lines: [joinWords(stage)], close: JOIN_CLOSE };
}
