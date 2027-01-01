/**
 * The Skool community page: who is waiting, who is in, who is leaving, and the words for each. (Mock of 17 December
 * 2026, approved by the founder that day; "a separate page or a card for skool community, so we do not confuse it
 * with anything".)
 *
 * The rows come from the database's members_list() (METTracker supabase/migrations/20261217_members_page.sql), which
 * decides each member's state and answers the page's one reader only. This file puts the rows in groups and says
 * them. It decides nothing about who holds Horizon, and it never sees a member's link: the page is not sent it.
 *
 *   waiting   the link is not used yet. Horizon is off.
 *   active    they used their link. No last day is set.
 *   leaving   a last day is set and has not passed.
 *   left      the last day has passed.
 *
 * Membership is Horizon (the founder, 28 December 2026): Pro in the app is separate, so no word here says "Pro".
 *
 * A member's horizon is on the page too (the founder, 29 December 2026: "We should get a notification once user
 * starts his horizon - so we have a record of that, this is useful if they cancel skool subscription"). The days come
 * from the database's members_horizons() (METTracker supabase/migrations/20261229_member_notices.sql).
 *
 * Since 1 January 2027 each member is a section of their own (his word, after the first member went through: "show the
 * admin page for each member as a section - when she has signed in - when she started horizon in a simple way -
 * visually easy to see ... show her start and end date of horizon"; mock approved the same day). A section is four
 * steps, each with its day and time (memberSteps), and the weeks as a bar with the day week 1 begins and the last day
 * (weekBar).
 *
 * A horizon reads from the day it was set, and its week 1 begins on the first Monday on or after that day
 * (horizon/fiveSteps.ts twelveWeeksFrom). members_horizons() answers the day it was set as `starts_on`, so the Monday
 * is worked out here (firstMondayOf). Until 1 January 2027 this file took `starts_on` for that Monday, and said
 * "week 1" in the short first week.
 *
 * Pure; tests/members.test.mjs.
 */
import { addDays, daysBetween, localDay } from "../derive/format.ts";

export type MemberState = "waiting" | "active" | "leaving" | "left";
export type MemberKind = "paying" | "free";
export type MemberRow = {
  /** The link's row; null for a member put on the list by hand. */
  id: string | null;
  name: string | null;
  /** Where the welcome email goes. */
  email: string | null;
  /** The account that used the link, by its address today. */
  signs_in_with: string | null;
  kind: MemberKind | null;
  state: MemberState;
  made_at: string;
  emailed_at: string | null;
  /** The last day an unused link works. */
  works_until: string | null;
  joined_at: string | null;
  /** The last day; null while there is none. */
  until: string | null;
  /** Names the place to the database when a last day is set. */
  place: string | null;
};

/** An unused link is marked after this many days, so that nobody is forgotten in the list. */
export const QUIET_DAYS = 3;

export type Group = { key: MemberState; head: string; note: string; rows: MemberRow[] };
const latest = (k: (r: MemberRow) => string | null) => (a: MemberRow, b: MemberRow) => String(k(b) ?? "").localeCompare(String(k(a) ?? ""));
/** The groups in the page's order. The first three are always there, so an empty one says so; Left is drawn once somebody has. */
export function groupsOf(rows: MemberRow[]): Group[] {
  const of = (s: MemberState) => rows.filter((r) => r.state === s);
  const groups: Group[] = [
    { key: "waiting", head: "Waiting", note: "Link not used yet. Horizon is still off.", rows: of("waiting").sort(latest((r) => r.emailed_at ?? r.made_at)) },
    { key: "active", head: "Active", note: "They used their link. Horizon is on.", rows: of("active").sort(latest((r) => r.joined_at)) },
    { key: "leaving", head: "Leaving", note: "Horizon stops by itself after the last day.", rows: of("leaving").sort((a, b) => String(a.until).localeCompare(String(b.until))) },
    { key: "left", head: "Left", note: "Horizon is off.", rows: of("left").sort(latest((r) => r.until)) },
  ];
  return groups.filter((g) => g.key !== "left" || g.rows.length > 0);
}

/** "8 December", with the year when it is not this one. */
export function dayWords(day: string, today: string): string {
  const d = new Date(day + "T12:00:00");
  return d.toLocaleDateString("en-GB", { day: "numeric", month: "long", ...(day.slice(0, 4) === today.slice(0, 4) ? {} : { year: "numeric" }) });
}

