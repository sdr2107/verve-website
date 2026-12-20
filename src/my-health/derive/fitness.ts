/**
 * Fitness, one card, two units (canvas "My health, redesigned", board 12).
 * A MET is VO₂ divided by 3.5; the two are one measurement. The five bands
 * of the strip come from src/data/fitness-tiers.ts for the person's age and
 * sex, never typed here.
 *
 * THE TIER SHOWN (from 20 Dec 2026) is the table's own answer for the figure,
 * read against the person's age on the day of the test and their sex: the
 * app's rule (METTracker lib/crfGrade.ts). Until then it was the category the
 * app had saved with the test. That word is saved once, on the day; when the
 * 40-and-over rows were corrected to the paper's, a saved "below average"
 * could sit on a strip that now puts the same figure in Low, and stays so
 * until the person's phone has the corrected build and has synced. The saved
 * word is still what shows when the page does not know the age or the sex.
 */
import { TIERS_MEN, TIERS_WOMEN, TIER_LABELS, TIER_SHORT, tierRanges, tierRowIndex, type TierRow } from "../../data/fitness-tiers.ts";
import { tierIndex } from "../../data/first-number.ts";
import { ageOn } from "../horizon/heartBand.ts";

export const VO2_CAVEAT = "Estimated by your wearable; such estimates miss the lab figure by 7 to 16 % on average.";

/** The row of the tier table for this age and sex; under 20, or an unknown age, reads the 18–19 row, an unknown sex the men's. */
export function tierRowFor(age: number | null | undefined, sex: string | null | undefined): TierRow {
  const rows = String(sex ?? "").toLowerCase() === "female" ? TIERS_WOMEN : TIERS_MEN;
  return rows[tierRowIndex(Number(age) || 0)];
}
/** As much of the profile as a tier is read from. */
type TierProfile = { age?: unknown; sex?: unknown; date_of_birth?: unknown } | null | undefined;
/** The person's age on the day of a test: from the date of birth where one is on file, else the age on file. Null with neither. */
export function ageOnTestDay(profile: TierProfile, day: string | null | undefined): number | null {
  const then = ageOn(typeof profile?.date_of_birth === "string" ? profile.date_of_birth : null, String(day ?? ""));
  if (then != null && then > 0) return then;
  return Number(profile?.age) > 0 ? Number(profile?.age) : null;
}
/** The row a test is read against: the age on the day of the test, and the sex. With no day it is the row for the age on file. */
export function tierRowForTest(profile: TierProfile, day: string | null | undefined): TierRow {
  return tierRowFor(ageOnTestDay(profile, day), profile?.sex as string | null | undefined);
}
/** Where a METs figure sits in a row: 0 low … 4 elite. Read as it is printed, to one decimal, the way the app reads it. */
export function tierIndexOf(mets: number, row: TierRow): number {
  return tierIndex(row.bounds, Math.round(mets * 10) / 10);
}
/**
 * The tier a test shows on the page (see the note at the top): the table's answer for the figure when the
 * page knows the person's age and sex; otherwise the word the app saved, and with neither, nothing.
 */
export function tierIndexShown(mets: number | null | undefined, category: unknown, profile: TierProfile, row: TierRow): number | null {
  const known = Number(profile?.age) > 0 && String(profile?.sex ?? "").trim() !== "";
  if (known && mets != null && Number.isFinite(mets)) return tierIndexOf(mets, row);
  return tierIndexFromCategory(category) ?? (mets != null && Number.isFinite(mets) ? tierIndexOf(mets, row) : null);
}
/** The app's stored category ("aboveAverage", "above-average", "Above average"…) as an index; null when it says nothing. */
export function tierIndexFromCategory(cat: unknown): number | null {
  const k = String(cat ?? "").toLowerCase().replace(/[^a-z]/g, "");
  return k === "low" ? 0 : k === "belowaverage" ? 1 : k === "aboveaverage" ? 2 : k === "high" ? 3 : k === "elite" ? 4 : null;
}
/** "Above average for your age and sex" */
export const tierWords = (i: number, self = true) => `${TIER_LABELS[i]} for ${self ? "your" : "their"} age and sex`;
export const tierShort = (i: number) => TIER_SHORT[i];
/** The five printed ranges of a row, "to 7.9", "8.0–9.9", … */
export const tierRangeWords = (row: TierRow) => tierRanges(row);
/** METs from a test row: the stored capacity, else VO₂max ÷ 3.5. */
export const metsOfTest = (c: any): number | null => c == null ? null : c.met_capacity != null ? Number(c.met_capacity) : c.vo2max != null ? Number(c.vo2max) / 3.5 : c.v != null ? Number(c.v) / 3.5 : null;
export const vo2OfTest = (c: any): number | null => c == null ? null : c.vo2max != null ? Number(c.vo2max) : c.v != null ? Number(c.v) : c.met_capacity != null ? Number(c.met_capacity) * 3.5 : null;
