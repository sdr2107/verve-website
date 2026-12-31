/**
 * A horizon's pages.
 *
 * 27 November 2026, the founder, after seeing the page live: "Too many screens - too complex to follow. I want
 * something simple." "I just want to know where am i now, what i did and how i am progressing in fitness." So a
 * horizon opened on one page with two tabs, "This week" and "Past weeks", and everything the page showed before sat
 * one quiet link away ("How the numbers are set").
 *
 * The same day, after seeing that live: "'How are the numbers set' and 'settings' at the bottom direct us to the old
 * page - the jargon one. From glance, targets, weeks plan - i think we dont need anything, the science card can we
 * bring it to the main horizon page - so we have this week, past weeks and rename the science to 'your plan'". And:
 * "You can hide but dont delete the codebase - we might need it later." So:
 *
 *   THREE TABS   "This week", "Past weeks", "Your plan". And "Settings", three lines, one link away.
 *   HIDDEN       the four small pages of 18 November 2026 (canvas "Verve, Horizon as a programme", boards 22 and 24:
 *                Glance, Targets, The week's plan, The science) and "Notes and settings". Their code is all still
 *                here and in views/Horizon.tsx; nothing on the page leads to them and no address opens one.
 *                HORIZON_OLD_PAGES below turns them back on.
 *
 * An address someone kept, or an email linked to, still lands somewhere sensible: the old plan and science pages
 * open "Your plan", the old notes open "Settings", the old glance and targets open the page a horizon opens on.
 * Monday's email links to "-week" (the function's week.ts): it opens "This week".
 *
 * 16 December 2026, the founder: "should we lead the horizon with the snapshot page once the questionnaire, initial
 * assessment and set target are done - these three cards and the final assessment can stay in the left side bar of
 * horizon and snapshot becomes the default page where each user lands - then come this week and prior weeks after
 * snapshot?" So since then (HORIZON_SNAPSHOT):
 *
 *   FOUR TABS    "Snapshot", "This week", "Past weeks", "Your plan". Snapshot is the horizon's own address.
 *   FOUR STEPS   Questionnaire, Initial assessment, Set target and Final assessment: pages of their own, each with an
 *                address, opened from the sidebar (from the foot of Snapshot on a phone). While a horizon is being set
 *                up they are still the row of five, as before.
 *
 * Pure; tests/horizon-pages.test.mjs runs it under node.
 */
/**
 * Whether the pages of 18 November 2026 are reachable: the link "How the numbers are set" under the tabs, their own
 * small menu, and their addresses. Hidden on 27 November 2026 because the founder met "the jargon one" behind that
 * link: moving the old page one click away had not made it simpler. Set to true to bring them back as they were.
 */
export const HORIZON_OLD_PAGES: boolean = false;

/**
 * The page in five steps (the founder, 28 November 2026): Questionnaire, Initial assessment, Target, Weeks 1 to 12,
 * Final assessment, in one row, the pressed one open below (views/FiveSteps.tsx, ./fiveSteps.ts). While this is on:
 *
 *   - a horizon opens on the five steps. Its weeks show what was done beside the person's own last week, and no
 *     number to reach. A horizon set before this page opens on it too, with its first two steps "not asked";
 *   - a new horizon is set through the first three steps, once the database and the horizon function both know
 *     the three body targets (./fiveReady.ts). Until they do, the one-screen set-up is offered as before.
 *
 * THE ONE SWITCH. Set to false and a horizon opens on the three tabs of 27 November 2026 again (views/SimpleHorizon.tsx)
 * and is set on one screen (views/QuickSetup.tsx), exactly as they were: none of that code was removed.
 */
export const HORIZON_FIVE_STEPS: boolean = true;

