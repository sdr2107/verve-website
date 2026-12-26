/**
 * Science page content — ported from METTracker's app/settings/science.tsx
 * and data/met-thresholds.json. Every citation here should match the in-app
 * Science screen (now a shortened teaser pointing here) — if one changes,
 * update both, same discipline the app itself uses for its own thresholds.
 */

export interface Citation {
  title: string;
  summary: string;
  url: string;
  color: string;
  isCommentary?: boolean;
}

export interface ScienceSection {
  /** Anchor id — the app links to /science#{slug} from specific cards. */
  slug: string;
  label: string;
  citations: Citation[];
}

export const CRF_SECTION: Citation[] = [
  {
    title: "Kodama et al, JAMA 2009",
    summary:
      "33 studies, 102,980 participants. Each 1 MET improvement in CRF capacity is associated with a 13% reduction in all-cause mortality and 15% in cardiovascular events. A maximal capacity of 7.9 METs or more carried substantially lower risk. That 7.9 is a fitness level, not a weekly volume; Verve's weekly milestones come from the WHO 2020 guidelines instead. (This card was attributed to Blair et al until September 2026; PMID 19454641 is Kodama.)",
    url: "https://pubmed.ncbi.nlm.nih.gov/19454641/",
    color: "#4338ca",
  },
  {
    title: "Mandsager et al, Cleveland Clinic 2018",
    summary:
      "122,007 patients. Being below vs above average CRF carries the same mortality risk as smoking or diabetes. Low to Elite CRF shows a 5-fold difference in all-cause mortality. Verve reads its fitness tiers from this study's table at every age, 18 and over.",
    url: "https://pubmed.ncbi.nlm.nih.gov/30646252/",
    color: "#be123c",
  },
  {
    title: "Kokkinos et al 2022",
    summary:
      "750,000 veterans, 10.2-year follow-up. Extremely fit vs lowest fitness shows a 4-fold mortality difference. No increased mortality seen at highest fitness levels.",
    url: "https://pubmed.ncbi.nlm.nih.gov/35926933/",
    color: "#15803d",
  },
  {
    title: "Kim et al, UK Biobank",
    summary:
      "70,000+ participants. CRF and muscle strength together reduces mortality more than either alone. Strength training is a co-equal recommendation alongside aerobic activity.",
    url: "https://pubmed.ncbi.nlm.nih.gov/29594847/",
    color: "#b45309",
  },
  {
    title: "AHA 2016 Scientific Statement",
    summary:
      "CRF should be regarded as a clinical vital sign, as predictive of health outcomes as blood pressure or cholesterol. Routine CRF assessment is recommended.",
    url: "https://pubmed.ncbi.nlm.nih.gov/27881567/",
    color: "#7e22ce",
  },
  {
    title: "Why not VO₂Max? (Topol commentary)",
    summary:
      "234× more participants in MET-based CRF studies than VO₂Max studies. Over 99% of outcome data is based on METs. Wearable VO₂Max should not be used as a primary health metric.",
    url: "https://erictopol.substack.com/p/the-flawed-v02-max-craze",
    color: "#c2410c",
    isCommentary: true,
  },
  {
    title: "Caballero et al 2019",
    summary:
      "Forty adults did 20 daily activities, from desk work to stairs, wearing a chest heart rate sensor while their expired gas was measured. Percent heart rate reserve predicted METs to within 17.3% per activity on average. Verve uses this model to cost movement outside logged sessions. The study tested no wrist wearable, and deciding which minutes count as movement is Verve's own rule, not the paper's.",
    url: "https://pubmed.ncbi.nlm.nih.gov/31892255/",
    color: "#5b21b6",
  },
];

export const MOVEMENT_BALANCE_SECTION: Citation[] = [
  {
    title: "Biswas et al, Annals of Internal Medicine 2015",
    summary:
      "Meta-analysis of 47 studies, 240,818 person-years. Prolonged sedentary time is independently associated with all-cause mortality, cardiovascular disease, type 2 diabetes, and cancer — regardless of moderate-to-vigorous physical activity level. Participants in the highest quartile of sedentary time (≈10.6 h/day) had significantly elevated risk. Basis of Verve's first sedentary bar threshold at 10.6 h.",
    url: "https://pubmed.ncbi.nlm.nih.gov/25599530/",
    color: "#b45309",
  },
  {
    title: "Ekelund et al, The Lancet 2016",
    summary:
      "Pooled analysis of 16 studies, 1,005,791 individuals. Sitting ≥8 h/day was associated with increased all-cause mortality unless offset by 60–75 min/day of moderate physical activity — a threshold most adults do not reach. Risk was highest above 12 h/day of total sedentary time, regardless of activity. Basis of Verve's second sedentary bar threshold at 12 h.",
    url: "https://pubmed.ncbi.nlm.nih.gov/27475271/",
    color: "#c2410c",
  },
  {
    title: "Patterson et al, BMJ 2018",
    summary:
      "Systematic review and meta-analysis of 13 prospective studies, 1,020,840 person-years. High sedentary time is associated with a 24% greater all-cause mortality risk, 14% greater CVD mortality risk, and 17% greater cancer risk, independent of physical activity. Risk increases steeply above 10 h/day.",
    url: "https://pubmed.ncbi.nlm.nih.gov/30446977/",
    color: "#92400e",
  },
  {
    title: "Diaz et al, Annals of Internal Medicine 2017",
    summary:
      "7,985 adults followed for 4 years. Total sedentary time AND uninterrupted sitting bouts both independently predict mortality. Frequent breaks from sitting are protective even for those with the same total sedentary hours — supporting the importance of how sitting is distributed, not just how much.",
    url: "https://pubmed.ncbi.nlm.nih.gov/28892811/",
    color: "#b45309",
  },
];

export const STEPS_SECTION: Citation[] = [
  {
    title: "Stens et al, JACC 2023",
    summary:
      "111,309 participants, 7.1-year follow-up. Dose-response relationship between daily step counts and all-cause mortality + cardiovascular events. Minimum effective dose: ~2,600 steps/day. CVD mortality benefit peaks around 7,200 steps/day. Basis of Verve's daily step tier thresholds.",
    url: "https://pubmed.ncbi.nlm.nih.gov/37676198/",
    color: "#0369a1",
  },
  {
    title: "Ding et al, Lancet Public Health 2025",
    summary:
      "Systematic review and dose-response meta-analysis. Optimal daily step count for all-cause mortality is approximately 8,800 steps/day. Confirms and extends the JACC 2023 findings across broader populations.",
    url: "https://pubmed.ncbi.nlm.nih.gov/40713949/",
    color: "#0e7490",
  },
  {
    title: "Del Pozo Cruz et al, JAMA Internal Medicine 2022",
    summary:
      "Prospective associations between daily step counts, cadence intensity, and cancer/cardiovascular disease incidence, CVD mortality, and all-cause mortality. Peak 30-minute cadence (steps/minute) independently predicts mortality regardless of total daily step volume.",
    url: "https://pubmed.ncbi.nlm.nih.gov/36094529/",
    color: "#047857",
  },
];

