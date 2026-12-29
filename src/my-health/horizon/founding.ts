/**
 * A member's last day, and the 7 days before it (26 November 2026; the words rewritten on 9 December 2026 for the
 * rule below).
 *
 * Members of the community pay monthly on Skool, and their membership gives them Horizon (Pro in the app is separate
 * since 28 December 2026). The list holds one
 * last day for each member (METTracker supabase/migrations/20261125_founding_members.sql). The founder sets that day
 * far ahead when he adds a member, and moves it to the end of the paid month when the member cancels. Nothing else is
 * stored.
 *
 * In the last 7 days before that day the person reads one sentence, on their horizon's page, in Settings beside
 * the plan line, and in Monday's email. It is the same sentence in all three because all three ask this file: the
 * horizon function takes it verbatim (METTracker tools/sync-horizon-web.sh), as it takes the rest of Horizon's
 * arithmetic.
 *
 * Before that these accounts were "founding members" with 12 free weeks and 1 more week in which everything was
 * kept, and the sentence named the day the free weeks ended. Only the words changed. The names here still say
 * "founding", as the list, the server's answer and the horizon function's imports do, and the three figures below are
 * as they were.
 *
 * Pure: days in, words out. No clock, no zone, no DOM. tests/founding.test.mjs.
 */

/** The free weeks of the first offer. No sentence says them now; kept because the horizon function takes this file's names as they are. */
export const FOUNDING_FREE_WEEKS = 12;
/** The days before the last day in which the sentence is read. */
export const CONTINUITY_DAYS = 7;
/** How far ahead the first offer set the last day: 12 weeks and 1 more. The founder sets the day himself now; kept for the same reason. */
export const FOUNDING_DAYS = FOUNDING_FREE_WEEKS * 7 + CONTINUITY_DAYS;

const DAY = /^\d{4}-\d{2}-\d{2}$/;
/** A day, some days on or back, read as a calendar date and never as a moment in a zone. */
export const shiftDay = (day: string, n: number): string => new Date(Date.parse(`${day}T00:00:00Z`) + n * 86_400_000).toISOString().slice(0, 10);
/** "18 February", with the year only when it is not today's (as ../account.ts longDay writes a date). */
export const writtenDay = (day: string, today: string): string => {
  const words = new Date(`${day}T12:00:00Z`).toLocaleDateString("en-GB", { day: "numeric", month: "long", timeZone: "UTC" });
  return day.slice(0, 4) === today.slice(0, 4) ? words : `${words} ${day.slice(0, 4)}`;
};

export type Continuity = { /** 7 days before the last day: the sentence is read from the day after this one. */ endedOn: string; /** The last day of the membership: everything is kept until then. */ until: string };

/**
 * Whether a member is in the last 7 days before their last day today, and the two dates. `through` and `until`
 * are the plan as the server says it (the horizon function's `plan` answer, or the database's listed_pro()); `until`
 * may be a day or a moment on that day. Null for anyone else, before those 7 days, and after the last day.
 */
export function foundingContinuity(a: { through?: string | null; until?: string | null; today: string }): Continuity | null {
  if (a.through !== "founding" || !a.until) return null;
  const until = String(a.until).slice(0, 10);
  if (!DAY.test(until) || !DAY.test(a.today)) return null;
  const endedOn = shiftDay(until, -CONTINUITY_DAYS);
  return a.today > endedOn && a.today <= until ? { endedOn, until } : null;
}

/** The one sentence of those 7 days; null outside them. */
export function continuityLine(a: { through?: string | null; until?: string | null; today: string }): string | null {
  const c = foundingContinuity(a);
  return c ? `Your membership ends on ${writtenDay(c.until, a.today)}. You keep everything until then.` : null;
}
