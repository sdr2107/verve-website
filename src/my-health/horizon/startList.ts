/**
 * startList — what is left between a member's link and their first Monday, as four rows that tick themselves.
 *
 * The founder, 29 December 2026 ("I want a frictionless or least resistant way to help a user start horizon and
 * skool - set up time to be short and the process easy and simple. Non technical people should also be able to get
 * it"), and his mock "Verve · joining Horizon from Skool", board 05:
 *
 *   Horizon is on            ticked by the press on "Start my Horizon"
 *   Your app is sending      ticked when the app has sent a first day
 *   Fitness test             ticked when a test is on file
 *   Your Horizon             ticked when a horizon is started; until then it carries the one button
 *
 * WHY THE SECOND ROW. The app sends nothing to the website until the member switches Backup on (Settings, then
 * Backup; the group it sits in was renamed in the app on 2 December 2026, so no group is named). A member who had not done so set up a horizon, saw an empty page and nothing said why. This row says it,
 * and where the switch is.
 *
 * WHERE IT IS DRAWN (../../pages/my-health.astro). Straight after the press, as the page the press lands on, under
 * "You are in, Alexa.". On later visits, over the Overview of a member of the community, until every row is ticked.
 * Nobody else is shown it: not an account on the team's lists, not a person looking at somebody else's page.
 *
 * A fact the page has not read yet is null. It is drawn as a row not yet ticked and says nothing: "Nothing has
 * arrived yet" is said only once the page knows it. On a later visit the list waits until every fact is known, so
 * it never appears and then goes.
 *
 * Pure, no DOM, no fetch; tests/start-list.test.mjs runs it under node.
 */

/**
 * How many fitness tests the app in the stores gives before it asks for Pro. One today. The app's code gives three
 * from the build after 1.6.3 (the founder, 28 December 2026): change this to 3 on the day that build is in both stores.
 */
export const FREE_FITNESS_TESTS: number = 1;

export type StartFacts = {
  /** The name the account is greeted by; "" with none. */
  name: string;
  /** The app has sent a day or a week for this person. null: not read yet. */
  sending: boolean | null;
  /** A fitness test is on file. null: not read yet. */
  test: boolean | null;
  /** A horizon has been started. null: not read yet. */
  started: boolean | null;
};

export type StartRowKey = "on" | "sending" | "test" | "horizon";
export type StartRow = {
  key: StartRowKey;
  title: string;
  done: boolean;
  /** Said under a row that is not ticked; none under a ticked one. */
  lines: string[];
  /** The one button of the list, on the last row while no horizon is started. */
  button: string | null;
};
export type StartList = {
  /** Over the rows on a later visit; straight after the press the heading is the link's own ("You are in, Alexa."). */
  heading: string;
  lede: string;
  rows: StartRow[];
  /** How many of the three are not ticked yet. */
  left: number;
};

export const START_HEADING = "Your Horizon set-up";
export const START_BUTTON = "Set up Horizon";
export const ROW_TITLES: Record<StartRowKey, string> = { on: "Horizon is on", sending: "Your app is sending", test: "Fitness test", horizon: "Your Horizon" };
export const NOT_SENDING = "Nothing has arrived yet. In the Verve app: Settings, then Backup. Switch it on.";
export const SENDING_TICKS = "This ticks when your first day arrives.";
export const HORIZON_ROW = "Questions, your starting figures, your target.";
export const ALL_DONE = "Everything is in place.";
/** For a reader who cannot see the mark. */
export const ROW_STATE = { done: "done", left: "not done yet" } as const;

const COUNT = ["No", "One", "Two", "Three"];
/** "In the Verve app. The first test is free." or "In the Verve app. Three tests are free." */
export function testLine(free: number = FREE_FITNESS_TESTS): string {
  const n = Math.max(1, Math.min(3, Math.round(free)));
  return `In the Verve app. ${n === 1 ? "The first test is free." : `${COUNT[n]} tests are free.`}`;
}

/** "Three things are left before your first Monday. Each one ticks itself." `fresh`: straight after the press. */
export function ledeOf(left: number, fresh: boolean): string {
  if (left <= 0) return ALL_DONE;
  const before = fresh ? " before your first Monday" : "";
  return left === 1 ? `One thing is left${before}. It ticks itself.` : `${COUNT[Math.min(left, 3)]} things are left${before}. Each one ticks itself.`;
}

/** The list for what the page knows. */
export function startList(f: StartFacts, fresh: boolean): StartList {
  const sending = f.sending === true, test = f.test === true, started = f.started === true;
  const rows: StartRow[] = [
    { key: "on", title: ROW_TITLES.on, done: true, lines: [], button: null },
    { key: "sending", title: ROW_TITLES.sending, done: sending, lines: f.sending === false ? [NOT_SENDING, SENDING_TICKS] : [], button: null },
    { key: "test", title: ROW_TITLES.test, done: test, lines: test ? [] : [testLine()], button: null },
    { key: "horizon", title: ROW_TITLES.horizon, done: started, lines: started ? [] : [HORIZON_ROW], button: started ? null : START_BUTTON },
  ];
  const left = rows.filter((r) => !r.done).length;
  return { heading: START_HEADING, lede: ledeOf(left, fresh), rows, left };
}

/**
 * Whether the list is drawn on a later visit: for a member of the community, on their own page, once every fact
 * is read, while something is still left.
 */
export function startListShown(a: { member: boolean; self: boolean; facts: StartFacts }): boolean {
  const { sending, test, started } = a.facts;
  if (!a.member || !a.self) return false;
  if (sending === null || test === null || started === null) return false;
  return !(sending && test && started);
}