export const ZONE2_SECTION: Citation[] = [
  {
    title: "Arnett et al — ACC/AHA 2019 Primary Prevention Guideline",
    summary:
      "ACC/AHA guidelines recommend at least 150 min/week of moderate-intensity (Zone 2) or 75 min/week of vigorous-intensity aerobic activity for primary prevention of cardiovascular disease. Strong evidence basis for Verve's 150–300 min/week Zone 2 target.",
    url: "https://www.jacc.org/doi/10.1016/j.jacc.2019.03.010",
    color: "#0284c7",
  },
  {
    title: "Tucker et al — Exercise for CVD Prevention, JACC 2022",
    summary:
      "JACC Focus Seminar on exercise for primary and secondary CVD prevention. Confirms dose-response benefits of moderate-intensity exercise and supports Zone 2 as the primary training zone for cardiovascular health in the general population.",
    url: "https://pubmed.ncbi.nlm.nih.gov/36075680/",
    color: "#0369a1",
  },
  {
    title: "Piercy et al — Physical Activity Guidelines for Americans, JAMA 2018",
    summary:
      "US Department of Health and Human Services evidence review underlying the 2018 Physical Activity Guidelines. Established 150–300 min/week of moderate-intensity activity as the target range with the greatest health benefit.",
    url: "https://pubmed.ncbi.nlm.nih.gov/30418471/",
    color: "#075985",
  },
];

export const SLEEP_RHYTHM_SECTION: Citation[] = [
  {
    title: "Windred et al \u2014 Sleep regularity vs sleep duration, SLEEP 2024",
    summary:
      "60,977 UK Biobank adults wore wrist accelerometers for a week and were followed for a mean of 6.3 years, up to 7.8. The Sleep Regularity Index predicted all-cause mortality more strongly than sleep duration did: the four most regular fifths had 20 to 48 per cent lower risk than the least regular fifth. The median score was 81.0, with half the sample between 73.8 and 86.3. The least regular fifth scored below 71.6 and the most regular fifth above 87.3.",
    url: "https://doi.org/10.1093/sleep/zsad253",
    color: "#6366f1",
  },
  {
    title: "Cribb et al \u2014 Sleep regularity and mortality, eLife 2023",
    summary:
      "88,975 UK Biobank adults, scored with a different SRI calculation: median 60. Risk rose at the irregular end rather than falling steadily toward 100: a hazard ratio of 1.53 at the 5th percentile (a score of 41) against 0.90 at the 95th (75), both relative to the median.",
    url: "https://doi.org/10.7554/eLife.88359",
    color: "#4f46e5",
  },
  {
    title: "AHA 2025 \u2014 Multidimensional Sleep Health scientific statement",
    summary:
      "The American Heart Association's statement describes sleep health in seven dimensions: duration, continuity, timing, regularity, daytime functioning, architecture and the absence of sleep disorders. For regularity it lists within-person variability, such as the standard deviation of sleep timing or duration, alongside rest-activity rhythm measures and social jet lag. Its table of commonly used cut-points gives a standard deviation of 60 minutes or less, and the text notes there is no agreement on which thresholds are best. Verve's around-your-average spread is the standard deviation of the time you fall asleep, drawn against that 60-minute mark. The statement does not mention the Sleep Regularity Index.",
    url: "https://doi.org/10.1161/hcq.0000000000000139",
    color: "#4f46e5",
  },
  {
    title: "Leota et al \u2014 How many nights are needed?, SLEEP 2026",
    summary:
      "10,412 adults with a year of WHOOP data. Averages settled fast: 3 nights for the time of falling asleep, 7 for total sleep time. A reliable standard deviation took 41 to 65 nights, and estimates from 7 to 14 nights were poor. This is why Verve marks spread and the regularity index as still settling until 44 nights.",
    url: "https://doi.org/10.1093/sleep/zsag040",
    color: "#6366f1",
  },
  {
    title: "Why Verve shows a number nothing else does",
    summary:
      "SRI is a research metric. As of 2026 no FDA-cleared device and no major consumer wearable — Oura, Fitbit, Apple Watch, Whoop — reports a Sleep Regularity Index by that name; they report duration, staging, and proprietary sleep or readiness composites. Published SRI values come from academic pipelines such as GGIR and sleepreg run on raw accelerometry. Verve is ahead of the field here, and that is a reason for more disclosure rather than less: no clinical guideline recommends SRI for individual patient management, and a 2025 systematic review, while finding the evidence on mortality and cardiometabolic outcomes consistent, called for regularity to become a public-health recommendation rather than describing existing clinical use.",
    url: "https://doi.org/10.1093/sleep/zsad253",
    color: "#4338ca",
    isCommentary: true,
  },
  {
    title: "Why your score is not comparable with anyone else's",
    summary:
      "The 2026 RIRI statement applied two accepted open-source SRI calculators, sleepreg and GGIR, to the same 73,794-adult accelerometer dataset. Their scores differed enough to change how clinical outcome models read, and a 14-item reporting standard came out of it. So the SRI is a method, not a standard. Verve states its own: 1-minute epochs, sleep taken from Apple Health whichever device wrote it, naps included, everything outside a recorded sleep interval treated as awake, local clock times compared, both partial edge days of the window dropped, and a day compared only when the nights either side of it are both on record, so a night the watch spent on the charger is not scored as a night awake. Verve reads your score against your own past months, never against a friend's or a study's.",
    url: "https://doi.org/10.1093/sleep/zsaf299",
    color: "#6366f1",
    isCommentary: true,
  },
  {
    title: "Why a slow slide needs its own measure",
    summary:
      "The standard deviation measures regularity across many days; the Sleep Regularity Index compares each day only with the day before (Fischer, Klerman and Phillips, SLEEP 2021). So a bedtime that slides a few minutes later each night barely moves the index. Verve shows drift, one week's average against the next, so a slide that neither the index nor the nightly moves would flag still shows.",
    url: "https://doi.org/10.1093/sleep/zsab103",
    color: "#4338ca",
    isCommentary: true,
  },
  {
    title: "What Verve needs before it shows each measure",
    summary:
      "A bedtime average from 3 nights, and drift once there are two weeks to compare. Spread and the regularity index appear after about a week and stay marked as still settling until 44 nights. Regularity-type scores built from fewer than seven days are biased and don't compare with longer recordings (Lok, J Sleep Res 2025). Any device that writes sleep to Apple Health counts, including Oura, Whoop and Garmin; an Apple Watch is not required.",
    url: "https://doi.org/10.1111/jsr.14332",
    color: "#818cf8",
    isCommentary: true,
  },
];