/**
 * Three things the Horizon page no longer shows (the founder, 29 November 2026: "From my horizon - we need to delete these
 * lines: 'Your page · shared with …, coach · Access' and 'This plan covers activity. Eating is covered in the community'.
 * Even messaging and sharing need to stay hidden on the website horizon - that feature wont be used for skool at least for
 * now. Dont delete from codebase."). Each is hidden, for members and the team alike; set one to true to bring it back.
 *
 *   HORIZON_SHARE_LINE  the line under the greeting while the Horizon tab is open: who the page is shared with, and Access.
 *                       The other tabs keep it.
 *   HORIZON_EATING_LINE the sentence about eating under the page and under the set-up (data/community.ts).
 *   HORIZON_MESSAGING   every way from a horizon to Messages or a coach: "Ask my coach in Messages", the week with a coach,
 *                       "Send each check-in to my coach", and a set-up's "Ask my coach to write the plan".
 */
export const HORIZON_SHARE_LINE: boolean = false;
export const HORIZON_EATING_LINE: boolean = false;
export const HORIZON_MESSAGING: boolean = false;
/**
 * The set-up's lists of what is still to fill in ("Still to fill in here" under a step, "Before you can start" on
 * Target) and the line beside a quiet Next. Off since 29 November 2026, at the founder's word: "Next highlights and
 * becomes clickable once the current page step is completed". Next and Start stay quiet and not pressable until their
 * step is complete (fiveSteps.ts stepComplete), then become the main button. true brings the lists back.
 */
export const SETUP_TODO_LIST: boolean = false;

/**
 * "This week" and "Past weeks" are DRAWN (the founder, 5 December 2026: "can we make it like a graph or a chart thats
 * easy to understand at a glance ... visually picking it rather than reading it"; he approved the second mock with
 * "Yes, build it"). This week is the weekly dose, then steps and the zones Monday to Sunday with one bar beside the
 * same days of last week, then the week's climb, then strength (his order, 9 December 2026, the same as Past weeks).
 * Past weeks is the twelve weeks as six strips, one week chosen, and that week
 * opens day by day. The figures are the ones the page already showed (horizon/weekDone.ts); the days and the weeks
 * that are drawn are horizon/weekGraphs.ts. false brings back the rows of words, which are kept and not shown.
 */
export const HORIZON_WEEK_GRAPHS: boolean = true;

/**
 * A horizon that has started opens on its Snapshot (the founder, 16 December 2026; the header says it in his words;
 * approved with "yes, build it, website first and then the email"). On with HORIZON_FIVE_STEPS only. The Snapshot is
 * views/Snapshot.tsx over horizon/snapshot.ts. false brings back the row of five over "Weeks 1 to 12" and its three
 * tabs, as they were until then: that code is kept in views/FiveSteps.tsx.
 */
export const HORIZON_SNAPSHOT: boolean = true;

/**
 * Horizon | My health: one switch at the top of My health's left column, for an account that has Horizon (canvas
 * "Verve · My health, Horizon first", boards 04, 05 and 07; the founder, 31 December 2026: "Way A"). While this is on:
 *
 *   - the column shows one half at a time. Horizon's half is Horizon alone: its four pages as rows (on a desk they take
 *     the place of the row of four on the page; on a phone that row stays), then its steps. My health's half is
 *     Overview, In depth, Body and Reports, with no Horizon row;
 *   - the account's own page, opened with no address, lands on Horizon when it has a horizon to show.
 *
 * An account without Horizon sees no switch and the column as it was. false brings back the Horizon row among the
 * tabs, with the steps under it and the row of four on the page at every width: none of that was removed.
 */
export const HORIZON_SWITCH: boolean = true;

