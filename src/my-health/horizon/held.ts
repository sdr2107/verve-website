/**
 * Whether the signed-in account holds a horizon of its own: asked by the Horizon page (pages/horizon.astro), which
 * shows its five questions only to a member who holds none (31 December 2026, the founder's recording: a member
 * with a horizon was asked them again).
 *
 * THE SAME RULE AS MY HEALTH'S. My health keeps this answer from the horizons it reads for the page
 * (views/Horizon.tsx tellHorizons, known.ts `horizon`): an open horizon, or one read to its date, counts; one
 * stopped the old way does not (./access.ts isShownHorizon). This is the light form of that read: ids and the day a
 * horizon closed, and for the closed ones whether a final read exists. No target, no plan, no figure is read.
 *
 * `heldFrom` is pure; tests/member-bar.test.mjs.
 */
import type { SupabaseClient } from "@supabase/supabase-js";
import { isShownHorizon } from "./access.ts";

/** From the horizons' rows and the ids of those that carry a final read: is there one the page can show? */
export function heldFrom(rows: { id: string; closed_at: string | null }[], finals: string[]): boolean {
  const read = new Set(finals);
  return rows.some((h) => isShownHorizon({ closed_at: h.closed_at, checkins: read.has(h.id) ? [{ kind: "final" }] : [] }));
}

/**
 * true or false as the database says; null when it could not be asked. The account's own person is the one that
 * carries its id (people.account_id, as pages/my-health.astro loadPeople finds it); an account with no person yet
 * has never set anything.
 */
export async function ownHorizonHeld(sb: SupabaseClient, uid: string): Promise<boolean | null> {
  if (!uid) return null;
  try {
    const mine = await sb.from("people").select("id").eq("account_id", uid);
    if (mine.error) return null;
    const people = (mine.data ?? []).map((p: { id: string }) => p.id);
    if (!people.length) return false;
    const hs = await sb.from("horizons").select("id, closed_at").in("person_id", people);
    if (hs.error) return null;
    const rows = (hs.data ?? []) as { id: string; closed_at: string | null }[];
    const closed = rows.filter((h) => h.closed_at).map((h) => h.id);
    // an open one settles it, and so does no row at all: the final reads are asked for only when every row is closed
    if (!closed.length || closed.length < rows.length) return heldFrom(rows, []);
    const fin = await sb.from("horizon_checkins").select("horizon_id").in("horizon_id", closed).eq("kind", "final");
    if (fin.error) return null;
    return heldFrom(rows, (fin.data ?? []).map((c: { horizon_id: string }) => String(c.horizon_id)));
  } catch { return null; }
}