export const RESTING_HR_SECTION: Citation[] = [
  {
    title: "Radin et al — Wearable data and population health, Lancet Digital Health 2020",
    summary:
      "A population-based study using resting heart rate and sleep data from Fitbit wearers across several US states. Deviation from an individual's OWN baseline — not from a population range — improved real-time state-level prediction of influenza-like illness. The principle Verve borrows is the comparison, not the diagnosis: several beats above your own normal, sustained across days, is a signal that any single reading inside 60–100 bpm can never be.",
    url: "https://doi.org/10.1016/S2589-7500(19)30222-5",
    color: "#e11d48",
  },
  {
    title: "ARIC — Heart rate change and mortality, JAMA Cardiology",
    summary:
      "The ARIC cohort showed that the DIRECTION of change matters on its own. Any increase in resting heart rate from a prior visit tracked progressively higher all-cause mortality and incident heart failure, while decreases — particularly over 12 bpm — were protective. The lowest-risk range sat at 50-60 bpm, with risk rising progressively above 60-66. This is why Verve leads with movement against your own baseline rather than a single number, and why it now also says where that number sits in absolute terms.",
    url: "https://doi.org/10.1001/jamacardio.2017.4974",
    color: "#f43f5e",
  },
  {
    title: "Why a personal baseline, and why the median",
    summary:
      "The usual healthy range spans roughly 60 to 100 bpm — wide enough that someone who normally rests at 52 can wake 11 beats up and still sit comfortably inside it. Verve compares you with the middle of your own last 30 days. It uses the median rather than the mean so that one feverish night, one late flight or one heavy evening cannot drag the very line it is being judged against, and it excludes today's reading from its own baseline, which would otherwise shrink every deviation it is meant to reveal.",
    url: "https://doi.org/10.1016/S2589-7500(19)30222-5",
    color: "#be123c",
    isCommentary: true,
  },
  {
    title: "Why the absolute number is shown as well",
    summary:
      "Deviation alone is not enough. The association between resting heart rate and all-cause mortality, cardiovascular mortality, myocardial infarction, heart failure and stroke is graded and near-linear, independent of traditional risk factors — above 75-80 bpm carries markedly higher relative risk than below 60, with the steepest gradient for sudden cardiac death. So someone steady at 82 bpm was reading 'at your normal' in green, which was true and beside the point. Verve now reports both. The bands are a reading aid for a continuous relationship: nothing changes at 75 that did not apply at 74, and no band is a diagnosis. Under 50 is left uncoloured — it is ordinary in trained endurance athletes, and flagging it would alarm the fittest readers.",
    url: "https://doi.org/10.1001/jamacardio.2017.4974",
    color: "#9f1239",
    isCommentary: true,
  },
  {
    title: "What Verve reads, and what it cannot settle",
    summary:
      "Verve uses Apple Health's own daily resting heart rate, derived from heart rate during detected stillness and weighted toward sleep and early-morning quiet — not an average of raw samples, which would fold in activity, stress and digestion and sit well above true resting physiology. Apple, Fitbit, Garmin and Whoop each window differently, so absolute values are not comparable between brands; within-device trending for one person is the reliable part. An isolated elevated reading is not diagnostic. A tachyarrhythmia question needs a 12-lead ECG or ambulatory monitoring, and a seated manual reading after 5-10 minutes of rest remains the clinical reference. An elevated trend is also often not cardiac at all — infection, dehydration, anaemia, thyroid overactivity, medication effects, anxiety, pain, POTS or pregnancy, with motion artefact and device error to exclude first.",
    url: "https://doi.org/10.1016/S2589-7500(19)30222-5",
    color: "#881337",
    isCommentary: true,
  },
];

export const SEDENTARY_EXTRA: Citation[] = [
  {
    title: "Diaz et al — Patterns of sedentary behavior and mortality, Annals of Internal Medicine 2017",
    summary:
      "7,985 adults aged 45 and over from the REGARDS cohort, wearing hip accelerometers, followed for a median of 4 years. Mortality was associated with the MEAN LENGTH of uninterrupted sedentary stretches independently of total sedentary time: people accumulating their sitting in bouts of 30 minutes or more carried the highest risk. Total volume and the pattern of accumulation are separate exposures — the same 8 hours broken every half hour is not the same 8 hours taken in blocks. 30 minutes is the mark Verve draws on the meter.",
    url: "https://doi.org/10.7326/M17-0212",
    color: "#f59e0b",
  },
  {
    title: "Dempsey et al — Interrupting prolonged sitting, Diabetes Care 2016",
    summary:
      "A randomised crossover trial in adults with type 2 diabetes. Breaking up prolonged sitting with brief, frequent activity — short bouts of light walking or simple resistance activities every 30 minutes — lowered postprandial glucose and insulin compared with sitting continuously. The consistent finding across this literature is the FREQUENCY of breaking, not the intensity of the break: a single hard session later does not substitute for standing up.",
    url: "https://doi.org/10.2337/dc15-2336",
    color: "#d97706",
  },
];

