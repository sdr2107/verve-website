/**
 * What the public pages say of Horizon, said once (30 December 2026, the founder's mock "Verve · Horizon on the
 * landing page"). The Horizon page (../pages/horizon.astro) and the band on the landing page
 * (../components/HorizonBand.astro) read the same heading and the same sentence, so the two cannot drift apart.
 *
 * No price is named, no result is promised, and no line here has a dash or an exclamation mark
 * (tests/horizon-on-landing.test.mjs).
 */

export const HORIZON_HEAD = "Your week says where you are. A horizon says where you want to be.";
export const HORIZON_LEDE = "A date 12 weeks away, the numbers you want different by then, and your week by email every Monday. You set every number. Verve promises no result.";

/** The three pillars, in the founder's order: fitness, nutrition, accountability. */
export const HORIZON_PILLARS: { name: string; line: string }[] = [
  { name: "Fitness", line: "A fitness test at the start, and again at week 12." },
  { name: "Nutrition", line: "Lessons on food, built on research and evidence." },
  { name: "Accountability", line: "Your week by email every Monday, and a call every Monday evening." },
];

/** Under the band's one button. */
export const HORIZON_COMES_WITH = "Horizon comes with the community: Lead a healthy lifestyle, on Skool.";

/** The sign-in card on the Horizon page: whose it is, and which way in to use. */
export const SIGN_IN_CARD = {
  eyebrow: "Members",
  head: "Sign in to your Horizon",
  how: "Sign in the same way you do in the Verve app: Apple, Google or email.",
  justJoined: "Just joined? Open the link in your welcome email first.",
  jump: "Already a member? Sign in",
} as const;

/**
 * Once signed in, the card is one button. The site cannot tell a person who is not a member from a member who
 * signed in another way than in the app, so an account without Horizon reads both.
 */
export const SIGNED_IN_CARD = {
  eyebrow: "Signed in",
  member: "Open my Horizon",
  other: "Open My health",
  notOn: [
    "Horizon is not on for this account.",
    "Signed in another way in the app? Sign out and use that one.",
    "Not a member yet? Horizon comes with the community.",
  ],
} as const;

/**
 * The band's sample of a member's Horizon. A MADE-UP MEMBER: no figure here is anyone's. The card says "Sample
 * figures". Minutes are zone 2 and zone 3 to 5 added up day by day, Monday to Friday of a sample week, beside the
 * week before.
 */
export const HORIZON_SAMPLE = {
  goal: "Gain muscle and build fitness",
  when: "Week 5 of 12 · to 28 March",
  steps: [
    { label: "Questionnaire", state: "done" },
    { label: "Initial assessment", state: "done" },
    { label: "Set target", state: "done" },
    { label: "Weeks 1 to 12", state: "now" },
    { label: "Final assessment", state: "next" },
  ] as { label: string; state: "done" | "now" | "next" }[],
  dose: { done: 820, gain: 347, flag: 500, before: 473, unit: "MET-min" },
  climb: {
    total: 158, gain: 62, flag: 150, today: "Fri",
    days: ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"],
    all: [32, 32, 80, 118, 158],
    zone2: [26, 26, 60, 90, 122],
    before: [30, 30, 62, 96, 96, 150, 150],
  },
};
