/**
 * The Skool community page: who is waiting, who is in, who is leaving, and the words for each. (Mock of 17 December
 * 2026, approved by the founder that day; "a separate page or a card for skool community, so we do not confuse it
 * with anything".)
 *
 * The rows come from the database's members_list() (METTracker supabase/migrations/20261217_members_page.sql), which
 * decides each member's state and answers the page's one reader only. This file puts the rows in groups and says
 * them. It decides nothing about who holds Pro or Horizon, and it never sees a member's link: the page is not sent it.
 *
 *   waiting   the link is not used yet. Pro and Horizon are off.
 *   active    they used their link. No last day is set.
 *   leaving   a last day is set and has not passed.
 *   left      the last day has passed.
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
    { key: "waiting", head: "Waiting", note: "Link not used yet. Pro and Horizon are still off.", rows: of("waiting").sort(latest((r) => r.emailed_at ?? r.made_at)) },
    { key: "active", head: "Active", note: "They used their link. Pro and Horizon are on.", rows: of("active").sort(latest((r) => r.joined_at)) },
    { key: "leaving", head: "Leaving", note: "Pro and Horizon stop by themselves after the last day.", rows: of("leaving").sort((a, b) => String(a.until).localeCompare(String(b.until))) },
    { key: "left", head: "Left", note: "Pro and Horizon are off.", rows: of("left").sort(latest((r) => r.until)) },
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
  if (word === "set" && day) return `${name} keeps Pro and Horizon until ${day === today ? "the end of today" : dayWords(day, today)}.`;
  if (word === "off") return `${name} has no last day now. Pro and Horizon stay on.`;
  if (word === "past") return "That day has passed. Choose today or a later day.";
  if (word === "gone") return "That member is no longer on the list.";
  return "That did not go through. Nothing was changed. Try again in a minute.";
}
