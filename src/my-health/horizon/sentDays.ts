/**
 * sentDays — which days of a person's have reached Verve, and which of them are whole.
 *
 * The founder, 16 December 2026, with his own page in front of him: the phone had sent nothing since Monday morning, and
 * on Wednesday the page set that part of a Monday beside three whole days of last week. "Till then how do you plan to
 * fix the phone days that are not counted?" (until the app sends with itself closed). The plan, approved with "Yes,
 * build it":
 *
 *   1. compare only full days that have arrived;      2. with no full day yet, show no comparison;
 *   3. where the phone is more than a day behind, one line: "Counted up to Monday 14 December. Open Verve on your
 *      phone to add the rest.";                       4. the totals stay as they are.
 *
 * A FULL DAY is one that was over when the app last sent: the phone then held all of it. The day of that send is full
 * only where it was sent late in the evening (EVENING_HOUR); sent in the morning it is part of a day. So today is not
 * set beside last week until then, with the phone up to date as well as behind: half a day against a whole one is a
 * loss nobody made.
 *
 * WHEN THE APP LAST SENT is stamped by the app itself: every sync writes the last 35 day rows again (daily_signals,
 * `updated_at`; METTracker lib/signalsSync.ts) and the week rows (`synced_at`; lib/weekRowSync.ts). The later of the
 * two is the moment: someone who keeps their watch readings on the phone has no day rows, and someone who has logged
 * no session for weeks has no new week row. A person the app has never sent for has no phone to wait for: their days
 * are whole once they are over.
 *
 * A DAY THAT HAS NOT ARRIVED is not a day with nothing in it. It is drawn as a day still to come, and no "None" is said
 * of it. A day after the last send that holds something all the same (a session that came another way) has arrived.
 *
 * Monday's email asks the same file (METTracker tools/sync-horizon-web.sh copies it), so it sets the same days side by
 * side. The instants are read with the local clock; there the function has shifted them to the person's own zone.
 *
 * Pure, no DOM, no fetch; tests/sent-days.test.mjs runs it under node.
 */
import { addDays, daysBetween, localDay } from "../derive/format.ts";
import { weekdayDayMonth, type Person } from "./derive.ts";

/** A day sent from this hour on is counted as whole: what is left of it is an evening at rest. */
export const EVENING_HOUR = 21;
/** The page says where the counting stops once the phone is this many days behind: one day is an ordinary morning. */
export const DAYS_BEHIND = 2;

const earlier = (a: string, b: string) => (a < b ? a : b);
const dayOf = (r: any) => String(r?.day ?? "").slice(0, 10);

/** The moment the app last sent this person's days or weeks; null when it never has. */
export function lastSent(person: Person): Date | null {
  let best = NaN;
  const see = (at: unknown) => { const t = at ? new Date(String(at)).getTime() : NaN; if (Number.isFinite(t) && !(t <= best)) best = t; };
  for (const r of person.signals ?? []) see(r?.updated_at);
  for (const w of person.doc?.weeks ?? []) if (w?.source === "sync") see(w.synced_at);
  return Number.isFinite(best) ? new Date(best) : null;
}

/** The last day that has arrived whole; null when the app has never sent, so no phone is waited for. */
export function lastFullDay(person: Person): string | null {
  const at = lastSent(person);
  if (!at) return null;
  const day = localDay(at.toISOString());
  return at.getHours() >= EVENING_HOUR ? day : addDays(day, -1);
}

/** The last day, no later than `last`, that anything has arrived for: the day of the last send, or a later one that holds something. */
export function countedTo(person: Person, last: string): string {
  const at = lastSent(person);
  if (!at) return last;
  let day = localDay(at.toISOString());
  if (day >= last) return last;
  const see = (d: string) => { if (d > day && d <= last) day = d; };
  for (const r of person.signals ?? []) see(dayOf(r));
  for (const s of person.acts ?? []) if (s?.timestamp) see(localDay(s.timestamp));
  return day;
}

/** Which days of a stretch are set beside the same days a week earlier. */
export type Compared = {
  /** The last of them; null when no day of the stretch is full yet, and nothing is compared. */ to: string | null;
  /** Them in words where they are not the whole stretch, so the reader is told: "Mon to Tue", "Monday". Null where they are. */ days: string | null;
  /** The same, beside one difference: "by Tue". Null where they are the whole stretch. */ by: string | null;
};
const name = (d: string, weekday: "short" | "long") => new Date(d + "T00:00:00").toLocaleDateString("en-GB", { weekday });
/** The full days of the stretch from `from` to `last`. `today` is given for a stretch still running: with no phone to wait for, its days are full up to yesterday. */
export function comparedDays(person: Person, from: string, last: string, today?: string): Compared {
  const to = earlier(last, lastFullDay(person) ?? (today && today <= last ? addDays(today, -1) : last));
  if (to < from) return { to: null, days: null, by: null };
  return to === last ? { to, days: null, by: null } : { to, days: to === from ? name(to, "long") : `${name(from, "short")} to ${name(to, "short")}`, by: `by ${name(to, "short")}` };
}

/** "Counted up to Monday 14 December. Open Verve on your phone to add the rest."; null while the phone is no more than a day behind. `last` is the last day the page could hold: today, or the horizon's own end. */
export function countedLine(person: Person, today: string, last: string, you: boolean): string | null {
  const to = countedTo(person, last);
  if (to >= last || daysBetween(to, today) < DAYS_BEHIND) return null;
  return `Counted up to ${weekdayDayMonth(to)}.${you ? " Open Verve on your phone to add the rest." : ""}`;
}
