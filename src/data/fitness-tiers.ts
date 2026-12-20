/**
 * The fitness tier tables, and the words the sheet prints for the two
 * field-test equations. Written once here so the sheet's page, the A4
 * sheet and the Find-your-number tool cannot drift apart. The arithmetic
 * itself is in first-number.ts; the lines and examples here are built from it.
 *
 * The table is the app's own: `data/met-thresholds.json` in the app repo,
 * `crfPerformanceCategories`. If the app's file changes, change this one the
 * same day. The equations are from `lib/calculations.ts` in the app.
 *
 * At every age it is Table 2 of Mandsager et al., JAMA Network Open 2018,
 * "Classification of Cardiorespiratory Fitness by Age and Sex", as printed
 * (doi 10.1001/jamanetworkopen.2018.3605, open full text PMC6324439). Two
 * corrections on 2026-12-20, each made with the app:
 *  - the rows for 40 and over (app PR 203): both files had credited the
 *    paper and held round bands 2 METs wide, 0.4 to 2.0 METs lower, with one
 *    row for 70 and over; the paper prints 70 to 79 and 80 and over as two;
 *  - the rows under 40: until then they were the Cooper Institute / ACSM
 *    1997 norms, six bands folded into five at other percentiles. "Elite"
 *    meant the top fifth under 40 and the top 2.3 per cent from 40, every
 *    cut-off rose at 40, and nearly every figure dropped a tier on the 40th
 *    birthday. The paper prints rows for 18 to 19, 20 to 29 and 30 to 39;
 *    those are the rows here now.
 * tests/tier-table.test.mjs types the paper's cells out again and checks
 * every one.
 */

import { RUN_LINES, WALK_LINES, runExampleText, walkExampleText, tierIndex, type Sex } from "./first-number.ts";
import { MIN_AGE } from "./age.ts";

/** The five categories, in order, as the app names them. */
export const TIER_LABELS = ["Low", "Below average", "Above average", "High", "Elite"] as const;

/** Short labels for a narrow table. */
export const TIER_SHORT = ["Low", "Below avg", "Above avg", "High", "Elite"] as const;

/**
 * One row per age band: the lower bound of each category in METs. The first
 * category runs from 0 to just under the second's lower bound; the last has
 * no ceiling. Lower bounds are what the app stores; the printed ranges are
 * derived (see `tierRanges`).
 */
export interface TierRow {
  age: string;
  /** Lower bound of Below average, Above average, High, Elite, in METs. */
  bounds: [number, number, number, number];
}

export const TIERS_MEN: TierRow[] = [
  { age: "18–19", bounds: [10.8, 13.0, 14.0, 16.3] },
  { age: "20–29", bounds: [10.3, 12.0, 13.7, 15.7] },
  { age: "30–39", bounds: [10.0, 11.2, 13.0, 15.0] },
  { age: "40–49", bounds: [9.8, 11.0, 12.5, 14.7] },
  { age: "50–59", bounds: [8.2, 10.0, 11.4, 14.0] },
  { age: "60–69", bounds: [7.0, 8.5, 10.0, 13.0] },
  { age: "70–79", bounds: [6.0, 7.0, 8.5, 11.5] },
  { age: "80+", bounds: [5.1, 6.3, 7.3, 10.0] },
];

export const TIERS_WOMEN: TierRow[] = [
  { age: "18–19", bounds: [10.0, 11.1, 13.0, 15.0] },
  { age: "20–29", bounds: [8.0, 10.0, 11.5, 14.3] },
  { age: "30–39", bounds: [7.7, 9.4, 10.9, 13.7] },
  { age: "40–49", bounds: [7.4, 9.0, 10.4, 13.3] },
  { age: "50–59", bounds: [7.0, 8.1, 10.0, 13.0] },
  { age: "60–69", bounds: [6.0, 7.0, 8.5, 11.1] },
  { age: "70–79", bounds: [5.0, 6.0, 7.0, 10.0] },
  { age: "80+", bounds: [4.4, 5.5, 6.3, 8.4] },
];

