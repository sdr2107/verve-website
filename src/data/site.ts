/**
 * The site's fixed addresses and its navigation, in one place.
 *
 * The header reads NAV; the footer reads FOOTER_LINKS and the accounts. One
 * list each, so a link is never typed into a page. Before this the App
 * Store address was written into five files and the header on each page
 * carried a different subset of the links.
 */

import { PLANS_OPEN, PLANS_PAGE_PUBLIC } from "./plans.ts";

export const APP_STORE_URL = "https://apps.apple.com/app/id6760022278";
/**
 * Google Play: Verve went public there on 30 December 2026 (build 5, 1.6.4). With the address set, /get sends an
 * Android visitor to it and shows the second button, and the footer carries the store's link on every page. Set it
 * to null and both go back to saying Android is coming. The welcome email to a member of the community has its own
 * line for it: METTracker supabase/functions/member-welcome/letter.ts (my-health/members/WIRING.md).
 */
export const PLAY_STORE_URL: string | null = "https://play.google.com/store/apps/details?id=com.verve.mettracker";
/**
 * Google's line, which goes wherever its badge is shown (the footer, under the company's own line). The badge is
 * Google's own file, unchanged: src/assets/badges/google-play.svg, "Badge_GetItOnGP_enus_Digital_Fullcolor_GooglePlay"
 * from Google's Partner Marketing Hub, put in on 31 December 2026 by the founder's word ("Build Google badge in
 * downloads"). Google's rules for it, kept by components/StoreBadge.astro and the footer: never redrawn or recoloured,
 * as tall as the App Store's badge beside it, and clear space of a quarter of its height on every side.
 */
export const PLAY_TRADEMARK_LINE = "Google Play and the Google Play logo are trademarks of Google LLC.";
/** The page "Get the app" opens, in a new tab: it routes to the store for the device. */
export const GET_APP_PATH = "/get";

/**
 * Stage 2 of the biomarkers: a report's app values go to the app the moment
 * they are read, marked unchecked, and the app asks the person to look at
 * them there. Kept off until the app build that shows the mark was on
 * phones, because an older build would show an unchecked number as a
 * settled one; that build went out on 2026-09-19. Set this back to false and
 * a value reaches the app only by Send, as in stage 1.
 */
export const AUTO_SEND_TO_APP = true;
/**
 * The header's Sign out button on My health, shown once a session is found. Off since 29 November 2026, at the
 * founder's word: Sign out is the last row of the account menu at the foot of the left column, so the header
 * needs no second one. true brings the button back; nothing else changes.
 */
export const HEADER_SIGN_OUT = false;
/**
 * "Get the app" in the header, at the top right. Off since 29 November 2026, at the founder's word: it is in the
 * footer on every page, so the header keeps only How it works, Science and the account entry, all at the right.
 * true brings the button back beside the account entry; nothing else changes.
 */
export const HEADER_GET_APP = false;
/**
 * The header on My health: the mark and the name only. On since 29 November 2026, at the founder's word: "When i
 * click on my health page - inside of it i still see how it works and science - let that stay on the main page -
 * nothing on top of horizon page." How it works, Science and the account entry stay on every other page; the
 * mark still leads home. false brings them back on My health; nothing else changes.
 */
export const MY_HEALTH_HEADER_PLAIN = true;
export const X_URL = "https://x.com/RoplekarSudeep";
export const SUBSTACK_URL =
  "https://substack.com/@roplekarsudeep?r=596iu&utm_campaign=profile&utm_medium=profile-page";
export const TIKTOK_URL = "https://www.tiktok.com/@verveapp.health";
export const INSTAGRAM_URL = "https://www.instagram.com/verveapp.health/";
export const YOUTUBE_URL = "https://www.youtube.com/@verveapp.health";
/**
 * The policy and the terms are served by this site at /privacy/ and /terms/.
 * From 2026-10-21 /privacy/ is THE policy: the GitHub Pages address the App
 * Store lists redirects here, and the app repo keeps no copy. The next text
 * (the 12 Oct rewrite, for 1.6.3) waits in docs/privacy-pending-1.6.3.html.
 * The terms are still a copy of verve-terms-index.html in the app repo,
 * which stays the place they are written. Google's sign-in consent screen
 * needs both on a domain the project owns, which is why they moved here
 * from the separate Pages site; that site still serves the same text.
 */