export const SLEEP_TRAINING_SECTION: Citation[] = [
  {
    title: "Hirshkowitz et al — National Sleep Foundation's sleep time duration recommendations, Sleep Health 2015",
    summary:
      "An expert panel's consensus on how much sleep is appropriate by age: 7–9 hours for adults 18–64, 7–8 for 65 and over. This is the band the Guide judges sleep against — a move toward it counts as an improvement, a move away as a slip, and a change from 8 to 9½ hours is neither a win nor a target. The AASM and Sleep Research Society's own 2015 consensus (Watson et al.) says the same thing from the other side: 7 or more hours on a regular basis for adults.",
    url: "https://doi.org/10.1016/j.sleh.2014.12.010",
    color: "#818cf8",
  },
  {
    title: "Milewski et al — Chronic lack of sleep is associated with increased sports injuries in adolescent athletes, J Pediatr Orthop 2014",
    summary:
      "112 student athletes followed for 21 months. Those who slept under 8 hours a night had about 1.7 times the odds of injury of those who slept 8 or more — a larger effect than any training variable measured. Adolescents, not adults, and an association, not a mechanism; but it is the clearest single figure on why the Guide reads sleep and training load side by side rather than training alone.",
    url: "https://doi.org/10.1097/BPO.0000000000000151",
    color: "#a5b4fc",
  },
  {
    title: "Mah et al — The effects of sleep extension on the athletic performance of collegiate basketball players, Sleep 2011",
    summary:
      "Eleven Stanford players extended their sleep toward 10 hours for 5–7 weeks. Sprint times fell, free-throw and three-point accuracy rose, and reaction time improved. Small and uncontrolled, but it is the experimental direction: performance moved when sleep moved. Verve does not prescribe 10 hours — it notes when sleep and training move together in your own record and leaves the interpretation honest.",
    url: "https://doi.org/10.5665/SLEEP.1132",
    color: "#c7d2fe",
  },
  {
    title: "Fullagar et al — Sleep and athletic performance: the effects of sleep loss on exercise performance, and physiological and cognitive responses to exercise, Sports Medicine 2015",
    summary:
      "A systematic review of sleep loss and exercise. Restricted sleep worsens time-to-exhaustion, reaction time and mood more reliably than it worsens single maximal efforts, and it raises perceived effort at a given load — which is why a poor week of sleep can show up as harder-feeling sessions before it shows up in the numbers. The review also finds the reverse: hard training can disturb sleep. Neither direction is assumed in the Guide's sentence; it reports the co-movement and stops.",
    url: "https://doi.org/10.1007/s40279-014-0260-0",
    color: "#e0e7ff",
  },
];

export const HEART_RATE_RECOVERY_SECTION: Citation[] = [
  {
    title: "Cole et al — Heart-rate recovery immediately after exercise as a predictor of mortality, NEJM 1999",
    summary:
      "2,428 adults referred for exercise testing, followed for six years. A fall of 12 beats or fewer in the first minute after stopping was associated with roughly a four-fold higher risk of death, independent of workload and of changes on the ECG. This is the origin of the single line Verve draws — and the source of the risk curve that falls steeply to about 15–20 bpm and then flattens, which is why Verve shades above the line rather than drawing a second one.",
    url: "https://www.nejm.org/doi/full/10.1056/nejm199910283411804",
    color: "#e11d48",
  },
  {
    title: "Fletcher et al — Exercise standards for testing and training, AHA Scientific Statement, Circulation 2013",
    summary:
      "The AHA statement names ≤12 bpm at one minute as the most frequently used abnormal cut-point, and spells out that the magnitude of recovery depends on the protocol: an upright active cool-down produces different values from stationary, seated or supine recovery, with higher cut-points for passive protocols. The original threshold was derived with active walking. It is the reason Verve reads your recovery against your own consistent protocol first.",
    url: "https://www.ahajournals.org/doi/10.1161/CIR.0b013e31829b5b44",
    color: "#f43f5e",
  },
  {
    title: "Costa et al — Heart rate recovery and mortality in a 72-month survival analysis, Cadernos de Saúde Pública 2025",
    summary:
      "A recent cohort confirming the cut-point a quarter-century on: abnormal one-minute recovery (≤12 bpm) was associated with a hazard ratio of 3.16 for all-cause mortality at 72 months. Two independent populations landing on the same line is what earns it a place on the card.",
    url: "https://pubmed.ncbi.nlm.nih.gov/42090691",
    color: "#be123c",
  },
  {
    title: "Vivekananthan et al — Heart rate recovery predicts mortality independent of angiographic coronary disease, JACC 2003",
    summary:
      "Recovery predicted death even after accounting for how much coronary disease was visible on angiography. The autonomic signal is its own risk factor, not a proxy for blocked arteries — which is why it belongs beside resting heart rate rather than inside a heart-disease panel.",
    url: "https://pubmed.ncbi.nlm.nih.gov/12957428",
    color: "#9f1239",
  },
  {
    title: "Petek et al — Consumer wearable technology in cardiovascular medicine, JACC State-of-the-Art Review 2023",
    summary:
      "Reviews what consumer wearables can and cannot measure. On recovery it is blunt: there are no universally accepted normative values, published cut-points span 12–30 bpm at one minute and 22–42 at two, and a fixed 'good' threshold overstates the precision the evidence supports. The recommendation Verve follows — show recovery as a trend against the person's own baseline, and say which protocol was used — comes from here.",
    url: "https://pubmed.ncbi.nlm.nih.gov/37438010",
    color: "#fb7185",
  },
  {
    title: "Goldberger et al — Autonomic nervous system dysfunction, JACC Focus Seminar 2019",
    summary:
      "The physiology behind the number: early recovery is vagal reactivation, later recovery is sympathetic withdrawal. Also the source of the Jouven finding that one-minute recovery under 25 bpm roughly doubled sudden cardiac death risk against over 40 — a different dataset with different cut-points, underscoring that 12 is protocol- and population-specific rather than universal.",
    url: "https://pubmed.ncbi.nlm.nih.gov/30871703",
    color: "#fda4af",
  },
];

