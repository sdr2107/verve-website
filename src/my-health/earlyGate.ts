/**
 * The early read's gate: whether this page view should read a signed-in person's numbers ahead of a visit to My
 * health (docs/my-health-architecture.md, step 6; the read itself is ./early.ts).
 *
 * WHY. The founder, 9 December 2026: "the website still lags when i move from science page to horizon". My health
 * paints the numbers kept on the device at once, but only numbers kept the same day (store.ts), and its head start
 * leaves only while the saved sign-in is still valid, which is an hour. So the first visit after a gap renewed the
 * sign-in, then asked for the numbers, one after the other: about two seconds of grey boxes. The early read does
 * both while the person is still on another page of the site, so My health finds today's numbers kept.
 *
 * Small on purpose, and pure: it is in every page's first script, for every visitor, so it imports nothing and reads
 * only what the page hands it. A stranger costs one look at local storage.
 *
 * ONE READ A DAY. A read that was answered leaves a stamp on the device (EARLY_KEY): this day, this account, this
 * person. While the stamp stands the gate is shut, so a device asks the server at most once a day this way.
 */

/** Where one early read leaves its stamp (local storage). */
export const EARLY_KEY = "mh-early";
/** Where My health remembers whose page this tab has open (session storage); "" is the account's own. The page's own PERSON_KEY. */
export const PERSON_KEY = "mh-person";

export type SavedSession = { uid: string; /** When the sign-in runs out, in ms; 0 when it does not say. */ expiresAt: number };

/** The sign-in the Supabase client keeps on the device, as far as the gate needs it: null for none, and for one that cannot be renewed. */
export function savedSession(raw: string | null | undefined): SavedSession | null {
  if (!raw) return null;
  try {
    const s = JSON.parse(raw);
    const uid = s?.user?.id;
    if (!s?.refresh_token || typeof uid !== "string" || !uid) return null;
    return { uid, expiresAt: typeof s.expires_at === "number" ? s.expires_at * 1000 : 0 };
  } catch { return null; }
}

/** The day as the document store counts it (store.ts readDocument): the device's own calendar day. */
export const dayOf = (now: Date): string => now.toLocaleDateString("en-CA");

/** The stamp one answered read leaves: this day, this account, this person. */
export const earlyStamp = (day: string, uid: string, person: string): string => `${day}|${uid}|${person}`;

export type EarlyAsk = {
  /** location.pathname, .search and .hash of the page asking. */ path: string; search: string; hash: string;
  session: SavedSession | null;
  /** What local storage holds under EARLY_KEY. */ stamp: string | null;
  day: string;
  /** The person this tab remembers; "" for the account's own. */ person: string;
  online: boolean;
  /** The device asked for less data to be used. */ saveData: boolean;
};

/** Whether this page view reads the numbers early. */
export function earlyDue(a: EarlyAsk): boolean {
  if (!a.session) return false;                                 // a stranger: nothing to read
  if (/^\/my-health(\/|$)/.test(a.path)) return false;          // My health reads its own
  // a sign-in on its way back is left to the page it returns to
  if (/[?&](code|error|error_code)=/.test(a.search) || /(^|[#&])(access_token|error)=/.test(a.hash)) return false;
  if (!a.online || a.saveData) return false;
  return a.stamp !== earlyStamp(a.day, a.session.uid, a.person); // once a day for this account and person
}