export const PRIVACY_URL = "/privacy/";
export const TERMS_URL = "/terms/";

/**
 * The company behind Verve, as the Certificate of Incorporation prints it
 * (30 October 2026). The footer prints these on every page: the Companies
 * Act, 2013 asks a company to show its name, CIN and registered office on
 * its website, and anyone checking that the site and the company are one
 * thing (a store, a payment provider, a startup programme) looks here.
 */
export const COMPANY = {
  name: "Sadiya Healthcare Private Limited",
  cin: "U58202MR2026PTC482242",
  registeredOffice: "Flat 403, Plot 152, Sector 2, Ulwe, Panvel, Raigad, Maharashtra 410206, India",
  email: "hello@verve-app.health",
} as const;

/** The page that holds the company's details in full; the footer links to it on every page. */
export const COMPANY_PATH = "/company";
/**
 * The footer's company line: false (since 29 November 2026, the founder's word) prints the name and a link,
 * "Company details", to COMPANY_PATH; true prints name, CIN, registered office and email on every page, as before.
 */
export const FOOTER_COMPANY_IN_FULL = false;

export type NavKey = "start" | "how" | "science" | "horizon" | "videos" | "my-health" | "coach" | "clinician" | "plans";

export interface NavLink {
  key: NavKey;
  label: string;
  href: string;
  /** Off-site: opens in a new tab. */
  external?: boolean;
}

/**
 * The Horizon page in the top bar and the footer (the founder, 29 December 2026: "we will make the page live and
 * gate it"; his mock "Verve · joining Horizon from Skool", board 07). The page says what Horizon is and that it
 * comes with the community on Skool, and it is open to search. The tool itself stays for members: that gate is
 * another switch (../my-health/horizon/access.ts HORIZON_PUBLIC, off), and this one does not touch it. Off: the
 * page is at its address, linked from nowhere and kept out of search, as it was until that day. Nothing was
 * deleted. tests/programme.test.mjs and tests/horizon-door.test.mjs follow this switch.
 */
export const HORIZON_PAGE_LINKED = true;
export const HORIZON_PAGE_PATH = "/horizon";

/**
 * Three switches of 30 December 2026, the founder's mock "Verve · Horizon on the landing page" (six boards; his
 * words: "please build this first. We had decided to fold the sign in to the horizon tab as per the mock"). Each
 * hides or shows one thing and deletes nothing.
 *
 * SIGN_IN_ON_HORIZON  "you can fold the sign in page inside of horizon": the Horizon page carries the sign-in card
 *                     (components/HorizonSignIn.astro), and the top bar no longer says "Sign in" to a stranger. A
 *                     person this browser has a session for still reads "My health" there. My health keeps its own
 *                     sign-in card at its address: a member's link, the app and old bookmarks land on it. false:
 *                     "Sign in" is back in the bar and the Horizon page is the one column it was.
 * HEADER_JOIN         "i want 'Join my Skool community' as the fourth tab on the top right of website - clicking on
 *                     that should take the user directly to about my page of skool": the outlined button at the end
 *                     of the bar, to ../data/community.ts COMMUNITY_URL in a new tab. false: no button.
 * LANDING_HORIZON_BAND "lets show the horizon on the website landing page": the band third on the landing page,
 *                     straight after what the studies found (components/HorizonBand.astro). It is drawn only while
 *                     the Horizon page is linked (HORIZON_PAGE_LINKED). false: the landing page as it was.
 */
export const SIGN_IN_ON_HORIZON: boolean = true;
export const HEADER_JOIN: boolean = true;
export const LANDING_HORIZON_BAND: boolean = true;
/** The words on every button that leads to the community's About page on Skool. */
export const JOIN_LABEL = "Join my Skool community";
/**
 * The letter's box on the Horizon page, and the line under it ("Or start without leaving an address: take the walk
 * test · get the app"). Off since 31 December 2026, the founder: "get the first letter does not need to be on
 * horizon page - take it out - the newsletter icon serves it well. Remove this too". The letter keeps its own page
 * (NEWSLETTER_PATH, in the footer of every page). Nothing was deleted: true draws both again.
 */
export const HORIZON_PAGE_LETTER: boolean = false;