/** The one line about where a member stands. `late`: it is worth looking at. */
export function stateLine(r: MemberRow, today: string): { text: string; late: boolean } {
  if (r.state === "waiting") {
    if (r.works_until && r.works_until < today) return { text: "Link ran out", late: true };
    if (!r.email) return { text: "Link made by hand", late: false };
    if (!r.emailed_at) return { text: "Email not sent", late: true };
    const n = Math.max(0, daysBetween(localDay(r.emailed_at), today));
    return { text: n === 0 ? "Emailed today" : n === 1 ? "Emailed yesterday" : `Emailed ${n} days ago`, late: n >= QUIET_DAYS };
  }
  if (r.state === "active") return { text: r.joined_at ? `Since ${dayWords(localDay(r.joined_at), today)}` : "Active", late: false };
  if (r.state === "leaving") return { text: r.until === today ? "Last day is today" : `Last day ${dayWords(r.until!, today)}`, late: false };
  return { text: r.until ? `Last day was ${dayWords(r.until, today)}` : "Taken off the list", late: false };
}

/** A member's newest horizon, by the days alone: when Start was pressed, the day it reads from (the day it was set), and its last day. */
export type MemberHorizon = { started_at: string; starts_on: string; ends_on: string };
const SHORT_MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
const SHORT_DAYS = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
/** "13 Jan", with the year when it is not this one. The months are written here, so every browser says the same three letters. */
export function shortDay(day: string, today: string): string {
  const [y, m, d] = day.slice(0, 10).split("-").map(Number);
  return `${d} ${SHORT_MONTHS[m - 1] ?? ""}${day.slice(0, 4) === today.slice(0, 4) ? "" : ` ${y}`}`;
}
/** "Sun 7 Mar": a day with its weekday, for the first and the last day of the weeks. */
export function weekDay(day: string, today: string): string {
  const [y, m, d] = day.slice(0, 10).split("-").map(Number);
  return `${SHORT_DAYS[new Date(y, m - 1, d).getDay()]} ${shortDay(day, today)}`;
}
/** "12 Dec · 18:20": a moment, by the clock of whoever is reading the page. */
export function dayTime(iso: string, today: string): string {
  const t = new Date(iso);
  return `${shortDay(localDay(iso), today)} · ${String(t.getHours()).padStart(2, "0")}:${String(t.getMinutes()).padStart(2, "0")}`;
}
/** The Monday week 1 begins: the day the horizon was set when that is a Monday, otherwise the Monday after it. */
export function firstMondayOf(startsOn: string): string {
  const [y, m, d] = startsOn.slice(0, 10).split("-").map(Number);
  return addDays(startsOn.slice(0, 10), (8 - new Date(y, m - 1, d).getDay()) % 7);
}
const weeksOf = (first: string, endsOn: string) => Math.max(1, Math.round((daysBetween(first, endsOn) + 1) / 7));
const notYet = (n: number) => (n <= 0 ? "Not yet" : `Not yet · ${n} ${n === 1 ? "day" : "days"}`);

/**
 * One step of a member's way in. `tone`: done (a green tick), todo (an empty ring), late (amber: worth a look).
 * `figure`: `when` is a day or a moment, drawn in the figures' face; otherwise it is words.
 */
export type MemberStep = { key: "email" | "link" | "horizon" | "end"; head: string; when: string; tone: "done" | "todo" | "late"; figure: boolean };

/**
 * A member's four steps, in order: the welcome email, the link, the horizon, and the day it ends (or the last day
 * that was set for them). null for a member put on the list by hand, who has no link and so no steps; the page says
 * their one line instead.
 *
 * `horizons` null: they could not be read (or have not been yet). The third and fourth steps then say so, and claim
 * nothing.
 */
