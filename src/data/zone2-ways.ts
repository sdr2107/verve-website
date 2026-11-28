/**
 * "Ways to do your zone 2": the activities the Horizon page may name, and the two rules that choose among them
 * (the founder, 28 November 2026: "If someone can't run due to pain or otherwise, we can give suggestions to user
 * what can he do weekly - walking, brisk walking etc, rather than hardcoding the same intensity for everyone -
 * baseline fitness and the questionnaire should be a guide to answer that").
 *
 * RULE 1, HOW CLOSE AN ACTIVITY MUST SIT TO A PERSON'S ZONE 2. No new number. An activity is named when its
 * Compendium MET value falls inside the person's own zone 2, written in METs: zone 2 is 40% to 60% of heart-rate
 * reserve (plan-rules.ts zone2), heart-rate reserve tracks oxygen-uptake reserve (plan-rules.ts metPerMinute), so
 * the band is 1 + 0.40 x (fitness - 1) to 1 + 0.60 x (fitness - 1), with the fitness test's result in METs. With
 * no fitness test on file the band is the guideline's own range for moderate effort (`guidelineBand` below).
 * Among the activities inside the band, the one nearest the plan's own zone 2 level (guidePlan.ts metPerMinute)
 * comes first, one from each family, `most` at the most. Nothing above the band is ever named.
 *
 * RULE 2, WHAT IS LEFT OUT FOR PAIN. Verve's own rule, and it is no more than the person's own answer: the fourth
 * question's second choice reads "Pain or an injury when I run or jump" (questionnaire.ts), so every row in which
 * the person runs or jumps is marked `runsOrJumps` and is never named to someone who chose it. The marks are
 * Verve's reading of each row; no published list marks them.
 *
 * WHAT THIS IS NOT. A Compendium value is an average for adults doing the activity as described. It does not know
 * the person, the hill or the day. The page says so, and gives the heart-rate band and the talk test beside the
 * names: those decide on the day. Nothing is counted from this table: a session is credited by the app, from its
 * own table and the heart rate.
 *
 * A DIFFERENCE TO KNOW ABOUT. The app's own activity table (METTracker data/activity-compendium.json) still holds
 * the 2011 edition's values for the activities people log by hand (brisk walking 4.3 METs there, 4.8 here). The
 * rows below are the 2024 edition's, each read on the day given. The two tables do different jobs and neither
 * feeds the other.
 *
 * tests/ways.test.mjs holds the figures, the marks and both rules.
 */
export type WayFamily = "walk" | "cycle" | "water" | "gym" | "run" | "dance";
export type WayRow = {
  /** The Compendium's own five-digit code. */ code: string;
  /** Its MET value in the 2024 Adult Compendium. */ met: number;
  /** The Compendium's own wording for the row. */ compendium: string;
  /** What the page calls it. */ label: string;
  family: WayFamily;
  /** The person runs or jumps in it (rule 2: Verve's own mark). */ runsOrJumps: boolean;
};

