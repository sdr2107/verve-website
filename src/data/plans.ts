/**
 * Plans — one login, three plans.
 *
 * Every person has their own login. A plan sits on whoever pays and decides
 * how many people they can see and how deep; it never decides what anyone
 * else must allow. Consent is free on every plan.
 *
 * A paid seat is a paid seat (2026-10-31): Pro is the same plan here and in
 * the app, and every seat a plan pays for — the five of a Max, the coach and
 * each client of an Enterprise — carries that person's app Pro. Nobody is
 * charged twice for one person. The app never mentions these plans.
 *
 * Prices are null until the business is registered and the numbers are
 * chosen: the page then prints "price to be set" and offers no checkout.
 * Two flags gate the whole thing: PLANS_OPEN puts the page in the nav and
 * lets checkout run; PLANS_ENFORCED makes My health and the reader hold
 * people to their plan. Both off, nothing changes for anyone.
 */

import { HORIZON_PUBLIC } from "./story.ts";

/** On from 2026-10-31: the page is in the nav with its prices still to be set; a plan without a price cannot be chosen. */
export const PLANS_OPEN = true;
/**
 * Off from 21 November 2026 (the founder: "make the plans page on the website only visible for me and hide it from
 * the live website. We will make it live after we add payments. Dont delete the code for it."). While it is off:
 * the page is out of the top bar and the footer, asks search engines to leave it out, and shows its chart only to
 * a test account (programme_testers). Anyone else who opens /plans reads that plans are not open yet. No public
 * page links to it. Nothing was deleted: turn this on the day payments open.
 *
 * It hides the page from the website's visitors. It is not a secret: the chart is still in the page's source and in
 * this public repository.
 */
export const PLANS_PAGE_PUBLIC = false;
/**
 * Whether the website offers its own 14 days of Pro. Off from 29 December 2026 (the founder, asked whether the button
 * "Start 14 days of Pro, no card" should go: "yes"). While it is off: Settings › Plan and billing draws no such button,
 * "Keep it" puts the number on the page and starts no trial, and the landing page and the first-number box do not name
 * it (my-health/account.ts trialOffered; pages/index.astro; components/FirstNumber.astro). A trial that is running
 * keeps its end date and its two emails. The app's own trial, in the App Store and on Google Play, is another thing
 * and is not touched.
 *
 * It hides the offer. The database's start_web_trial() is as it was, so this is not a refusal of a call made by hand.
 * Nothing was deleted: true brings the offer back on every one of those surfaces.
 */
export const WEB_TRIAL_OFFERED: boolean = false;
/** What the landing page says of Pro while the website has no trial and no price of its own: where Pro is bought. The trial's closing email says the same (METTracker supabase/functions/horizon/trial.ts). */
export const PRO_VIA_THE_APP = "Pro bought in the Verve app works here too, on the same sign-in.";
/** Where a public page sends someone who asks what is free and what is Pro while the plans page is hidden: the manual's own section. */
export const FREE_AND_PRO_PATH = "/how-it-works#free-and-pro";
export const PLANS_ENFORCED = false;
/** "The Guide's read" (was "In Verve's words") on the In depth tab: on from 26 Oct 2026 (the policy names it; the function secret DEPTH_SUMMARY_OPEN=true). */
export const AI_SUMMARY_OPEN = true;
/** The yearly price is twelve months less this many. */
export const YEARLY_MONTHS_FREE = 2;

export type PlanKey = "free" | "pro" | "max" | "enterprise";
export type Period = "monthly" | "yearly";
export type Currency = "inr" | "usd";

export interface Plan {
  key: PlanKey;
  name: string;
  tagline: string;
  /** A month, in whole currency units; null = not set yet. Yearly is derived. */
  monthly: Record<Currency, number | null>;
  /** Each further person a month; null = none allowed, or not set. */
  extra: Record<Currency, number | null>;
  /** People included besides you. */
  peopleIncluded: number;
  /** The most people in all, you included; null = no cap. */
  peopleMax: number | null;
  /** What the extra people are called on this plan. */
  peopleWord: string;
  cta: string;
  highlight?: boolean;
}

