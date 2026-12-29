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
 * A member who is in has one line more (the founder, 29 December 2026: "We should get a notification once user
 * starts his horizon - so we have a record of that, this is useful if they cancel skool subscription"): whether
 * their horizon is started, on which day, and which week it is in. The days come from the database's
 * members_horizons() (METTracker supabase/migrations/20261229_member_notices.sql). Until that is there the line is
 * not drawn.
 *
 * Pure; tests/members.test.mjs.
 */
import { daysBetween, localDay } from "../derive/format.ts";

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

/** A member's newest horizon, by the days alone: when Start was pressed, the Monday week 1 begins, and its last day. */
export type MemberHorizon = { started_at: string; starts_on: string; ends_on: string };
const SHORT_MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
/** "13 Jan", with the year when it is not this one. The months are written here, so every browser says the same three letters. */
export function shortDay(day: string, today: string): string {
  const [y, m, d] = day.slice(0, 10).split("-").map(Number);
  return `${d} ${SHORT_MONTHS[m - 1] ?? ""}${day.slice(0, 4) === today.slice(0, 4) ? "" : ` ${y}`}`;
}
/**
 * The line about a member's horizon: "Horizon started 13 Jan · week 1 of 12", or "Horizon not started · 4 days",
 * which is worth looking at from the third day. null where there is nothing to say: somebody who has not used their
 * link, somebody who has left, a member put on the list by hand, and `horizons` null (they could not be read).
 */
export function horizonLine(r: MemberRow, horizons: Record<string, MemberHorizon> | null, today: string): { text: string; late: boolean } | null {
  if (!horizons || !r.id || (r.state !== "active" && r.state !== "leaving")) return null;
  const h = horizons[r.id];
  if (!h) {
    const n = r.joined_at ? Math.max(0, daysBetween(localDay(r.joined_at), today)) : 0;
    return { text: n === 0 ? "Horizon not started" : `Horizon not started · ${n} ${n === 1 ? "day" : "days"}`, late: n >= QUIET_DAYS };
  }
  const started = `Horizon started ${shortDay(localDay(h.started_at), today)}`;
  if (today < h.starts_on) return { text: `${started} · week 1 begins ${shortDay(h.starts_on, today)}`, late: false };
  if (today > h.ends_on) return { text: `${started} · ended ${shortDay(h.ends_on, today)}`, late: false };
  const weeks = Math.max(1, Math.round((daysBetween(h.starts_on, h.ends_on) + 1) / 7));
  const week = Math.min(weeks, Math.floor(daysBetween(h.starts_on, today) / 7) + 1);
  return { text: `${started} · week ${week} of ${weeks}`, late: false };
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