const ZONE2_WAYS = {
  /** The day every row and figure below was read at its source. */
  checked: "2026-11-28",
  table: {
    label: "The activities Verve may name, with the Compendium's code and MET value for each",
    source: "2024 Adult Compendium of Physical Activities: Herrmann SD, Willis EA, Ainsworth BE, et al. J Sport Health Sci. 2024;13(1):6-12 (PMID 38242596; DOI 10.1016/j.jshs.2023.10.010). Each row read at pacompendium.com (Walking, Bicycling, Water activities, Conditioning exercise, Running, Dancing) on 28 November 2026. That edition is for adults of 19 to 59: its authors took out the data from people of 60 and over.",
    checked: "2026-11-28",
  },
  band: {
    label: "An activity is named when its MET value is inside the person's own zone 2, written in METs",
    source: "No new number: zone 2 is plan-rules.ts zone2 (40% to 60% of heart-rate reserve), and the step from heart-rate reserve to METs is plan-rules.ts metPerMinute (Swain DP, Leutholtz BC, 1997). Choosing by the band is Verve's own rule.",
    checked: "2026-11-28",
  },
  /** With no fitness test on file: the range the guideline calls moderate. */
  guidelineBand: {
    lowMet: 3.0,
    highMet: 5.9,
    label: "With no fitness test on file, the band is the guideline's range for moderate effort",
    source: "Piercy KL, Troiano RP, Ballard RM, et al. The Physical Activity Guidelines for Americans. JAMA. 2018;320(19):2020-2028 (PMID 30418471; DOI 10.1001/jama.2018.14854): \"Moderate-intensity activities have a MET value of 3 to 5.9 METs\", and vigorous ones 6 or greater. Read on PubMed Central (PMC9582631) on 28 November 2026.",
    checked: "2026-11-28",
  },
  runsOrJumps: {
    label: "Left out for someone who answered \"Pain or an injury when I run or jump\": every row in which the person runs or jumps",
    source: "Verve's own rule: it follows the wording of the person's own answer. The marks on the rows are Verve's reading of each row. Beside it, and not the rule: the CDC's page \"About Physical Activity and Arthritis\" (dated 14 February 2024, read 28 November 2026) lists as joint-friendly brisk walking, cycling, light gardening, dancing, tai chi, swimming and water exercises; no row marked here is on that list.",
    checked: "2026-11-28",
  },
  /** How many names the page gives at the most. Verve's own choice: a short list, one from each family. */
  most: 4,
  rows: [
    { code: "17151", met: 2.3, compendium: "Walking, less than 2.0 mph, level, strolling, very slow", label: "A slow stroll", family: "walk", runsOrJumps: false },
    { code: "17170", met: 3.0, compendium: "Walking, 2.5 mph, firm, level surface", label: "Easy walking", family: "walk", runsOrJumps: false },
    { code: "17190", met: 3.8, compendium: "Walking, 2.8 to 3.4 mph, level, moderate pace, firm surface", label: "Walking at a moderate pace", family: "walk", runsOrJumps: false },
    { code: "17200", met: 4.8, compendium: "Walking, 3.5 to 3.9 mph, level, brisk, firm surface, walking for exercise", label: "Brisk walking", family: "walk", runsOrJumps: false },
    { code: "17082", met: 5.3, compendium: "Hiking or walking at a normal pace through fields and hillsides, no load", label: "Walking on hills", family: "walk", runsOrJumps: false },
    { code: "17220", met: 5.5, compendium: "Walking, 4.0 to 4.4 mph (6.4 to 7.1 km/h), level, firm surface, very brisk pace", label: "Very brisk walking", family: "walk", runsOrJumps: false },
    { code: "17080", met: 6.0, compendium: "Hiking, cross country (Taylor Code 040)", label: "Hiking", family: "walk", runsOrJumps: false },
    { code: "01018", met: 3.5, compendium: "Bicycling, leisure 5.5 mph", label: "Very easy cycling", family: "cycle", runsOrJumps: false },
    { code: "01010", met: 4.0, compendium: "Bicycling, <10 mph, leisure, to work or for pleasure (Taylor Code 115)", label: "Easy cycling", family: "cycle", runsOrJumps: false },
    { code: "01020", met: 6.8, compendium: "Bicycling, 10-11.9 mph, leisure, slow, light effort", label: "Steady cycling", family: "cycle", runsOrJumps: false },
    { code: "01200", met: 6.8, compendium: "Bicycling, stationary, general", label: "Exercise bike", family: "cycle", runsOrJumps: false },
    { code: "01030", met: 8.0, compendium: "Bicycling, 12-13.9 mph, leisure, moderate effort", label: "Faster cycling", family: "cycle", runsOrJumps: false },
    { code: "18368", met: 4.8, compendium: "Water walking, moderate effort, moderate pace", label: "Walking in water", family: "water", runsOrJumps: false },
    { code: "18255", met: 4.8, compendium: "Swimming, backstroke, recreational", label: "Easy backstroke", family: "water", runsOrJumps: false },
    { code: "18265", met: 5.3, compendium: "Swimming breaststroke, recreational", label: "Easy breaststroke", family: "water", runsOrJumps: false },
    { code: "18355", met: 5.5, compendium: "Water aerobics, water calisthenics, general", label: "Water aerobics", family: "water", runsOrJumps: false },
    { code: "18240", met: 5.8, compendium: "Swimming laps, freestyle, slow, recreational", label: "Easy lap swimming", family: "water", runsOrJumps: false },
    { code: "02048", met: 5.0, compendium: "Elliptical trainer, moderate effort", label: "Elliptical trainer", family: "gym", runsOrJumps: false },
    { code: "02071", met: 5.0, compendium: "Rowing, stationary ergometer, general, <100 watts, moderate effort", label: "Easy rowing machine", family: "gym", runsOrJumps: false },
    { code: "02072", met: 7.5, compendium: "Rowing, stationary, 100 to 149 watts, vigorous effort", label: "Harder rowing machine", family: "gym", runsOrJumps: false },
    { code: "12010", met: 6.0, compendium: "Jog/walk combination (jogging component of less than 10 minutes) (Taylor Code 180)", label: "Jogging with walk breaks", family: "run", runsOrJumps: true },
    { code: "12028", met: 6.5, compendium: "Running, 4 to 4.2 mph (13 min/mile)", label: "Slow jogging", family: "run", runsOrJumps: true },
    { code: "12020", met: 7.5, compendium: "Jogging, general, self-selected pace", label: "Jogging", family: "run", runsOrJumps: true },
    { code: "12030", met: 8.5, compendium: "Running, 5.0 to 5.2 mph (12 min/mile)", label: "Easy running", family: "run", runsOrJumps: true },
    { code: "12045", met: 9.0, compendium: "Running, 5.5 -5.8 mph", label: "Steady running", family: "run", runsOrJumps: true },
    { code: "03040", met: 3.0, compendium: "Ballroom, slow, examples: waltz, foxtrot, slow dancing, samba tango, rumba, 19th century dance, mambo, cha cha", label: "Slow dancing", family: "dance", runsOrJumps: false },
    { code: "03030", met: 5.5, compendium: "Ballroom dancing, fast (Taylor Code 125)", label: "Fast ballroom dancing", family: "dance", runsOrJumps: false },
  ] as WayRow[],
};
export default ZONE2_WAYS;
