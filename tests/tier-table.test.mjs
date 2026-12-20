/**
 * The fitness tier table, at every age, is Table 2 of Mandsager et al., JAMA Network Open 2018,
 * "Classification of Cardiorespiratory Fitness by Age and Sex", AS PRINTED (doi 10.1001/jamanetworkopen.2018.3605,
 * open full text PMC6324439). Read from the full text on 20 December 2026.
 *
 * Why a test types the table out again: until that day src/data/fitness-tiers.ts (a hand copy of the app's
 * file) credited the paper and held other numbers, and so did everything built from it: the sheet's page, the
 * A4 sheet, the Find-your-number tool, the search index, My health. The rows below are the paper's printed
 * cells, written the way the paper writes them; the app's repository holds the same test for its own file.
 *
 * Under 40 the site read a second table until the same day (Cooper Institute / ACSM 1997, six bands folded into
 * five at other percentiles): one tier word meant two things, and nearly every figure dropped a tier on the 40th
 * birthday. The paper prints rows for 18-19, 20-29 and 30-39; the site now reads those. In five of their cells the
 * paper prints a whole number without its ".0" ("10-11.0"); they are typed as printed and `whole` writes it back.
 */
import { test } from "node:test";
import assert from "node:assert/strict";
import { TIERS_MEN, TIERS_WOMEN, TIER_LABELS, tierFor, tierRanges, tierRowFor, tierRowIndex } from "../src/data/fitness-tiers.ts";

/** Low | Below average | Above average | High | Elite, in METs, as Table 2 prints them. */
const TABLE_2 = {
  women: {
    "18–19": ["<10.0", "10-11.0", "11.1-12.9", "13-14.9", "≥15.0"],
    "20–29": ["<8.0", "8.0-9.9", "10-11.4", "11.5-14.2", "≥14.3"],
    "30–39": ["<7.7", "7.7-9.3", "9.4-10.8", "10.9-13.6", "≥13.7"],
    "40–49": ["<7.4", "7.4-8.9", "9.0-10.3", "10.4-13.2", "≥13.3"],
    "50–59": ["<7.0", "7.0-8.0", "8.1-9.9", "10.0-12.9", "≥13.0"],
    "60–69": ["<6.0", "6.0-6.9", "7.0-8.4", "8.5-11.0", "≥11.1"],
    "70–79": ["<5.0", "5.0-5.9", "6.0-6.9", "7.0-9.9", "≥10.0"],
    "80+":   ["<4.4", "4.4-5.4", "5.5-6.2", "6.3-8.3", "≥8.4"],
  },
  men: {
    "18–19": ["<10.8", "10.8-12.9", "13.0-13.9", "14-16.2", "≥16.3"],
    "20–29": ["<10.3", "10.3-11.9", "12.0-13.6", "13.7-15.6", "≥15.7"],
    "30–39": ["<10.0", "10-11.1", "11.2-12.9", "13.0-14.9", "≥15.0"],
    "40–49": ["<9.8", "9.8-10.9", "11.0-12.4", "12.5-14.6", "≥14.7"],
    "50–59": ["<8.2", "8.2-9.9", "10.0-11.3", "11.4-13.9", "≥14.0"],
    "60–69": ["<7.0", "7.0-8.4", "8.5-9.9", "10.0-12.9", "≥13.0"],
    "70–79": ["<6.0", "6.0-6.9", "7.0-8.4", "8.5-11.4", "≥11.5"],
    "80+":   ["<5.1", "5.1-6.2", "6.3-7.2", "7.3-9.9", "≥10.0"],
  },
};

/** A row of the site's table written the way the paper prints one. */
function printed(row) {
  const [b1, b2, b3, b4] = row.bounds;
  const f = (n) => n.toFixed(1), below = (n) => f(Math.round((n - 0.1) * 10) / 10);
  return [`<${f(b1)}`, `${f(b1)}-${below(b2)}`, `${f(b2)}-${below(b3)}`, `${f(b3)}-${below(b4)}`, `≥${f(b4)}`];
}

/** A printed cell with ".0" written back on a whole number: "10-11.0" reads "10.0-11.0". */
const whole = (cell) => cell.replace(/(^|[<≥-])(\d+)(?=-|$)/g, "$1$2.0");

test("a printed cell is read the way the paper means it", () => {
  assert.equal(whole("10-11.0"), "10.0-11.0");
  assert.equal(whole("14-16.2"), "14.0-16.2");
  assert.equal(whole("9.8-10.9"), "9.8-10.9");
  assert.equal(whole("<10.0"), "<10.0");
  assert.equal(whole("≥15.0"), "≥15.0");
});

test("every row is Table 2 of Mandsager 2018, every cell: 18 to 19, each decade, and 70 to 79 and 80 and over as two rows", () => {
  for (const [who, rows] of [["women", TIERS_WOMEN], ["men", TIERS_MEN]]) {
    assert.deepEqual(rows.map((r) => r.age), Object.keys(TABLE_2[who]), `${who}: the paper's eight rows, and no others`);
    assert.deepEqual(rows.map((r) => r.age), ["18–19", "20–29", "30–39", "40–49", "50–59", "60–69", "70–79", "80+"]);
    for (const row of rows) assert.deepEqual(printed(row), TABLE_2[who][row.age].map(whole), `${who} ${row.age}`);
  }
});