export function memberSteps(r: MemberRow, horizons: Record<string, MemberHorizon> | null, today: string): MemberStep[] | null {
  if (!r.id) return null;
  const used = !!r.joined_at, h = used && horizons ? horizons[r.id] : undefined;
  const email: MemberStep = r.emailed_at ? { key: "email", head: "Welcome email sent", when: dayTime(r.emailed_at, today), tone: "done", figure: true }
    : !r.email ? { key: "email", head: "Link made by hand", when: dayTime(r.made_at, today), tone: "done", figure: true }
    : { key: "email", head: "Welcome email", when: "Not sent", tone: "late", figure: false };
  let link: MemberStep;
  if (used) link = { key: "link", head: "Link used", when: dayTime(r.joined_at!, today), tone: "done", figure: true };
  else if (r.state !== "waiting") link = { key: "link", head: "Link used", when: "Not used", tone: "todo", figure: false };
  else if (r.works_until && r.works_until < today) link = { key: "link", head: "Link used", when: "The link ran out", tone: "late", figure: false };
  else {
    const n = Math.max(0, daysBetween(localDay(r.emailed_at ?? r.made_at), today));
    // a link made by hand was sent by no email of ours, so nobody is late for it
    link = { key: "link", head: "Link used", when: notYet(n), tone: r.emailed_at && n >= QUIET_DAYS ? "late" : "todo", figure: false };
  }
  let horizon: MemberStep;
  if (!used) horizon = { key: "horizon", head: "Horizon started", when: "Not yet", tone: "todo", figure: false };
  else if (!horizons) horizon = { key: "horizon", head: "Horizon started", when: "Not read yet", tone: "todo", figure: false };
  else if (h) horizon = { key: "horizon", head: "Horizon started", when: dayTime(h.started_at, today), tone: "done", figure: true };
  else {
    const n = Math.max(0, daysBetween(localDay(r.joined_at!), today));
    horizon = { key: "horizon", head: "Horizon started", when: notYet(n), tone: r.state === "left" ? "todo" : n >= QUIET_DAYS ? "late" : "todo", figure: false };
  }
  let end: MemberStep;
  if (r.until && (r.state === "leaving" || r.state === "left")) end = r.state === "left"
    ? { key: "end", head: "Last day was", when: weekDay(r.until, today), tone: "done", figure: true }
    : { key: "end", head: "Last day", when: r.until === today ? "Today" : weekDay(r.until, today), tone: "late", figure: r.until !== today };
  else if (h) {
    const weeks = weeksOf(firstMondayOf(h.starts_on), h.ends_on), over = today > h.ends_on;
    end = { key: "end", head: `Week ${weeks} ${over ? "ended" : "ends"}`, when: weekDay(h.ends_on, today), tone: over ? "done" : "todo", figure: true };
  } else end = { key: "end", head: "Week 12 ends", when: "Not set", tone: "todo", figure: false };
  return [email, link, horizon, end];
}

/** One block of the bar, a week each: done, the week today is in, still to come, or cut (after a last day that was set). */
export type WeekBlock = "done" | "now" | "todo" | "cut";
export type WeekBar = {
  /** "Week 3 of 12", "Before week 1", "The 12 weeks are done". */ head: string;
  /** What is left, in words. */ note: string;
  blocks: WeekBlock[];
  /** Under the bar's two ends: the Monday week 1 begins, and the last day. */
  from: { label: string; day: string };
  to: { label: string; day: string };
};
const leftWords = (days: number): string => {
  if (days <= 0) return "The last day is today";
  const w = Math.floor(days / 7), d = days % 7;
  const ws = w ? `${w} ${w === 1 ? "week" : "weeks"}` : "", ds = d ? `${d} ${d === 1 ? "day" : "days"}` : "";
  return `${[ws, ds].filter(Boolean).join(" and ")} left`;
};

/**
 * A member's weeks as a bar: one block a week, counted from the Monday week 1 begins. null with no horizon to draw:
 * not started, not read, a link not used, somebody who has left, a member put on the list by hand.
 *
 * In the short first week (the days from the day it was set to the Sunday) no block is lit, and the bar says when
 * week 1 begins. With a last day set before the horizon's own, the weeks wholly after that day are drawn as cut.
 */
