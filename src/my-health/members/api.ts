/**
 * The Skool community page's calls (METTracker supabase/migrations/20261217_members_page.sql and the member-welcome
 * function). The database decides who may make them: an account that is not the list's reader is answered with no rows
 * and refused every change. A member's link is never answered to this page.
 */
import type { SupabaseClient } from "@supabase/supabase-js";
import { SUPABASE_URL, SUPABASE_ANON_KEY } from "../../lib/supabase.ts";
import type { MemberHorizon, MemberKind, MemberRow } from "./members.ts";

/** Everyone who holds a place or a link. null: they could not be read just now (or the database has no such list yet). */
export async function readMembers(sb: SupabaseClient): Promise<MemberRow[] | null> {
  try {
    const { data, error } = await sb.rpc("members_list");
    return error || !Array.isArray(data) ? null : (data as MemberRow[]);
  } catch { return null; }
}

/**
 * Each member's newest horizon, by their link's id: the day Start was pressed, the Monday week 1 begins, the last
 * day. null: they could not be read just now, or the database has no such function yet (METTracker
 * supabase/migrations/20261229_member_notices.sql); the page then draws no line about a horizon.
 */
export async function readMemberHorizons(sb: SupabaseClient): Promise<Record<string, MemberHorizon> | null> {
  try {
    const { data, error } = await sb.rpc("members_horizons");
    if (error || !Array.isArray(data)) return null;
    const out: Record<string, MemberHorizon> = {};
    for (const r of data as any[]) if (r && typeof r.id === "string" && r.started_at && r.starts_on && r.ends_on) out[r.id] = { started_at: String(r.started_at), starts_on: String(r.starts_on).slice(0, 10), ends_on: String(r.ends_on).slice(0, 10) };
    return out;
  } catch { return null; }
}

export type SendAnswer = { word: string; until?: string | null } | { why: string };
async function call(sb: SupabaseClient, body: Record<string, unknown>): Promise<SendAnswer> {
  let status = 0, out: any = {};
  try {
    const { data: { session } } = await sb.auth.getSession();
    const resp = await fetch(`${SUPABASE_URL}/functions/v1/member-welcome`, {
      method: "POST",
      headers: { "content-type": "application/json", authorization: `Bearer ${session?.access_token ?? ""}`, apikey: SUPABASE_ANON_KEY },
      body: JSON.stringify(body),
    });
    status = resp.status; out = await resp.json().catch(() => ({}));
  } catch { return { why: "Could not reach the server. Check your connection, then look at the list before pressing again." }; }
  if (status === 200 && typeof out?.word === "string") return { word: out.word, until: typeof out.until === "string" ? out.until : null };
  if (status === 404) return { why: "The sender is not switched on yet." };
  if (status === 401) return { why: "Your sign-in has run out. Reload the page and sign in again." };
  if (status === 403) return { why: "This account may not do that." };
  if (status === 503) return { why: "The sender is not set up yet. No member was added." };
  return { word: "" };
}
/** A new member: the server makes the link and sends the welcome email. */
export const addMember = (sb: SupabaseClient, name: string, email: string, kind: MemberKind) => call(sb, { action: "add", name: name.trim(), email: email.trim(), kind });
/** The same link again, in the same email. */
export const sendAgain = (sb: SupabaseClient, id: string) => call(sb, { action: "again", id });

/** Set a member's last day, or take it off with null. Answers the database's word, or "" for a call that did not go through. */
export async function setLastDay(sb: SupabaseClient, place: string, day: string | null): Promise<string> {
  try { const { data, error } = await sb.rpc("member_last_day", { p_place: place, p_day: day }); return error || typeof data !== "string" ? "" : data; } catch { return ""; }
}
/** Take away a link nobody has used. */
export async function removeLink(sb: SupabaseClient, id: string): Promise<string> {
  try { const { data, error } = await sb.rpc("member_remove", { p_id: id }); return error || typeof data !== "string" ? "" : data; } catch { return ""; }
}