test("the table never asks more of an older age: no cut-off rises from one row to the next", () => {
  // What the second table broke: with it every cut-off ROSE at 40 (women's Elite from 10.2 to 13.3 METs).
  for (const rows of [TIERS_WOMEN, TIERS_MEN]) {
    for (let r = 1; r < rows.length; r++) rows[r].bounds.forEach((b, i) => assert.ok(b <= rows[r - 1].bounds[i], `${rows[r].age} bound ${i}`));
  }
});

test("the 40th birthday no longer costs a tier", () => {
  // By the second table a woman at 10.3 METs was Elite at 39 and Above average at 40.
  assert.equal(tierFor("female", 39, 10.3).label, "Above average");
  assert.equal(tierFor("female", 40, 10.3).label, "Above average");
  assert.equal(tierFor("male", 39, 10.5).label, "Below average");
  assert.equal(tierFor("male", 40, 10.5).label, "Below average");
  for (const sex of ["female", "male"]) {
    for (let m = 30; m <= 200; m++) assert.ok(tierFor(sex, 40, m / 10).index >= tierFor(sex, 39, m / 10).index, `${sex} at ${m / 10}`);
  }
});

test("under 40 a figure is graded by the paper's rows", () => {
  assert.equal(tierFor("male", 25, 12.0).label, "Above average");
  assert.equal(tierFor("male", 25, 11.9).label, "Below average");
  assert.equal(tierFor("female", 25, 9.9).label, "Below average");
  assert.equal(tierFor("female", 35, 10.8).label, "Above average");
  assert.equal(tierFor("male", 18, 13.0).label, "Above average");
  assert.equal(tierFor("female", 19, 9.9).label, "Low");
});

test("the ranges the sheet prints are the paper's", () => {
  assert.deepEqual(tierRanges(TIERS_MEN.find((r) => r.age === "40–49")), ["to 9.7", "9.8–10.9", "11.0–12.4", "12.5–14.6", "14.7+"]);
  assert.deepEqual(tierRanges(TIERS_WOMEN.find((r) => r.age === "80+")), ["to 4.3", "4.4–5.4", "5.5–6.2", "6.3–8.3", "8.4+"]);
});

test("an age reads the paper's row", () => {
  assert.deepEqual([18, 19, 20, 29, 30, 39, 40, 49, 50, 69, 70, 79, 80, 96].map(tierRowIndex), [0, 0, 1, 1, 2, 2, 3, 3, 4, 5, 6, 6, 7, 7]);
  assert.equal(tierRowIndex(17), 0, "under 18 answers the first row; tierRowFor is what refuses it");
  assert.equal(tierRowIndex(NaN), 0);
  assert.equal(tierRowFor("male", 19).age, "18–19");
  assert.equal(tierRowFor("female", 18).age, "18–19");
  assert.equal(tierRowFor("male", 17), null, "Verve is for adults, and the paper's table starts at 18");
  assert.equal(tierRowFor("male", 74).age, "70–79");
  assert.equal(tierRowFor("female", 83).age, "80+");
});

test("where a figure lands, by the paper", () => {
  const label = (sex, age, mets) => tierFor(sex, age, mets).label;
  // the three examples of the week 1 lesson, all at 9 METs
  assert.equal(label("male", 45, 9), "Low");
  assert.equal(label("female", 45, 9), "Above average");
  assert.equal(label("male", 65, 9), "Above average");
  // 80 and over is read against its own row
  assert.equal(label("male", 74, 7.0), "Above average");
  assert.equal(label("male", 82, 7.3), "High");
  // the first figure of every tier lands in that tier, in every row
  for (const [sex, rows] of [["female", TIERS_WOMEN], ["male", TIERS_MEN]]) {
    for (const [age, band] of [[45, "40–49"], [55, "50–59"], [65, "60–69"], [75, "70–79"], [85, "80+"]]) {
      const row = rows.find((r) => r.age === band);
      row.bounds.forEach((b, i) => {
        assert.equal(label(sex, age, b), TIER_LABELS[i + 1], `${sex} ${band} at ${b}`);
        assert.equal(label(sex, age, Math.round((b - 0.1) * 10) / 10), TIER_LABELS[i], `${sex} ${band} just under ${b}`);
      });
    }
  }
});

test("the landing page's sample frame: 8.7 METs for the page's sample person is Low", async () => {
  // LandingGlimpses.astro reads its word and its lit segment from tierFor for WALK_EXAMPLE's person at 8.7 METs.
  // The frame said "Below average", typed by hand, until the table was corrected; this is what it reads now.
  const { WALK_EXAMPLE } = await import("../src/data/first-number.ts");
  assert.equal(WALK_EXAMPLE.sex, "male");
  assert.equal(WALK_EXAMPLE.age, 45);
  const t = tierFor(WALK_EXAMPLE.sex, WALK_EXAMPLE.age, 8.7);
  assert.equal(t.label, "Low");
  assert.equal(t.index, 0);
  assert.equal(t.next.from, 9.8);
});

test("the tool's scale has room for every row's top tier", () => {
  // FirstNumber.astro draws each ladder from 0 to one MET past the highest Elite line in the table.
  const axis = Math.ceil(Math.max(...[...TIERS_MEN, ...TIERS_WOMEN].map((r) => r.bounds[3]))) + 1;
  assert.equal(axis, 18);
  for (const row of [...TIERS_MEN, ...TIERS_WOMEN]) assert.ok(axis - row.bounds[3] >= 1, `${row.age}: Elite has at least one MET of the scale`);
});