export const TEST_CRF_SECTION: Citation[] = [
  {
    title: "Hickson et al — Time course of adaptive responses of aerobic power, MSSE 1981",
    summary:
      "The classic time-course study of aerobic adaptation. VO₂Max rises with a half-time of roughly 10-11 days, and a reliable, measurable change takes on the order of 21 training sessions. This is why Verve sets its retest interval at 8 weeks and says nothing useful is likely before about 4: under a month there is usually no change to find, and a test that returns your old number teaches you only that you tested too soon.",
    url: "https://doi.org/10.1249/00005768-198101000-00012",
    color: "#0ea5e9",
  },
  {
    title: "Bacon et al — VO₂Max trainability and HIIT, PLoS One 2013",
    summary:
      "Meta-analysis of VO₂Max trainability. At least 3 days per week is the standard inclusion criterion across the trials showing genuine gains, which is the figure behind Verve's regular-training check: 4 of your last 8 weeks carrying 3 or more days of 30 minutes at moderate intensity or above.",
    url: "https://doi.org/10.1371/journal.pone.0073182",
    color: "#0284c7",
  },
  {
    title: "Zheng et al — Short- and long-term detraining and VO₂Max, BioMed Research International 2022",
    summary:
      "Systematic review and meta-analysis of detraining. Roughly two hard sessions a week MAINTAINS VO₂Max; improving it requires more than that. Detraining is measurable after short-term cessation and plateaus somewhere between 30 and 90 days. Two findings, two uses: Verve asks for at least two hard sessions a week before recommending an all-out test, and drops back to the walk test after two consecutive weeks with no training — whatever your last result said.",
    url: "https://doi.org/10.1155/2022/2130993",
    color: "#0369a1",
  },
  {
    title: "Garber et al — ACSM Position Stand on quantity and quality of exercise, MSSE 2011",
    summary:
      "The ACSM position stand on prescribing exercise. Its point about improvement is relative rather than absolute: raising fitness requires volume above the individual's OWN prior maintenance level, not above a population figure. So when Verve asks whether a retest is likely to show a change, it compares your last 8 weeks against the 8 before them, and never against anyone else.",
    url: "https://doi.org/10.1249/mss.0b013e318213fefb",
    color: "#075985",
  },
  {
    title: "Zinner et al — Physiological responses to 9 weeks of incremental ramp testing, SJMSS 2023",
    summary:
      "Tracks the magnitude and time-course of physiological response across nine weeks of repeated testing — the window over which a retest can be expected to reflect something real rather than noise. Supports the 6-9 week span Verve's 8-week interval sits inside.",
    url: "https://doi.org/10.1111/sms.14347",
    color: "#1e40af",
  },
  {
    title: "How Verve decides which test to recommend",
    summary:
      "Two stages, and the order matters. STAGE 1 is a safety ceiling: three questions about medical supervision, chest pain or dizziness during everyday activity, and any cardiac event in the past six months. Any yes means seeing a doctor before an all-out effort, and no amount of training history can lift that — it is applied before anything else is considered. Five further questions about diabetes, blood pressure, cholesterol, smoking and family history do NOT block anything; combined with age and sex they decide whether a maximal effort warrants clearance first. STAGE 2 reads your recorded training, and all five checks must pass before a maximal test is recommended: trained within the window, 4 of 8 weeks carrying 3+ training days, at least 2 hard sessions a week, one hard session within the last 14 days, and fewer than 2 consecutive quiet weeks. If all five pass, Verve prefers to repeat your LAST test — comparing a 6-minute walk against a 12-minute run mixes method variance into what you would read as a change in your fitness.",
    url: "https://doi.org/10.1371/journal.pone.0073182",
    color: "#4338ca",
    isCommentary: true,
  },
  {
    title: "Why Verve uses two different windows",
    summary:
      "The app reads your training over two spans, and they answer different questions. THREE MONTHS is ACSM's definition of being habitually active — at least 30 minutes of moderate activity on 3 or more days a week — and it exists to decide whether you should see a doctor before exercising vigorously. EIGHT WEEKS is about physiology, not clearance: Hickson 1981 puts the half-time of VO\u2082Max adaptation at roughly 10-11 days with a dependable change needing on the order of 21 sessions, which places a meaningful retest at 6-9 weeks. Neither number can do the other's job. Using the 3-month figure as a retest interval would borrow a screening threshold to answer a question about how fast fitness changes, and would mean telling someone whose VO\u2082Max has measurably improved at 8 weeks to wait another month before looking. So Verve keeps both: 12 weeks for whether a clinician comes first, 8 for whether the number will have moved.",
    url: "https://doi.org/10.1249/00005768-198101000-00012",
    color: "#0891b2",
    isCommentary: true,
  },
  {
    title: "The ten methods, and what each one costs you in accuracy",
    summary:
      "CPET (★★★★★) measures VO₂Max directly by gas analysis — the only method here that is not an estimate. Treadmill/ACSM and Bruce protocol (★★★★) estimate from workload under supervision. Cooper 12-minute and 1.5-mile runs (★★★★) are maximal field tests: all-out effort, no equipment. The 6-minute walk (★★★) is submaximal and correlates around r=0.4-0.6 with true VO₂Max, so it reads low for the already fit — but it needs no heart rate, which makes it the reliable choice on beta-blockers. The Rockport 1-mile walk (★★★) is submaximal and more accurate (r≈0.88, Kline 1987) but needs a finish heart rate, so beta-blockers rule it out. HR ratio (★★★) infers from resting and peak heart rate. Wearable VO₂Max (★★) carries 7-13% error; it tends to under-read very fit people, and in at least one study it over-read unfit ones. Manual entry records a result measured elsewhere. Every one of these remains available in the app; the recommendation simply picks the one that fits your safety answers and your training.",
    url: "https://doi.org/10.1249/mss.0b013e318213fefb",
    color: "#6366f1",
    isCommentary: true,
  },
];

export const WEEKLY_VOLUME_SECTION: Citation[] = [
  {
    title: "Liang et al — BJSM 2026, device-measured activity and CVD",
    summary:
      "17,088 UK Biobank participants wearing accelerometers, mean age 57, followed for incident cardiovascular disease, with Mendelian randomisation used to test causal consistency. Meeting the familiar 150 min/week gave only an 8–9% risk reduction; reaching 560–610 min/week was associated with over 30% lower risk of myocardial infarction, stroke, heart failure and atrial fibrillation. People with lower cardiorespiratory fitness needed 30–50 min/week more than fitter people for the same benefit. Verve's third flag is planted at 610, the upper bound of that range: the dose-response curve flattens around there, which is why no flag sits above it. The climb itself has no top. Worth noting the cohort was 96% white and middle-aged, so the exact numbers may not transfer to every population.",
    url: "https://doi.org/10.1136/bjsports-2025-111351",
    color: "#0ea5e9",
  },
  {
    title: "Why Verve counts minutes as measured",
    summary:
      "Public-health targets credit vigorous activity double — 150 moderate-equivalent minutes can be reached with 75 vigorous ones. Those figures come from questionnaires. Verve counts what your device actually recorded, without doubling, which is the same way the study above measured activity. It is the more conservative reading: a vigorous week counts for less here than a guideline would allow, never more.",
    url: "https://doi.org/10.1136/bjsports-2025-111351",
    color: "#0284c7",
    isCommentary: true,
  },
  {
    title: "Piercy et al — JAMA 2018, the Physical Activity Guidelines for Americans",
    summary:
      "The second edition of the US guidelines, in the journal article form. The aerobic dose is given in one unit that lets moderate and vigorous minutes add up fairly: 500 to 1,000 MET-minutes a week, the range that 150 to 300 moderate minutes, or 75 to 150 vigorous, come to. The 2026 ACC scientific statement on prescribing exercise restates the same 500–1,000. Verve's weekly goal is set in this unit, between those two figures, and counts the sessions you log at moderate or vigorous effort toward it.",
    url: "https://pubmed.ncbi.nlm.nih.gov/30418471/",
    color: "#4338ca",
  },
  {
    title: "Myers et al — JACC 2026, the ACC scientific statement on exercise prescription",
    summary:
      "Exercise Prescriptions for Cardiovascular Health in Adults: 2026 ACC Scientific Statement, published 15 October 2026. Exercise prescribed as a foundational part of routine cardiovascular care: the largest gains when inactive people start, more benefit with more volume and intensity within clinical limits; aerobic, resistance, balance and flexibility work; cardiac rehabilitation and home-based models; coronary disease, heart failure, hypertension, obesity and older age. The weekly aerobic dose is given as 500 to 1,000 MET-minutes, the same range as the 2018 guidelines above.",
    url: "https://doi.org/10.1016/j.jacc.2026.09.008",
    color: "#0369a1",
  },
  {
    title: "The ACC statement, read — the founder's article on X",
    summary:
      "What the American College of Cardiology's 2026 statement says in plain terms: exercise prescribed as a drug, 500–1,000 MET-minutes a week as the aerobic dose, weekend-packed sessions carrying similar benefit, 7,000 steps a day as the practical mark, strength at least twice a week, and a 1 MET gain on a test as the proof that training worked.",
    url: "https://x.com/RoplekarSudeep/status/2111468943374438612",
    color: "#0ea5e9",
    isCommentary: true,
  },
];