/**
 * The top bar: three places, then the way in and the app (11 November 2026,
 * the canvas "Verve on the web, rethought", board 05). Start here is the
 * landing page now; Videos sit inside Science and How it works; My health
 * is the account entry at the top right, "Sign in" to a stranger; Social
 * is in the footer. Nothing was deleted: FOOTER_LINKS lists the addresses
 * that left the bar.
 */
export const NAV: NavLink[] = [
  // how the app works, section by section: the manual, and the six product videos
  { key: "how", label: "How it works", href: "/how-it-works" },
  { key: "science", label: "Science", href: "/science" },
  // Horizon: what it is and how to get it (HORIZON_PAGE_LINKED above); the footer lists it too, as it lists the bar
  ...(HORIZON_PAGE_LINKED ? [{ key: "horizon" as const, label: "Horizon", href: HORIZON_PAGE_PATH }] : []),
  // the plans page joins the nav when plans open and the page is public; until then it is at /plans for test accounts only
  ...(PLANS_OPEN && PLANS_PAGE_PUBLIC ? [{ key: "plans" as const, label: "Plans", href: "/plans" }] : []),
];

/** The account entry at the top right: one address for both of its names. */
export const ACCOUNT_PATH = "/my-health";

/** Help: for the moment something is not working (pages/help.astro, data/help.ts). In the footer, My health's account menu and under the sign-in card. */
export const HELP_PATH = "/help";
/** The letter's own page: one job, an address for the weekly letter (pages/newsletter.astro; board 34, 21 November 2026). In the footer of every page. */
export const NEWSLETTER_PATH = "/newsletter";

/** The footer's row: the bar's links, then the pages that are reached from inside others, then the newsletter and Help. */
export const FOOTER_LINKS: { label: string; href: string }[] = [
  ...NAV.map((l) => ({ label: l.label, href: l.href })),
  { label: "Videos", href: "/videos" },
  { label: "The free sheet", href: "/sheet" },
  { label: "Newsletter", href: NEWSLETTER_PATH },
  { label: "Help", href: HELP_PATH },
];

export type SocialKey = "x" | "substack" | "tiktok" | "instagram" | "youtube";

export interface SocialLink {
  key: SocialKey;
  label: string;
  /** The handle as the platform shows it; the header and footer print it under the name. */
  handle: string;
  href: string;
}

/**
 * The accounts. X and Substack are Sudeep's own; TikTok, Instagram and
 * YouTube are the app's and share one handle. The footer names them; the
 * header no longer does.
 */
/**
 * The two doors for professionals. Out of the header and the footer since
 * 8 October 2026: My health works out who is who, so nobody needs a door.
 * The pages stay as the pitch a coach or a doctor reads first, linked from
 * the "Coaches and clinicians" card on the landing page.
 */
export const PRO_PAGES: NavLink[] = [
  { key: "coach", label: "Coach", href: "/coach" },
  { key: "clinician", label: "Clinician", href: "/clinician" },
];

/**
 * The free fifteen-minute call: the Calendly event's address. Null until
 * the event exists; the call card (the sheet's page and /start) shows only
 * when it is set.
 */
export const CALENDLY_URL: string | null = "https://calendly.com/sudeep-verve-app/first-number";

export const SOCIAL: SocialLink[] = [
  { key: "x", label: "X", handle: "@RoplekarSudeep", href: X_URL },
  { key: "substack", label: "Substack", handle: "@roplekarsudeep", href: SUBSTACK_URL },
  { key: "tiktok", label: "TikTok", handle: "@verveapp.health", href: TIKTOK_URL },
  { key: "instagram", label: "Instagram", handle: "@verveapp.health", href: INSTAGRAM_URL },
  { key: "youtube", label: "YouTube", handle: "@verveapp.health", href: YOUTUBE_URL },
];

/** The app's own handle, the same on its three accounts; the footer writes it once. */
export const APP_HANDLE = "@verveapp.health";
/** The app's accounts, in the order the footer names them. */
export const APP_SOCIAL: SocialLink[] = (["instagram", "tiktok", "youtube"] as const).map((k) => SOCIAL.find((s) => s.key === k)!);
/** The founder's own accounts: where he writes, named as his. */
export const FOUNDER_SOCIAL: SocialLink[] = (["x", "substack"] as const).map((k) => SOCIAL.find((s) => s.key === k)!);
