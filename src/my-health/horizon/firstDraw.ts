/**
 * What the Horizon pane draws first (the founder, 29 November 2026, on his recording: "See the time it takes to load
 * the horizon - i am worried about it"). Horizon read "No horizon set. There is no horizon here to read." for about two
 * seconds before his set-up came: the page had drawn the copy it kept today (./kept.ts) before it knew the account
 * may set a horizon, and said "none" in the meantime. Two parts, both pure but for the storage they are handed;
 * tests/horizon-load.test.mjs runs them under node.
 *
 *   mayTellNone          the words "No horizon set" are said only once the page KNOWS: never while it draws a kept copy,
 *                        and never while the question "may this account set a horizon" has no answer yet.
 *   readReady/writeReady whether a horizon can be started on the page in five steps (./fiveReady.ts), kept for the day.
 */

/**
 * Whether the pane may say there is no horizon. `waiting`: the page shows the copy kept today and the server has not
 * answered yet (views/Horizon.tsx). `tester`: the answer to "is Horizon as a programme on for this account" (state.ts
 * testerState): "asking" while there is none, from the last visit or this one. Anything else is "not known yet", and
 * the pane draws its quiet placeholder instead of the words.
 */
export function mayTellNone(o: { waiting: boolean; tester: "asking" | "known" | "failed" }): boolean {
  return !o.waiting && o.tester !== "asking";
}

/*
 * READINESS, KEPT FOR THE DAY. Whether a horizon can be started on the page in five steps (./fiveReady.ts
 * fiveStepsReady), as this browser was told it earlier today, so the set-up is drawn at once on the next visit.
 *
 * WHY. That answer needs the horizon function's `plan` answer, the slowest read the page makes (a cold start can take
 * seconds). It is a fact about the project, not the person: the database and the function either take the three body
 * targets or they do not, and once they do it does not change from one visit to the next. Until 29 November the page
 * asked it again on every visit and drew nothing in the set-up's place until it came back.
 *
 * THE SAME RULE AS ./kept.ts: only an answer kept TODAY is read, and the page asks again behind it on every visit. The
 * fresh answer replaces it when it lands, whatever it says. Only a yes is kept: a no, or a read that failed, removes
 * the row, so a page never opens on the five steps the server has not said yes to today.
 *
 * WHOSE: nobody's. It holds one word about the project and nothing about the account or the person, so it is the same
 * row for every account on this browser. localStorage, read in the same turn the page draws.
 */
export type ReadyStore = { getItem(key: string): string | null; setItem(key: string, value: string): void; removeItem(key: string): void };

const KEY = "mh-five-ready";
function browserStore(): ReadyStore | null {
  try { return typeof localStorage === "undefined" ? null : localStorage; } catch { return null; }
}

/** True when this browser was told yes today; null for anything else (nothing kept, another day's, a private window, a row of another shape). */
export function readReady(today: string, store: ReadyStore | null = browserStore()): true | null {
  if (!today || !store) return null;
  try {
    const o = JSON.parse(store.getItem(KEY) ?? "null");
    return o && typeof o === "object" && o.v === 1 && o.day === today && o.ready === true ? true : null;
  } catch { return null; }
}

/** Keep today's fresh answer: a yes is kept for the rest of the day, anything else removes what was kept. Never throws. */
export function writeReady(today: string, ready: boolean, store: ReadyStore | null = browserStore()): void {
  if (!today || !store) return;
  try {
    if (ready === true) store.setItem(KEY, JSON.stringify({ v: 1, day: today, ready: true }));
    else store.removeItem(KEY);
  } catch { /* nothing is kept: the next visit waits for the server, as a first one does */ }
}