export const ZONE2_HR_SECTION: Citation[] = [
  {
    title: "Garber et al — ACSM Position Stand 2011",
    summary:
      "American College of Sports Medicine position stand on quantity and quality of exercise. Recommends 40–60% Heart Rate Reserve (HRR, Karvonen method) as the moderate-intensity aerobic training range. Basis of Verve's Karvonen HRR zone calculation.",
    url: "https://pubmed.ncbi.nlm.nih.gov/21694556/",
    color: "#0369a1",
  },
  {
    title: "Fletcher et al — AHA Exercise Standards 2013",
    summary:
      "AHA scientific statement on exercise standards for testing and training. Endorses the Karvonen (HRR) method for prescribing moderate-intensity exercise, anchoring intensity to resting HR for greater individualisation.",
    url: "https://pubmed.ncbi.nlm.nih.gov/23877260/",
    color: "#075985",
  },
];

export const BODY_PHENOTYPING_SECTION: Citation[] = [
  {
    title: "Alberti et al. 2009 — Harmonizing the Metabolic Syndrome",
    summary:
      "Joint Scientific Statement from IDF, NHLBI, AHA, WHF, IAS, and IASO. Defines metabolic syndrome as any 3 of 5 criteria: waist circumference, fasting glucose, blood pressure, triglycerides, and HDL. Verve flags ≥1 abnormal criterion — intentionally more sensitive than the clinical ≥3 threshold — to surface early metabolic risk before full syndrome develops.",
    url: "https://pubmed.ncbi.nlm.nih.gov/19560804/",
    color: "#0891b2",
  },
  {
    title: "Wildman et al. 2008 — Metabolically Healthy Obese (NHANES)",
    summary:
      "Analysis of NHANES III data. Found that 31.7% of obese and 23.5% of overweight US adults are metabolically healthy — while 23.5% of normal-weight adults have ≥2 cardiometabolic risk abnormalities. Established that BMI alone is an unreliable proxy for metabolic health.",
    url: "https://pubmed.ncbi.nlm.nih.gov/18695077/",
    color: "#0e7490",
  },
  {
    title: "Thomas et al. 2012 — TOFI: Normal Weight, Hidden Fat (MRI/MRS)",
    summary:
      "MRI and magnetic resonance spectroscopy study. Demonstrated that individuals with normal BMI can carry substantial visceral and liver fat — the TOFI (Thin Outside, Fat Inside) phenotype. Visceral fat, not subcutaneous fat, drives the elevated metabolic risk.",
    url: "https://pubmed.ncbi.nlm.nih.gov/22226027/",
    color: "#0369a1",
  },
];

export const HEART_HEALTH_SECTION: Citation[] = [
  {
    title: "ApoB — ESC/EAS 2019 Dyslipidaemia Guidelines",
    summary:
      "Risk-stratified ApoB goals: <65 mg/dL very-high risk, <80 mg/dL high risk, <100 mg/dL moderate risk. Verve screens against the <80 / <100 boundaries. ApoB counts atherogenic particles directly — one per LDL, IDL, VLDL and Lp(a) particle — capturing risk LDL-C alone can miss.",
    url: "https://pubmed.ncbi.nlm.nih.gov/31504418/",
    color: "#be123c",
  },
  {
    title: "LDL-C — NCEP ATP III",
    summary:
      "Expert Panel on Detection, Evaluation, and Treatment of High Blood Cholesterol in Adults. Optimal <100, near-optimal 100–129, borderline-high 130–159, high 160–189, very high ≥190 mg/dL. Verve collapses the upper bands into one “elevated” tier for screening.",
    url: "https://pubmed.ncbi.nlm.nih.gov/11368702/",
    color: "#b45309",
  },
  {
    title: "Lp(a) — EAS 2022 Consensus Statement",
    summary:
      "Risk rises continuously; commonly cited bands are <75 nmol/L (~<30 mg/dL) low, 75–125 nmol/L (30–50 mg/dL) intermediate, >125 nmol/L (>50 mg/dL) high. Lp(a) is ~90% genetically determined and stable through life — a single measurement is usually sufficient.",
    url: "https://pubmed.ncbi.nlm.nih.gov/36036785/",
    color: "#7e22ce",
  },
  {
    title: "hs-CRP — AHA/CDC Scientific Statement 2003",
    summary:
      "Relative cardiovascular risk bands: <1.0 mg/L low, 1.0–3.0 mg/L average, >3.0 mg/L high. Values above 10 mg/L usually reflect acute infection or inflammation rather than chronic cardiovascular risk, so Verve does not read them as a heart marker.",
    url: "https://pubmed.ncbi.nlm.nih.gov/12551878/",
    color: "#0891b2",
  },
];

