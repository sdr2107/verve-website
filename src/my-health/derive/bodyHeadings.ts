/**
 * Body's list under six headings (canvas "Verve · My health, Horizon first", board 01; the founder, 31 December 2026:
 * "in the my health body section - the metabolic heart and muscle labs are categorized, rest is messy - can we tidy it
 * up under appropriate headings?", then, of the mock, "Board 1 - under headings closed").
 *
 * Until then the list was split by WHO lists a marker: the app's three (Metabolic, Heart, Muscle), then thirteen
 * sections a report can fill, sixteen lines. Now it is split by WHAT a marker is about:
 *
 *   Heart and metabolism   Metabolic · Heart
 *   Muscle and strength    Muscle
 *   Blood                  Blood count · Vitamins and iron · Inflammation
 *   Liver and kidney       Liver · Kidney · Urine
 *   Hormones               Thyroid · Other hormones
 *   Everything else        Other
 *
 * Twelve pages. The four "Other ..." lines that only held what the app has no row for (Other metabolic, Other lipids,
 * Other heart, Other muscle) are no longer pages of their own: each folds into the app's page it belongs to, where its
 * markers sit in a second card, "Also on your reports", read against the lab's printed range as before
 * (./reportSections.ts). Nothing leaves the page and no marker is drawn twice. An address someone kept for one of the
 * four (#body-lipids) opens the page it folded into.
 *
 * In the side list a heading is closed until it is pressed, and one is open at a time; a heading with no marker under
 * it is not listed. Pure; tests/body-headings.test.mjs.
 */
import { REPORT_SECTION_KEYS, type ReportSectionKey } from "./reportSections.ts";

/** The app's three shelves (the same three as state.ts APP_BODY_KEYS, named here so this file stands alone). */
export type AppBodyKey = "metabolic" | "heart" | "muscle";
const APP_KEYS: readonly string[] = ["metabolic", "heart", "muscle"];

/** The headings in the side list's order: the address-safe key, the name, and the pages under it in their order. */
export const BODY_HEADINGS = [
  { key: "heart-metabolism", title: "Heart and metabolism", sections: ["metabolic", "heart"] },
  { key: "muscle-strength", title: "Muscle and strength", sections: ["muscle"] },
  { key: "blood", title: "Blood", sections: ["blood", "vitamins", "inflammation"] },
  { key: "liver-kidney", title: "Liver and kidney", sections: ["liver", "kidney", "urine"] },
  { key: "hormones", title: "Hormones", sections: ["thyroid", "hormones"] },
  { key: "else", title: "Everything else", sections: ["other"] },
] as const;
export type BodyHeadingKey = (typeof BODY_HEADINGS)[number]["key"];

/** The report sections that are no longer pages: each one's markers sit on the app's page named here. */
export const BODY_FOLDED: Readonly<Record<string, AppBodyKey>> = { "metabolic-more": "metabolic", lipids: "heart", "heart-more": "heart", "muscle-more": "muscle" };

/** Body's pages, in the order the list and the arrows at a page's foot go through them. */
export const BODY_PAGE_KEYS: readonly string[] = BODY_HEADINGS.flatMap((h) => [...h.sections]);

/** The page a section's markers are on: itself, or the app's page it folded into. */
export const bodyPageOf = (section: string): string => BODY_FOLDED[section] ?? section;

/** The heading a section sits under; null for a word that is no section of Body. */
export function headingOf(section: string): BodyHeadingKey | null {
  const page = bodyPageOf(section);
  return BODY_HEADINGS.find((h) => (h.sections as readonly string[]).includes(page))?.key ?? null;
}
export const headingTitle = (key: string | null): string => BODY_HEADINGS.find((h) => h.key === key)?.title ?? "";

/** The report sections folded into one of the app's pages, in the report sections' own order. */
export const foldedInto = (app: string): ReportSectionKey[] => REPORT_SECTION_KEYS.filter((k) => BODY_FOLDED[k] === app);

/** Whether a page is one of the app's three: listed always, read or not. A report's page is listed only when it holds a marker. */
export const isAppPage = (section: string): boolean => APP_KEYS.includes(section);

/**
 * The figure beside each page and each heading in the side list: how many markers are on file there. For one of the
 * app's pages that is the rows of the app's list that have been read, plus what folded in from the reports; for a
 * report's page, its markers. A heading is the sum of its pages. `listed` is the pages to show: the app's always, a
 * report's only with a marker; a heading with none listed is not shown.
 */
export function bodyListCounts(appRead: Partial<Record<string, number>>, report: Partial<Record<string, number>>): {
  sections: Record<string, number>; headings: Record<string, number>; listed: string[];
} {
  const sections: Record<string, number> = {}, headings: Record<string, number> = {}, listed: string[] = [];
  for (const h of BODY_HEADINGS) {
    let sum = 0;
    for (const s of h.sections) {
      const n = isAppPage(s) ? (appRead[s] ?? 0) + foldedInto(s).reduce((a, k) => a + (report[k] ?? 0), 0) : report[s] ?? 0;
      sections[s] = n; sum += n;
      if (isAppPage(s) || n > 0) listed.push(s);
    }
    headings[h.key] = sum;
  }
  return { sections, headings, listed };
}
