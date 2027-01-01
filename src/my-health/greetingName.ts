/**
 * The name a person is greeted by: the first word of the name on their account, past a title.
 *
 * "Dr. Asha Rao" is greeted as Asha, not as "Dr." (the founder, 1 January 2027). The welcome email has greeted this
 * way since it was written (METTracker supabase/functions/member-welcome/letter.ts greetingName); the website took the
 * first word whole, so an account named with a title was greeted by the title.
 *
 * A title is dropped only when a name follows it: an account named "Dr" alone is greeted as "Dr". A title written
 * against the name ("Dr.Asha") is taken off too. Pure; tests/greeting-name.test.mjs.
 */
const TITLE = /^(dr|mr|mrs|ms|miss|prof)\.?$/i;
const TITLE_JOINED = /^(?:dr|mr|mrs|ms|prof)\.(?=\p{L})/iu;

export function greetingName(name: string | null | undefined): string {
  const words = String(name ?? "").replace(/[\u0000-\u001f\u007f]+/g, " ").trim().split(/\s+/).filter(Boolean);
  const first = words.find((w) => !TITLE.test(w)) ?? words[0] ?? "";
  return first.replace(TITLE_JOINED, "");
}
