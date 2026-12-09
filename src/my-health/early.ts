/**
 * The early read (docs/my-health-architecture.md, step 6): a signed-in person's numbers, read while they are still
 * on another page of the site and kept where My health looks first (store.ts). ./earlyGate.ts says when; the site
 * header asks it on every page and loads this file only when a read is due.
 *
 * What it does, in order:
 *   1. today's numbers already on the device: nothing to do. My health paints them and reads again behind them.
 *   2. otherwise the site's own client (../lib/supabase, loaded only now) gives the session, renewing a sign-in that
 *      has run out. That is the wait the page used to make the reader sit through.
 *   3. one request, my_health_document, the same one My health makes, and the answer is kept under the same two
 *      names My health keeps it under (fetchDocument in pages/my-health.astro).
 *
 * Nothing is drawn and nothing is decided here: My health still reads the numbers again when it opens, and redraws
 * only if they differ. A reader who has signed out meanwhile gets nothing put on the device.
 */
import { readDocument, writeDocument } from "./store";
import type { MyHealthDocument } from "./document";
import { EARLY_KEY, dayOf, earlyStamp, savedSession } from "./earlyGate";

/** "kept": today's numbers were already here. "read": they were read and kept. "none": no session, or no answer to keep. */
export type EarlyResult = "kept" | "read" | "none";

const stored = (key: string): string | null => { try { return localStorage.getItem(key); } catch { return null; } };

export async function readEarly(o: { sessionKey: string; person: string }): Promise<EarlyResult> {
  const saved = savedSession(stored(o.sessionKey));
  if (!saved) return "none";
  // an answered read is not asked again today (earlyGate.ts); a private window that cannot keep the stamp asks again
  const stamp = () => { try { localStorage.setItem(EARLY_KEY, earlyStamp(dayOf(new Date()), saved.uid, o.person)); } catch { /* fine */ } };
  if (await readDocument(saved.uid, o.person, true)) { stamp(); return "kept"; }
  const { supabase } = await import("../lib/supabase");
  const { data: { session } } = await supabase.auth.getSession();
  if (!session || session.user.id !== saved.uid) return "none";
  const { data, error } = await supabase.rpc("my_health_document", o.person ? { person: o.person } : {});
  stamp();
  if (error || !data) return "none";
  // signed out meanwhile, in this tab or another: nothing of theirs is put on the device
  if (savedSession(stored(o.sessionKey))?.uid !== saved.uid) return "none";
  const doc = data as MyHealthDocument;
  await writeDocument(saved.uid, o.person, doc);
  if (doc.person?.id && doc.person.id !== o.person) await writeDocument(saved.uid, doc.person.id, doc);
  return "read";
}