/** The five printed ranges for a row: "to 9.3", "9.4–10.3", …, "13.3+". */
export function tierRanges(row: TierRow): string[] {
  const [b1, b2, b3, b4] = row.bounds;
  const below = (n: number) => (Math.round((n - 0.1) * 10) / 10).toFixed(1);
  return [
    `to ${below(b1)}`,
    `${b1.toFixed(1)}–${below(b2)}`,
    `${b2.toFixed(1)}–${below(b3)}`,
    `${b3.toFixed(1)}–${below(b4)}`,
    `${b4.toFixed(1)}+`,
  ];
}

/**
 * Which row of a table an age reads: 18 to 19 on the first, then a decade each
 * from 20, and everyone of 80 and over on the last. The one copy of the rule
 * on the site (the app's is lib/crf.ts crfBracket). An age under 20, or one
 * that is not a number, answers 0, the 18 to 19 row, as the app's rule does;
 * the caller decides whether the table reaches that far.
 */
export function tierRowIndex(age: number): number {
  if (!(age >= 20)) return 0;
  return Math.min(1 + Math.floor((age - 20) / 10), TIERS_MEN.length - 1);
}

/** The table row for an age, or null under 18: Verve is for adults, and the paper's table starts at 18. */
export function tierRowFor(sex: Sex, age: number): TierRow | null {
  if (!(age >= MIN_AGE)) return null;
  const rows = sex === "female" ? TIERS_WOMEN : TIERS_MEN;
  return rows[tierRowIndex(age)];
}

/**
 * Where a figure lands for a person: the row, the tier (0 to 4), its label,
 * and where the next tier starts. The figure is compared as it is printed,
 * to one decimal, which is how a person reads the table on the sheet.
 */
export function tierFor(sex: Sex, age: number, mets: number): { row: TierRow; index: number; label: string; next: { label: string; from: number; away: number } | null } | null {
  const row = tierRowFor(sex, age);
  if (!row) return null;
  const shown = Math.round(mets * 10) / 10;
  const index = tierIndex(row.bounds, shown);
  const next = index < 4 ? { label: TIER_LABELS[index + 1], from: row.bounds[index], away: Math.round((row.bounds[index] - shown) * 10) / 10 } : null;
  return { row, index, label: TIER_LABELS[index], next };
}

/** The study the tiers come from, at every age, short, for a caption. */
export const TIER_SOURCE_SHORT = "Mandsager et al., JAMA Netw Open 2018";

export const TIER_SOURCES = {
  table: "Every age: Mandsager K et al., JAMA Network Open, 2018, Table 2. 122,007 patients at the Cleveland Clinic, treadmill tested.",
  meaning: "In the Cleveland Clinic study, below average rather than above carried about the same risk of dying as smoking or diabetes. A tier is a place in a table, and it moves.",
};

/** The Cooper 12-minute run (Cooper KH, JAMA, 1968), as the app computes it. The lines and the example are built from the arithmetic in first-number.ts. */
export const RUN = {
  lines: RUN_LINES,
  example: runExampleText().text,
  exampleMets: runExampleText().mets,
  source: "Cooper KH, JAMA, 1968.",
};

/** The six-minute walk, the line the app uses under 60 (Hong SH et al., 2019). Built from the same arithmetic. */
export const WALK = {
  lines: WALK_LINES,
  example: walkExampleText().text,
  exampleMets: walkExampleText().mets,
  source: "Hong et al., 2019, young adults. Over 60 the app uses a line that also takes height (Šagát et al., 2023).",
};

/** The retest window, as the app states it (thresholds file, crfRetestOutlook). */
export const RETEST =
  "Test again after about eight weeks of training. Sooner is hard to tell from a good or bad day (Hickson et al., 1981). That is the window the app uses.";

export const SAFETY =
  "A heart condition, chest pain on exertion, or told not to exert yourself? Walk, do not run, and ask your doctor first.";

/** Where the A4 sheet lives; linked from the welcome email, not from the page. */
export const SHEET_PDF = "/start/your-first-fitness-number.pdf";

/**
 * The sentence a person agrees to when they leave an address on the sheet's page. It
 * is stored with the row in newsletter_signups, so the record says what was
 * consented to, not just when. Change the wording here and the stored text
 * changes with it for new rows only.
 */
export const NEWSLETTER_CONSENT =
  "We use your address for the Verve newsletter, one letter a week, and for nothing else. Unsubscribe any time by replying to a letter.";