export function weekBar(r: MemberRow, horizons: Record<string, MemberHorizon> | null, today: string): WeekBar | null {
  if (!horizons || !r.id || (r.state !== "active" && r.state !== "leaving")) return null;
  const h = horizons[r.id];
  if (!h) return null;
  const first = firstMondayOf(h.starts_on), weeks = weeksOf(first, h.ends_on);
  const before = today < first, over = today > h.ends_on;
  const week = before ? 0 : Math.min(weeks, Math.floor(daysBetween(first, today) / 7) + 1);
  // a last day before the horizon's own: the week it falls in is the last one kept
  const cutAt = r.state === "leaving" && r.until && r.until < h.ends_on ? r.until : null;
  const keptWeeks = cutAt == null ? weeks : cutAt < first ? 0 : Math.floor(daysBetween(first, cutAt) / 7) + 1;
  const blocks: WeekBlock[] = Array.from({ length: weeks }, (_, i) => {
    const n = i + 1;
    if (over || n < week) return "done";
    if (n === week) return "now";
    return n > keptWeeks ? "cut" : "todo";
  });
  let head: string, note: string;
  if (before) {
    const n = daysBetween(today, first);
    head = "Before week 1"; note = n === 1 ? "Week 1 begins tomorrow" : `Week 1 begins in ${n} days`;
  } else if (over) { head = `The ${weeks} weeks are done`; note = `Ended ${weekDay(h.ends_on, today)}`; }
  else { head = `Week ${week} of ${weeks}`; note = leftWords(daysBetween(today, h.ends_on)); }
  if (cutAt != null && !over) note = `Stops on ${dayWords(cutAt, today)}${keptWeeks >= 1 ? `, in week ${keptWeeks}` : ", before week 1"}`;
  return {
    head, note, blocks,
    from: { label: before ? "Week 1 begins" : "Week 1 began", day: weekDay(first, today) },
    to: { label: over ? `Week ${weeks} ended` : cutAt != null ? `Week ${weeks} would end` : `Week ${weeks} ends`, day: weekDay(h.ends_on, today) },
  };
}

export const kindWords = (k: MemberKind | null): string => (k === "paying" ? "Paying" : k === "free" ? "Free" : "");
export const nameOf = (r: MemberRow): string => r.name?.trim() || r.email || "No name";

/** Which account used the link, when it is not the address the email went to. Apple's hidden address is said in words. */
export function signsInLine(r: MemberRow): string | null {
  const a = r.signs_in_with?.toLowerCase() ?? "";
  if (!a || a === r.email?.toLowerCase()) return null;
  return a.endsWith("@privaterelay.appleid.com") ? "Signs in with Apple, address hidden" : `Signs in as ${a}`;
}

/** Why the form cannot be sent yet, or null. The database checks again, by the same rule. */
export function notReady(name: string, email: string): string | null {
  if (!name.trim()) return "Type their name.";
  if (name.trim().length > 80 || /[<>]/.test(name)) return "That name is too long, or holds a character it cannot.";
  if (!/^[^@\s<>,;"]+@[^@\s<>,;"]+\.[^@\s<>,;"]+$/.test(email.trim()) || email.trim().length > 254) return "That is not an email address.";
  return null;
}

/** What the server answered, in words. `good`: the email went. A word this page does not know is a press that did not go through. */
export function answerWords(word: string, who: { name: string; email: string; until?: string | null; again?: boolean }, today: string): { text: string; good: boolean } {
  const { name, email } = who;
  switch (word) {
    case "sent": return { good: true, text: who.again ? `Sent again to ${email}. It is the same link, good for 30 more days.` : `Sent to ${email}. ${name} stays under Waiting until they use their link.` };
    case "not_sent": return { good: false, text: `${name} is on the page, but the email did not go. Press Send again in a minute.` };
    case "waiting": return { good: false, text: `${email} is under Waiting already. Press Send again beside it.` };
    case "active": return { good: false, text: `${email} is a member already. No email was sent.` };
    case "leaving": return { good: false, text: `${email} is a member${who.until ? ` until ${dayWords(who.until, today)}` : ""}. To keep them, press Change beside their name.` };
    case "used": return { good: false, text: `${name} has used the link already. No email was sent.` };
    case "gone": return { good: false, text: "That link is no longer there. No email was sent." };
    case "no_email": return { good: false, text: "That link was made by hand and has no address to send to." };
    case "bad_name": return { good: false, text: "That name is too long, or holds a character it cannot." };
    case "bad_email": return { good: false, text: "That is not an email address." };
    default: return { good: false, text: "That did not go through. Nothing was changed. Try again in a minute." };
  }
}

/** What member_last_day answered, in words. */
export function lastDayWords(word: string, name: string, day: string | null, today: string): string {
  if (word === "set" && day) return `${name} keeps Horizon until ${day === today ? "the end of today" : dayWords(day, today)}.`;
  if (word === "off") return `${name} has no last day now. Horizon stays on.`;
  if (word === "past") return "That day has passed. Choose today or a later day.";
  if (word === "gone") return "That member is no longer on the list.";
  return "That did not go through. Nothing was changed. Try again in a minute.";
}
