/**
 * A copy of the app's data/step-thresholds.json (METTracker), as a module so
 * Node's test runner and the Astro build read it alike. If the app's file
 * changes, regenerate this one from it — the same discipline science.ts keeps
 * for its copies. Do not edit by hand.
 */
export default {
  "version": "1.0",
  "sources": {
    "tiers": "Paluch et al, JACC 2023 (n=111,309 participants, 7.1-year follow-up) · Banach et al, Lancet 2025 meta-analysis",
    "cvdPlateau": "Paluch et al, JACC 2023 — CVD mortality benefit plateaus around 7,200 steps/day",
    "optimalSteps": "Banach et al, Lancet 2025 meta-analysis — all-cause mortality optimal ~8,800 steps/day",
    "cadence": "Del Pozo Cruz et al, JAMA Internal Medicine 2022 (PMID 36094529) — peak 30-min cadence went with lower all-cause and CVD mortality beyond total step volume. That study's measure is the 30 fastest minutes of a day, added up; the app's is a sustained pace (lib/cadence.ts), so its figures are not compared with the app's",
    "cadenceBands": "The six bands are Tudor-Locke et al, British Journal of Sports Medicine 2018 (PMID 29858465): 40 to 59 purposeful steps, 60 to 79 slow walking, 80 to 99 medium walking, 100 to 119 brisk walking, 120 and over all faster movement; under 40 joins the paper's incidental (1 to 19) and sporadic (20 to 39) movement. 100 steps a minute is about 3 METs, moderate intensity, for most adults (the same paper). About 130 is 6 METs, vigorous, at ages 21 to 60 (Tudor-Locke et al, IJBNPA 2019 and 2020, PMID 30654810 and 33168018); at 61 to 85 few people reach it (2021, PMID 34556146). Set by the founder on 23 December 2026, from his research brief for the course lesson on steps; until then the app had four bands (under 80, 80 to 99, 100 to 129, 130 and over), of which 80 was the app's own"
  },
  "tiers": [
    {
      "key": "sedentary",
      "label": "Sedentary",
      "sublabel": "Below minimum effective dose",
      "min": 0,
      "max": 2599,
      "color": "#ef4444",
      "bg": "#fee2e2",
      "description": "Below the minimum step count associated with any mortality benefit vs a completely sedentary lifestyle."
    },
    {
      "key": "light",
      "label": "Active",
      "sublabel": "Minimum effective dose",
      "min": 2600,
      "max": 6999,
      "color": "#f97316",
      "bg": "#ffedd5",
      "description": "Meets the minimum threshold for step-related mortality benefit. Each additional 1,000 steps reduces all-cause mortality risk."
    },
    {
      "key": "moderate",
      "label": "Cardiovascular",
      "sublabel": "CVD benefit peak",
      "min": 7000,
      "max": 8799,
      "color": "#22c55e",
      "bg": "#dcfce7",
      "description": "In the range where cardiovascular disease mortality benefit peaks (~7,200 steps/day). All-cause mortality continues to improve beyond this level."
    },
    {
      "key": "optimal",
      "label": "Optimal",
      "sublabel": "Mortality-optimal zone",
      "min": 8800,
      "max": 999999,
      "color": "#10b981",
      "bg": "#d1fae5",
      "description": "The mortality-optimal step range identified by meta-analysis. No additional mortality benefit has been seen beyond ~12,000 steps/day."
    }
  ],
  "cadenceTiers": [
    {
      "key": "incidental",
      "label": "Incidental",
      "sublabel": "Moving about the house or office",
      "min": 0,
      "max": 39,
      "color": "#94a3b8"
    },
    {
      "key": "purposeful",
      "label": "Purposeful",
      "sublabel": "Purposeful steps, not yet a walk",
      "min": 40,
      "max": 59,
      "color": "#b0a08a"
    },
    {
      "key": "slow",
      "label": "Slow walking",
      "sublabel": "Light intensity",
      "min": 60,
      "max": 79,
      "color": "#d6a445"
    },
    {
      "key": "medium",
      "label": "Medium walking",
      "sublabel": "Light intensity, close to moderate",
      "min": 80,
      "max": 99,
      "color": "#f59e0b"
    },
    {
      "key": "brisk",
      "label": "Brisk",
      "sublabel": "Moderate intensity for most adults",
      "min": 100,
      "max": 119,
      "color": "#3b82f6"
    },
    {
      "key": "fast",
      "label": "Fast",
      "sublabel": "From about 130, vigorous for most adults",
      "min": 120,
      "max": 9999,
      "color": "#8b5cf6"
    }
  ],
  "doseResponse": [
    {
      "steps": 2000,
      "allCausePct": 0,
      "cvdPct": 0
    },
    {
      "steps": 2600,
      "allCausePct": 8,
      "cvdPct": 5
    },
    {
      "steps": 4000,
      "allCausePct": 23,
      "cvdPct": 15
    },
    {
      "steps": 6000,
      "allCausePct": 44,
      "cvdPct": 40
    },
    {
      "steps": 7000,
      "allCausePct": 52,
      "cvdPct": 50
    },
    {
      "steps": 7200,
      "allCausePct": 54,
      "cvdPct": 55
    },
    {
      "steps": 8000,
      "allCausePct": 58,
      "cvdPct": 55
    },
    {
      "steps": 8800,
      "allCausePct": 63,
      "cvdPct": 55
    },
    {
      "steps": 10000,
      "allCausePct": 67,
      "cvdPct": 55
    },
    {
      "steps": 12000,
      "allCausePct": 70,
      "cvdPct": 55
    }
  ],
  "referenceLines": {
    "minimumDose": 2600,
    "cvdPeak": 7000,
    "mortalityOptimal": 8800,
    "chartCeiling": 12000
  }
} as const;