export const PLANS: Plan[] = [
  { key: "free", name: "Free", tagline: "For a look", monthly: { inr: 0, usd: 0 }, extra: { inr: null, usd: null }, peopleIncluded: 1, peopleMax: 2, peopleWord: "person", cta: "Start free" },
  { key: "pro", name: "Pro", tagline: "Your own page, in full", monthly: { inr: null, usd: null }, extra: { inr: null, usd: null }, peopleIncluded: 1, peopleMax: 2, peopleWord: "person", cta: "Choose Pro" },
  { key: "max", name: "Max", tagline: "Your family, up to five", monthly: { inr: null, usd: null }, extra: { inr: null, usd: null }, peopleIncluded: 2, peopleMax: 5, peopleWord: "person", cta: "Choose Max", highlight: true },
  { key: "enterprise", name: "Enterprise", tagline: "For coaches and their clients", monthly: { inr: null, usd: null }, extra: { inr: null, usd: null }, peopleIncluded: 10, peopleMax: null, peopleWord: "client", cta: "Choose Enterprise" },
];

export const planOf = (key: PlanKey): Plan => PLANS.find((p) => p.key === key) ?? PLANS[0];

/** What a plan lets its holder do. The reader's free reads are its own constant, server-side. */
export interface Entitlements {
  /** People besides you the plan lets you see, at any level. */
  peopleIncluded: number;
  /** The most people in all, you included; null = no cap. */
  peopleMax: number | null;
  /** In depth on your own page. */
  depthSelf: boolean;
  /** In depth on everyone you see, and the group view. */
  depthOthers: boolean;
  /** Every report read, not just the first two. */
  unlimitedReads: boolean;
  /** The app's export, imported. */
  importExport: boolean;
}
export function entitlements(key: PlanKey): Entitlements {
  const p = planOf(key);
  return {
    peopleIncluded: p.peopleIncluded,
    peopleMax: p.peopleMax,
    depthSelf: key !== "free",
    depthOthers: key === "max" || key === "enterprise",
    unlimitedReads: key !== "free",
    importExport: key !== "free",
  };
}

/** The chart's rows, in the plans' order: Free, Pro, Max, Enterprise. A string prints; true is a tick; false a dash. */
export const FEATURE_ROWS: { section: string; rows: { label: string; cells: [boolean | string, boolean | string, boolean | string, boolean | string] }[] }[] = [
  { section: "People", rows: [
    { label: "People on your account", cells: ["You", "You", "You + 2, up to 5 in all", "You + 10 clients"] },
    { label: "Each further person", cells: [false, false, "@extra a month, to 5", "@extra a month per client"] },
    { label: "Share your page with anyone", cells: [true, true, true, true] },
    { label: "See a page shared with you", cells: ["1 person, basic", "1 person, basic", "everyone, in depth", "everyone, in depth"] },
  ] },
  { section: "Reports", rows: [
    { label: "Reports read into Labs", cells: ["first 2", "unlimited", "unlimited, every person", "unlimited, every client"] },
    { label: "Values sent to the app", cells: [true, true, true, true] },
    { label: "Photos of reports", cells: [true, true, true, true] },
    { label: "The app's export, imported", cells: [false, true, true, true] },
    { label: "A CSV of workouts, imported", cells: [false, true, true, true] },
    { label: "Every year of history kept", cells: ["what sync brings", true, true, "every client's"] },
  ] },
  // the four parts of My health, in the story's order (data/story.ts), then what a plan adds across people
  { section: "Your numbers", rows: [
    { label: "Overview: where you are today, with Body and Reports", cells: [true, true, true, true] },
    { label: "In depth: how you got here, one month to three years", cells: [false, true, true, true] },
    { label: "The Guide: what stands out", cells: ["the first read", "every read", "every read", "every read"] },
    // Free has one week of Horizon on the first horizon set, with the Guide's plan and one question about it (13 Nov 2026); the horizon function decides
    { label: "Horizon: where you are going, with a check-in each Monday", cells: ["one week", true, true, true] },
    { label: "The Guide's plan for the week, and questions about it", cells: ["one week, one question", true, true, true] },
    { label: "In depth on everyone you see", cells: [false, false, true, true] },
    { label: "The group, ranked by movement", cells: [false, false, true, true] },
    { label: "This week and retest due, across everyone", cells: [false, false, true, true] },
    { label: "Fitness tests compared within method", cells: [false, true, true, true] },
  ] },
  { section: "The app", rows: [
    { label: "Verve app, free tier", cells: [true, true, true, true] },
    // One Pro, two tills (decided 2026-10-31): Pro is the same plan here and in the app, and a
    // paid seat is a paid seat — everyone on a Max plan and every client on an Enterprise plan
    // has app Pro through it (a person needs their own login to receive it). The purchase
    // working in both places is being built; the card under the chart says so.
    { label: "Pro in the app", cells: [false, "the same Pro", "the same Pro, for all five", "the same Pro, for the coach and every client"] },
  ] },
];