/** The two lipid ratios: computed from values already on the panel, never stored. Thresholds in data/lipid-ratios.ts (a copy of the app's). */
export const LIPID_RATIO_SECTION: Citation[] = [
  {
    title: "TG/HDL — McLaughlin et al, Ann Intern Med 2003",
    summary:
      "258 overweight, non-diabetic adults, insulin resistance measured directly by the insulin suppression test. The triglyceride to HDL-cholesterol ratio was among the three most useful simple markers; the best cut-point was 3.0 in mg/dL units (sensitivity 64%, specificity 68%). Verve reads below 3.0 as in range.",
    url: "https://pubmed.ncbi.nlm.nih.gov/14623617/",
    color: "#b45309",
  },
  {
    title: "TG/HDL ≥ 3.5 — McLaughlin et al, Am J Cardiol 2005",
    summary:
      "449 apparently healthy adults, plus LDL particle size in 1,135. A ratio of 3.5 or more best identified people who were both insulin resistant and carrying small, dense LDL, with sensitivity and specificity comparable to the metabolic-syndrome criteria. Verve's elevated band starts here; 3.0 to 3.4 is borderline.",
    url: "https://pubmed.ncbi.nlm.nih.gov/16054467/",
    color: "#be123c",
  },
  {
    title: "Where TG/HDL does not work — Sumner et al, Arch Intern Med 2005",
    summary:
      "98 African-American adults with BMI 25 or more and insulin sensitivity measured by intravenous glucose tolerance testing. Neither fasting triglyceride nor the TG/HDL ratio tracked insulin resistance (area under the curve 0.56; sensitivity 17%). For that ancestry setting Verve shows the ratio and draws no band.",
    url: "https://pubmed.ncbi.nlm.nih.gov/15983289/",
    color: "#64748b",
  },
  {
    title: "ApoB/ApoA1 — INTERHEART, McQueen et al, Lancet 2008",
    summary:
      "12,461 first heart attacks and 14,637 controls in 52 countries, non-fasting blood. The ApoB/ApoA1 ratio carried the highest population-attributable risk of any lipid measure (54%, against 37% for LDL/HDL and 32% for total cholesterol/HDL), consistent in every ethnic group including South Asia, in both sexes and at every age.",
    url: "https://pubmed.ncbi.nlm.nih.gov/18640459/",
    color: "#7e22ce",
  },
  {
    title: "ApoB/ApoA1 — AMORIS, Walldius et al, Lancet 2001",
    summary:
      "175,553 Swedish adults followed for about five and a half years. ApoB and the ApoB/ApoA1 ratio predicted fatal heart attack in men and women, and ApoB outperformed LDL-cholesterol; ApoA1 was protective. The cut-offs Verve reads against, about 0.9 for men and 0.8 for women, come from Walldius and Jungner's 2004 review of this cohort (J Intern Med 2004;255:188-205, PMID 14746556).",
    url: "https://pubmed.ncbi.nlm.nih.gov/11755609/",
    color: "#0891b2",
  },
];

/**
 * Remnant cholesterol: total minus HDL minus LDL, computed, never stored, and
 * labelled by how the lab got the LDL. Thresholds in data/lipid-ratios.ts
 * under remnantCholesterol (a copy of the app's). Every figure below was
 * read against the paper's PubMed abstract on 5 Nov 2026.
 */
export const REMNANT_SECTION: Citation[] = [
  {
    title: "Causal, not a bystander — Varbo et al, J Am Coll Cardiol 2013",
    summary:
      "Copenhagen, 73,513 adults genotyped, non-fasting remnant cholesterol. A 1 mmol/L (39 mg/dL) higher level went with 1.4 times the observed risk of ischaemic heart disease and, by genetic instruments, 2.8 times the causal risk, independent of reduced HDL cholesterol.",
    url: "https://pubmed.ncbi.nlm.nih.gov/23265341/",
    color: "#be123c",
  },
  {
    title: "Remnant, not LDL — Castañer et al, J Am Coll Cardiol 2020",
    summary:
      "PREDIMED, 6,901 overweight or obese adults at high cardiovascular risk, followed for a median of 4.8 years. Triglycerides and remnant cholesterol, but not LDL cholesterol, were associated with major cardiovascular events. Remnant cholesterol of 30 mg/dL (0.78 mmol/L) or more marked the higher-risk group whether or not LDL was on target at 100 mg/dL or below. Verve's line.",
    url: "https://pubmed.ncbi.nlm.nih.gov/33272365/",
    color: "#b45309",
  },
  {
    title: "Beyond LDL and ApoB — Quispe et al, Eur Heart J 2021",
    summary:
      "17,532 adults free of cardiovascular disease, pooled from ARIC, MESA and CARDIA; 2,143 events over a median of 18.7 years. After adjusting for LDL cholesterol and ApoB, higher remnant cholesterol still went with higher risk. People whose remnant ran high against a low LDL carried more risk than those whose two agreed (hazard ratio 1.21); low remnant against high LDL did not. The remnant here was computed from a calculated LDL.",
    url: "https://pubmed.ncbi.nlm.nih.gov/34293083/",
    color: "#7e22ce",
  },
  {
    title: "Mendelian randomisation — Navarese et al, Arterioscler Thromb Vasc Biol 2023",
    summary:
      "Genetic instruments for remnant cholesterol in a combined sample of 958,434 participants. Remnant cholesterol had a causal effect on coronary artery disease, heart attack and stroke; for coronary disease and heart attack the effect held after accounting for LDL cholesterol.",
    url: "https://pubmed.ncbi.nlm.nih.gov/37439258/",
    color: "#0891b2",
  },
  {
    title: "The calculated LDL — Friedewald, Levy and Fredrickson, Clin Chem 1972",
    summary:
      "VLDL cholesterol taken as triglycerides ÷ 5 in mg/dL, so LDL is total minus HDL minus that fifth; not used at 400 mg/dL of triglycerides and above. Subtract this LDL and the remnant is triglycerides ÷ 5 by construction, which is why Verve names the method.",
    url: "https://pubmed.ncbi.nlm.nih.gov/4337382/",
    color: "#64748b",
  },
  {
    title: "Better divisors — Martin et al, JAMA 2013 · Sampson et al, JAMA Cardiol 2020",
    summary:
      "Martin-Hopkins replaces the fixed 5 with a factor read from a 180-cell table by triglycerides and non-HDL cholesterol; the Sampson equation calculates LDL up to 800 mg/dL of triglycerides. Either changes the remnant a calculated LDL leaves behind, so Verve reads the method off the report rather than guessing the equation (Martin: PMID 24240933).",
    url: "https://pubmed.ncbi.nlm.nih.gov/32101259/",
    color: "#475569",
  },
];

export const MUSCLE_HEALTH_SECTION: Citation[] = [
  {
    title: "Leong et al — PURE Study, The Lancet 2015",
    summary:
      "142,861 adults across 17 countries, median 4-year follow-up. For every 5 kg reduction in grip strength, cardiovascular death increased 17%, all-cause mortality 16%. Grip strength was a stronger predictor of cardiovascular death than systolic blood pressure. Low grip flags who lacks the physiological reserve to survive a cardiovascular crisis.",
    url: "https://pubmed.ncbi.nlm.nih.gov/25982160/",
    color: "#0f766e",
  },
  {
    title: "Celis-Morales et al — UK Biobank, BMJ 2018",
    summary:
      "502,293 participants. Grip weakness (<26 kg men / <16 kg women) was associated with 26% higher all-cause mortality, 31% higher cardiovascular mortality — independent of physical activity, diet, and smoking. Obese individuals with high grip strength had lower mortality than non-obese individuals with low grip strength.",
    url: "https://pubmed.ncbi.nlm.nih.gov/29472272/",
    color: "#0e7490",
  },
];