export type HorizonTab = "snapshot" | "now" | "past" | "plan";
/** The steps of a started horizon that are pages of their own (./fiveSteps.ts StepKey, without the weeks: those are the tabs). */
export type HorizonStep = "questions" | "start" | "target" | "final";
export const HORIZON_STEPS: HorizonStep[] = ["questions", "start", "target", "final"];
const SNAPSHOT_ON = HORIZON_FIVE_STEPS && HORIZON_SNAPSHOT;
/** The tabs a horizon has, in their order. */
export const HORIZON_TABS: readonly (readonly [HorizonTab, string])[] = [...(SNAPSHOT_ON ? [["snapshot", "Snapshot"] as const] : []), ["now", "This week"], ["past", "Past weeks"], ["plan", "Your plan"]];
/** The page a horizon opens on: its own address, with nothing after the id. */
export const HORIZON_HOME: HorizonTab = HORIZON_TABS[0][0];
/** The hidden pages (HORIZON_OLD_PAGES), in the order of their small menu. The third was "This week" until the tab took that name. */
export const HORIZON_PAGES = [["glance", "Glance"], ["targets", "Targets"], ["week", "The week's plan"], ["science", "The science"]] as const;
export type OldPage = (typeof HORIZON_PAGES)[number][0] | "notes";
export type HorizonPage = HorizonTab | HorizonStep | "settings" | OldPage;
/** One of the tabs. */
export const isTab = (p: HorizonPage): p is HorizonTab => p === "snapshot" || p === "now" || p === "past" || p === "plan";
/** One of the four steps. */
export const isStep = (p: HorizonPage): p is HorizonStep => (HORIZON_STEPS as HorizonPage[]).includes(p);
/** One of the hidden pages. */
export const isOldPage = (p: HorizonPage): p is OldPage => p === "glance" || p === "targets" || p === "week" || p === "science" || p === "notes";

/**
 * A page's word in an address. The page a horizon opens on has none: it is the horizon's own address. "This week" is
 * "week", which is what Monday's email has always linked to.
 */
const WORD: Record<Exclude<HorizonPage, "snapshot">, string> = { now: "week", questions: "questionnaire", start: "initial", target: "target", final: "final", past: "past", plan: "plan", settings: "settings", glance: "more", targets: "targets", week: "weekplan", science: "science", notes: "notes" };
/**
 * An address's word, read back. The longer word is read before a shorter one that ends it ("weekplan" before "plan").
 * "week" is what Monday's email links to: it opens "This week". While the old pages are hidden, each of their words
 * opens the tab that took its place. While there is no Snapshot, a step's word opens the page the horizon opens on.
 */
const STEP_WORDS: [string, HorizonPage][] = HORIZON_STEPS.map((s) => [WORD[s], SNAPSHOT_ON ? s : HORIZON_HOME]);
const READ: [string, HorizonPage][] = [...STEP_WORDS, ...(HORIZON_OLD_PAGES
  ? [["past", "past"], ["weekplan", "week"], ["plan", "plan"], ["settings", "settings"], ["more", "glance"], ["targets", "targets"], ["science", "science"], ["notes", "notes"], ["week", "now"]]
  : [["past", "past"], ["weekplan", "plan"], ["plan", "plan"], ["science", "plan"], ["settings", "settings"], ["notes", "settings"], ["more", HORIZON_HOME], ["targets", HORIZON_HOME], ["week", "now"]]) as [string, HorizonPage][]];
/**
 * A horizon's route inside the pane: its id, and the page after it ("<id>-past"). An id holds hyphens of its own, so
 * the page is read from the end. A route that names no page is the one the horizon opens on (HORIZON_HOME).
 */
export function horizonRoute(route: string): { id: string; page: HorizonPage } {
  for (const [k, page] of READ) if (route.endsWith(`-${k}`) && route.length > k.length + 1) return { id: route.slice(0, -(k.length + 1)), page };
  return { id: route, page: HORIZON_HOME };
}
/** The route of one of a horizon's pages. A hidden page has no route of its own: it is the tab that took its place. */
export function routeOfPage(id: string, page: HorizonPage): string {
  const to = !HORIZON_OLD_PAGES && isOldPage(page) ? horizonRoute(`${id}-${WORD[page]}`).page : page;
  return to === HORIZON_HOME || to === "snapshot" ? id : `${id}-${WORD[to]}`;
}
/**
 * The page a reader is shown. Settings are the owner's: anyone else asking for them is shown the page the horizon
 * opens on. While the old pages are hidden nobody is shown one, whatever was asked for.
 */
export function shownPage(page: HorizonPage, owner: boolean): HorizonPage {
  if (page === "settings") return owner ? "settings" : HORIZON_HOME;
  if (isOldPage(page) && !HORIZON_OLD_PAGES) return page === "week" || page === "science" ? "plan" : page === "notes" && owner ? "settings" : HORIZON_HOME;
  if (!SNAPSHOT_ON && (page === "snapshot" || isStep(page))) return HORIZON_HOME;
  return page;
}
