/**
 * The flags of a week's climb (the app's Weekly Ascent, drawn on Horizon's "This week" since 5 December 2026).
 *
 * A copy of METTracker data/met-thresholds.json#weeklyAscentFlags; change them there first. The climb is the week's
 * MEASURED zone 2 and zone 3–5 minutes added up day by day. Vigorous minutes are not counted twice, the way the
 * published targets express them, because these are minutes a device measured and not a questionnaire's answer.
 * There is no ceiling and no goal line: the axis follows the week, and a flag is planted only once the climb has
 * passed it. The figures carry no organisation's name on the chart: 150 and 300 as published are
 * moderate-EQUIVALENT doses, and naming them over measured minutes would put two units on one axis.
 *
 * "source" is where each figure comes from. "checked" is for whoever maintains this file and is not shown.
 *
 * A module so Node's test runner and the Astro build read it alike.
 */
export default {
  flags: [
    { minutes: 150, label: "150", source: "The widely published weekly minimum (WHO 2020 / AHA), expressed as moderate-equivalent minutes; planted here against measured minutes." },
    { minutes: 300, label: "300", source: "Double the minimum: the point the same guidelines call optimal." },
    {
      minutes: 610, label: "610",
      source: "Liang Z, Du S, Zhao S, et al. Joint non-linear dose–response associations of device-measured physical activity and cardiorespiratory fitness with cardiovascular disease: a cohort and Mendelian randomisation study. Br J Sports Med 2026; doi:10.1136/bjsports-2025-111351. 17,088 UK Biobank participants, accelerometer-measured, mean age 57, 96% white. 560–610 min/week of device-measured MVPA is associated with >30% lower risk of myocardial infarction, stroke, heart failure and atrial fibrillation, against 8–9% at 150 min/week. 610 is the upper bound of the published range; the dose–response plateaus around there, which is why nothing is drawn above it.",
    },
  ],
  checked: "In the app's thresholds (data/met-thresholds.json#weeklyAscentFlags), 5 December 2026.",
} as const;