/**
 * Night HRV. Four sources: the measurement standard, the plain-language
 * overview of the metrics, the athlete-monitoring paper that settled the
 * rMSSD question, and nothing on readiness because there is nothing to cite.
 */
export const NIGHT_HRV_SECTION: Citation[] = [
  {
    title: "Task Force of the ESC and NASPE — Heart rate variability: standards of measurement, physiological interpretation, and clinical use, Circulation 1996",
    summary:
      "The standard every HRV metric is defined against. It names SDNN as the standard deviation of all normal-to-normal intervals over the recording, and rMSSD as the root mean square of successive differences, and warns that SDNN depends on the length of the recording, so values from recordings of different lengths cannot be compared. That is the reason a 5-minute SDNN and a 24-hour SDNN are different numbers, and the reason Verve never puts two methods on one line.",
    url: "https://pubmed.ncbi.nlm.nih.gov/8598068/",
    color: "#4338ca",
  },
  {
    title: "Shaffer & Ginsberg — An Overview of Heart Rate Variability Metrics and Norms, Frontiers in Public Health 2017",
    summary:
      "The review that sets out what each metric indexes and what it is not. rMSSD is the primary time-domain measure of vagally mediated variation and the one with the best short-term reliability; SDNN over a short window reflects mostly the same parasympathetic, breathing-driven variation, while over 24 hours it takes in the slow rhythms as well. HRV spans a wide range between healthy people and falls with age, which is why Verve reads yours against your own nights and never against a population figure.",
    url: "https://pubmed.ncbi.nlm.nih.gov/29034226/",
    color: "#7e22ce",
  },
  {
    title: "Plews, Laursen, Stanley, Kilding & Buchheit — Training adaptation and heart rate variability in elite endurance athletes: opening the door to effective monitoring, Sports Medicine 2013",
    summary:
      "The case for rMSSD as the index to monitor training with: it can be taken over a short window, it is less sensitive to breathing rate than the frequency-domain measures, and a weekly or 7-day rolling average tracks adaptation where a single morning reading does not. The reason the research on athlete monitoring is written in rMSSD, and the reason a single night is read by Verve as a night, not a verdict.",
    url: "https://pubmed.ncbi.nlm.nih.gov/23852425/",
    color: "#15803d",
  },
  {
    title: "Plews, Laursen, Kilding & Buchheit — Heart rate variability in elite triathletes, is variation in variability the key to effective training? A case comparison, European Journal of Applied Physiology 2012",
    summary:
      "Two elite triathletes followed for 77 days, one of whom overreached and fell ill. Read on a 7-day rolling average of Ln rMSSD, the overreached athlete's HRV drifted down for weeks before the race while the other's held, and single mornings showed nothing of the kind. The study behind the rolling mean Verve draws through your nights: the smoothed line, not the night, is the reading to act on.",
    url: "https://pubmed.ncbi.nlm.nih.gov/22367011/",
    color: "#0e7490",
  },
  {
    title: "Plews, Laursen, Le Meur, Hausswirth, Kilding & Buchheit — Monitoring training with heart rate-variability: how much compliance is needed for valid assessment? International Journal of Sports Physiology and Performance 2014",
    summary:
      "How many mornings a week are enough. Averaging from 1 to 7 randomly chosen days, the agreement with the full week plateaued after 3 to 4 valid readings in trained triathletes. The reason Verve's 7-night mean appears from 3 nights of one writer and is marked settled at 7, and the reason a missed night does not blank the reading.",
    url: "https://pubmed.ncbi.nlm.nih.gov/24334285/",
    color: "#b45309",
  },
  {
    title: "Esco, Fields, Mohammadnabi & Kliszczewicz — Monitoring Training Adaptation and Recovery Status in Athletes Using Heart Rate Variability via Mobile Devices: A Narrative Review, Sensors 2025",
    summary:
      "The current review of how HRV is read for recovery: a weekly mean from a fixed week for adaptation, the week's coefficient of variation for recovery, and the two interpreted separately; a rolling 7-day mean for day-to-day reads; 1-minute rMSSD recordings in a consistent posture; a baseline of at least a week. A higher weekly scatter tends to precede a fall in the mean. The source of Verve's fixed-week scatter and the figure it is read beside.",
    url: "https://pubmed.ncbi.nlm.nih.gov/41516438/",
    color: "#7e22ce",
  },
  {
    title: "Flatt, Esco, Nakamura & Plews — Interpreting daily heart rate variability changes in collegiate female soccer players, Journal of Sports Medicine and Physical Fitness 2016",
    summary:
      "Two weeks of daily smartphone lnRMSSD in a women's team across a high and a low training load. A higher day-to-day coefficient of variation went with greater perceived fatigue and lower fitness. The evidence that a week's scatter carries information the mean does not, and the reason Verve reads it only against your own prior weeks: the athletes' scatter differed by fitness, so no single figure fits everyone.",
    url: "https://pubmed.ncbi.nlm.nih.gov/26997322/",
    color: "#be123c",
  },
];

/**
 * Effort, for the person whose heart rate cannot be trusted. Two sources: the
 * guideline that says what to do on rate-limiting medication, and the scale
 * it points to.
 */
export const EFFORT_SECTION: Citation[] = [
  {
    title: "American College of Sports Medicine — ACSM's Guidelines for Exercise Testing and Prescription, 11th edition, 2021",
    summary:
      "The exercise-prescription chapter sets out the intensity bands in several currencies at once, so that one can stand in for another: on the Borg 6–20 scale, 12–13 is moderate and 14 and above is vigorous; on the CR10 scale, 3–4 is moderate and 5 and above is vigorous. It recommends perceived exertion for prescribing and judging intensity in people on medication that limits the heart-rate response, beta-blockers chief among them, because for them a heart-rate band no longer means what it was set to mean.",
    url: "https://www.acsm.org/education-resources/books/guidelines-exercise-testing-prescription",
    color: "#b45309",
  },
  {
    title: "Borg — Psychophysical bases of perceived exertion, Medicine & Science in Sports & Exercise 1982",
    summary:
      "The paper behind both scales: the 6–20 rating, built so that the number times ten approximates the heart rate of a young adult at that effort, and the category-ratio CR10 scale with verbal anchors. Its finding is the one a watch rating depends on: how hard an effort feels tracks the physiological strain closely enough to be used as a measure of it.",
    url: "https://pubmed.ncbi.nlm.nih.gov/7154893/",
    color: "#c2410c",
  },
];