const SYMBOL: Record<Currency, string> = { inr: "₹", usd: "$" };
const fmt = (n: number, c: Currency) => `${SYMBOL[c]}${c === "inr" ? n.toLocaleString("en-IN") : n.toLocaleString("en-US")}`;
/** "₹499" or "price to be set". */
export function priceText(p: Plan, period: Period, c: Currency): string {
  const m = p.monthly[c];
  if (m === 0) return `${SYMBOL[c]}0`;
  if (m == null) return "price to be set";
  return period === "monthly" ? fmt(m, c) : fmt(m * (12 - YEARLY_MONTHS_FREE), c);
}
export function extraText(p: Plan, c: Currency): string {
  const e = p.extra[c];
  return e == null ? "price to be set" : fmt(e, c);
}

// ── the Plan sheet on My health (canvas "What brings people back", board 07): one Pro, two tills ──

/** A plan can be bought once any of its prices is set; until then every surface prints "price to be set" and offers no checkout. */
export const isPriced = (p: Plan): boolean => p.monthly.inr != null || p.monthly.usd != null;
/** The website's two tills: cards and the wallets (Stripe, priced in $), UPI and Indian cards (Razorpay, priced in ₹). A till whose currency has no price yet carries null and cannot be pressed. */
export interface Till { key: "card" | "upi"; label: string; currency: Currency; price: string | null }
export function tillsOf(p: Plan, period: Period): Till[] {
  const price = (c: Currency) => (p.monthly[c] == null ? null : priceText(p, period, c));
  return [
    { key: "card", label: "Pay by card · Apple Pay · Google Pay", currency: "usd", price: price("usd") },
    { key: "upi", label: "UPI or an Indian card", currency: "inr", price: price("inr") },
  ];
}
/**
 * What Pro adds on the website, as the sheet lists it. Each line is something the page already holds behind Pro.
 * While Horizon is not offered to everyone (./story.ts HORIZON_PUBLIC) the sheet does not list it, nor the month's
 * read of a horizon: Pro bought today does not open either for a new person.
 */
const PRO_WITH_HORIZON: { lead: string; rest: string }[] = [
  { lead: "Horizon.", rest: "A date, the targets, the Guide's plan for the week, its check-in each Monday, and questions about the plan." },
  { lead: "The Guide, every period.", rest: "Weeks, months and years read in prose; the free plan keeps the first read." },
  { lead: "The month read.", rest: "On the first of each month, the month on your horizon, read once." },
];
const PRO_WITHOUT_HORIZON: { lead: string; rest: string }[] = [
  { lead: "The Guide, every period.", rest: "Weeks, months and years read in prose; the free plan keeps the first read." },
  { lead: "In depth.", rest: "How you got here: one month to three years, a card for each marker, blood work beside fitness." },
];
export const proOnTheWeb = (horizonPublic: boolean) => (horizonPublic ? PRO_WITH_HORIZON : PRO_WITHOUT_HORIZON);
export const PRO_ON_THE_WEB = proOnTheWeb(HORIZON_PUBLIC);
/** The sheet's one sentence above that list. */
export const PRO_SHEET_LINE = HORIZON_PUBLIC
  ? "The Guide every week, the month and the year too; Horizon with its Monday check-ins and the month read. Nothing free is taken away."
  : "The Guide every week, the month and the year too, and In depth. Nothing free is taken away.";

