/**
 * snapshot — a horizon on one page: what has been added up since it began, and how far ahead of the start that is.
 *
 * The founder, 16 December 2026: "should we lead the horizon with the snapshot page once the questionnaire, initial
 * assessment and set target are done ... snapshot becomes the default page where each user lands"; and, of the first
 * day: "on day 1 the pages would be empty - but that can be motivating to the user to begin his journey ... the user
 * begins and sees his progress showing up on the snapshot". Approved on the canvas "Verve Horizon, the Snapshot" with
 * "yes, build it, website first and then the email".
 *
 * THREE CARDS (views/Snapshot.tsx draws them, and works nothing out):
 *   ADDED UP    steps, MET-minutes, strength minutes and the three zones since the first Monday, each with what this
 *               week added. In week 1 it says what today added: "this week" would be the same figure twice.
 *   THE CLIMB   zone 2 and zone 3–5 minutes added up across the weeks, beside a dashed line: the pace of an average
 *               week before Start. The chart holds 2, 4, 8 or all of the weeks, so it is never mostly empty.
 *   AHEAD       an average finished week beside an average week from before. A row only for what moved the right way;
 *               what did not is named in one line, with no figure against it. Until a week has finished the card is
 *               "Where you begin": the average week from before, on its own.
 *
 * NOTHING IS COUNTED A NEW WAY. A week is ./weekDone.ts doneBetween, the one reader of a week on "This week", "Past
 * weeks" and in Monday's email, so the totals here are those weeks added up (tests/snapshot.test.mjs holds them equal).
 * The days of the climb are ./weekGraphs.ts weekDays.
 *
 * WHEN COUNTING BEGINS. The twelve weeks are Monday to Sunday from the first Monday, as everywhere else on the page. In
 * the days between Start and that Monday the page shows the week so far, whole ("they get to keep this week"), and says
 * when week 1 starts; those days are in neither side of any comparison here.
 *
 * "BEFORE YOU STARTED" is the four whole weeks before the week Start was pressed in, so it never changes once the
 * horizon exists. A week with fewer than four days on file is not one of them: half a week would be read as a quiet one,
 * and everything after it as progress. Where none qualifies, the person's own first week is where they begin, and the
 * weeks after it are set beside that.
 *
 * RESTING HEART RATE, HEART RATE VARIABILITY AND SLEEP are averages of the days on file (three at the least, as the
 * Vitals page asks: ../derive/heart.ts). They are read by a device at night, and two devices read one night
 * differently, so where the device that wrote the nights changed between the two stretches none of the three is
 * compared: a new watch is not progress. Longer sleep counts as ahead only from a start of under 7 hours.
 *
 * ONLY FULL DAYS ARE COMPARED (the founder, 16 December 2026; ./sentDays.ts has the rule and his words). The totals are
 * every day that arrived. The climb's difference is taken at the last full day and says so ("+52 min by Tue"), its line
 * stops at the last day the phone sent, a stretch nothing has arrived for says nothing (never "None"), and a week is one
 * of the finished weeks of "Ahead" once all of it has arrived: half a week would pull the average down.
 *
 * MONDAY'S EMAIL opens with the same three figures and the same totals (leadOf, below); the horizon function copies this
 * file (METTracker tools/sync-horizon-web.sh).
 *
 * Pure, no DOM, no fetch; tests/snapshot.test.mjs runs it under node.
 */
import { addDays, daysBetween, mondayOf } from "../derive/format.ts";
import { dayMonthLong, horizonSpans, weekdayDayMonth, type HorizonLike, type Person } from "./derive.ts";
import { arrived } from "./midweek.ts";
import { comparedDays, countedLine, countedTo } from "./sentDays.ts";
import { DONE_LABEL, besideBefore, doneBetween, stepCounts, type Done } from "./weekDone.ts";
import { DAYS_AGREE_WITHIN, gainLabel, weekDays } from "./weekGraphs.ts";

const n = (x: number) => Math.round(x).toLocaleString("en-GB");
const cap = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);
const lower = (s: string) => s.charAt(0).toLowerCase() + s.slice(1);
const plural = (k: number, one: string, many = `${one}s`) => (k === 1 ? one : many);

// ── where the horizon stands ─────────────────────────────────────────────────────────────────────────────────────

type Week = { week: number; from: string; to: string };
const numbered = (h: HorizonLike): Week[] => horizonSpans(h).filter((s) => s.week != null).map((s) => ({ week: s.week!, from: s.from, to: s.to }));

export type Place = {
  weeks: number; days: number;
  /** Today's number among the days of the numbered weeks: "Day 17 of 84". Null before the first Monday; the last day once they are over. */ day: number | null;
  /** The numbered week under way; null before the first, in a week set aside, and once they are over. */ week: number | null;
  /** How much of each numbered week has gone, 0 to 1. */ fills: number[];
  /** "Ends 21 February", or "Ended 21 February". */ ends: string;
  /** Before the first Monday: "Week 1 starts on Monday 30 November". */ begins: string | null;
  over: boolean;
};
export function placeOf(h: HorizonLike, today: string): Place {
  const ws = numbered(h), days = ws.length * 7, over = today > h.ends_on;
  const gone = ws.reduce((t, w) => t + Math.max(0, Math.min(7, daysBetween(w.from, today) + 1)), 0);
  return {
    weeks: ws.length, days, day: gone > 0 ? gone : null, week: ws.find((w) => today >= w.from && today <= w.to)?.week ?? null,
    fills: ws.map((w) => Math.max(0, Math.min(7, daysBetween(w.from, today) + 1)) / 7),
    ends: `${over ? "Ended" : "Ends"} ${dayMonthLong(h.ends_on)}`, begins: ws.length && today < ws[0].from ? `Week 1 starts on ${weekdayDayMonth(ws[0].from)}` : null, over,
  };
}

// ── added up ─────────────────────────────────────────────────────────────────────────────────────────────────────

export type SumKey = "steps" | "dose" | "strength" | "zone1" | "zone2" | "zone3";
/** The three on tinted ground, then the three zones. */
export const SUM_KEYS: SumKey[] = ["steps", "dose", "strength", "zone1", "zone2", "zone3"];
export const SUM_LABEL: Record<SumKey, string> = { steps: "Steps", dose: "MET-min", strength: "Strength", zone1: DONE_LABEL.zone1, zone2: DONE_LABEL.zone2, zone3: DONE_LABEL.zone3 };
export const SUM_UNIT: Record<SumKey, string> = { steps: "", dose: "", strength: "min", zone1: "min", zone2: "min", zone3: "min" };
const INTENSITY: Partial<Record<SumKey, string>> = { zone1: "Light", zone2: "Moderate", zone3: "Vigorous" };
const amount = (d: Done | null, k: SumKey): number => Math.round((d ? (k === "steps" ? d.stepsTotal : k === "strength" ? d.strengthMin : d[k]) : 0) ?? 0);

export type Sum = {
  key: SumKey; label: string; /** Beside the name: "5 sessions", "Light". */ sub: string;
  total: number; unit: string;
  /** Under it: "+26,370 this week", "None this week", "so far today". Null where nothing is said. */ add: string | null;
  /** The line under it names something added, so it is green; a "None" is grey. */ added: boolean;
};
const sumOf = (ds: (Done | null)[], k: SumKey) => ds.reduce((t, d) => t + amount(d, k), 0);
const sessionsOf = (ds: (Done | null)[]) => ds.reduce((t, d) => t + (d?.strength ?? 0), 0);

/** Which days "added up" holds, and so how the page speaks: the week before week 1, the first day, the rest of week 1, the weeks after it, and once they are over. */
export type Phase = "before" | "day-one" | "first-week" | "weeks" | "over";
const phaseOf = (p: Place): Phase => (p.begins ? "before" : p.over ? "over" : p.day === 1 ? "day-one" : (p.day ?? 0) <= 7 ? "first-week" : "weeks");

function sumsOf(ds: (Done | null)[], now: Done | null, when: "today" | "this week" | null, dayOne: boolean, /** The phone is no more than a day behind: only then is a nought a "None", and not a day still on its way. */ sure: boolean): Sum[] {
  const sessions = sessionsOf(ds);
  return SUM_KEYS.map((key) => {
    const total = sumOf(ds, key), more = amount(now, key);
    // on the first day the total IS what today added, so it is not said twice; and a nought then is a beginning, not a "None"
    const add = !when ? null : dayOne ? (total > 0 ? "so far today" : null) : more > 0 ? `+${n(more)} ${when}` : sure ? `None ${when}` : null;
    return { key, label: SUM_LABEL[key], sub: key === "strength" ? (sessions ? `${sessions} ${plural(sessions, "session")}` : "") : INTENSITY[key] ?? "", total, unit: SUM_UNIT[key], add, added: dayOne ? total > 0 : more > 0 };
  });
}

// ── where it began ───────────────────────────────────────────────────────────────────────────────────────────────

export const WEEKS_BEFORE = 4;
/** A week from before Start is one of the four only with this many days on file. */
export const DAYS_FOR_A_WEEK = 4;
/** What an average of nights needs, as the Vitals page's own seven-night average does (../derive/heart.ts). */
const NIGHTS = 3;
/** Under this a longer night is ahead; from it, sleep is where it should be and is not ranked. */
const SLEEP_ENOUGH_MIN = 420;

const dayOf = (r: any) => String(r?.day ?? "").slice(0, 10);
const daysOnFile = (person: Person, w: { from: string; to: string }) => new Set((person.signals ?? []).map(dayOf).filter((d) => d >= w.from && d <= w.to)).size;

type Stretch = { from: string; to: string };
/** The whole weeks before the week Start was pressed in that hold enough to be read as a week, oldest first: up to four. */
export function weeksBefore(h: HorizonLike, person: Person): Stretch[] {
  const monday = mondayOf(new Date(h.starts_on.slice(0, 10) + "T00:00:00"));
  return Array.from({ length: WEEKS_BEFORE }, (_, i) => { const from = addDays(monday, -7 * (WEEKS_BEFORE - i)); return { from, to: addDays(from, 6) }; })
    .filter((w) => daysOnFile(person, w) >= DAYS_FOR_A_WEEK);
}

export type AheadKey = "dose" | "steps" | "zone1" | "zone2" | "zone3" | "strength" | "rhr" | "hrv" | "sleep";
export const AHEAD_KEYS: AheadKey[] = ["dose", "steps", "zone1", "zone2", "zone3", "strength", "rhr", "hrv", "sleep"];
export const AHEAD_LABEL: Record<AheadKey, string> = { dose: DONE_LABEL.dose, steps: "Steps", zone1: DONE_LABEL.zone1, zone2: DONE_LABEL.zone2, zone3: DONE_LABEL.zone3, strength: "Strength", rhr: "Resting heart rate", hrv: "Heart rate variability", sleep: "Sleep" };
type Average = Record<AheadKey, number | null> & { /** The device that wrote the nights; null when none is named. */ device: string | null };

const mean = (xs: number[]): number | null => (xs.length ? xs.reduce((t, x) => t + x, 0) / xs.length : null);
/** An average week of a set of whole weeks: each figure over the weeks that hold it, the steps and the nights over their days. */
function averageOf(person: Person, weeks: Stretch[]): Average | null {
  const ds = weeks.filter((w) => arrived(person, w.from, addDays(w.to, 1))).map((w) => ({ w, d: doneBetween(person, w.from, addDays(w.to, 1), true) })).filter((x): x is { w: Stretch; d: Done } => !!x.d);
  if (!ds.length) return null;
  const over = (read: (d: Done) => number | null) => mean(ds.map((x) => read(x.d)).filter((v): v is number => v != null));
  const steps = ds.flatMap((x) => stepCounts(person.signals, x.w.from, addDays(x.w.to, 1)));
  const rows = (person.signals ?? []).filter((r) => ds.some((x) => dayOf(r) >= x.w.from && dayOf(r) <= x.w.to));
  const nights = (col: string) => { const xs = rows.map((r) => Number(r?.[col])).filter((v) => Number.isFinite(v) && v > 0); return xs.length >= NIGHTS ? mean(xs) : null; };
  // the nights' writer: the one that wrote most of the variability nights, and only its nights are averaged (one writer and one way of measuring)
  const wrote = new Map<string, number[]>();
  for (const r of rows) { const v = Number(r?.hrv_night_ms); if (!(v > 0)) continue; const k = `${r.hrv_source ?? ""}|${r.hrv_method ?? ""}`; wrote.set(k, [...(wrote.get(k) ?? []), v]); }
  const most = [...wrote.entries()].sort((a, b) => b[1].length - a[1].length)[0] ?? null;
  return {
    // a week that arrived with no session in it did none: the reader leaves its dose empty, and an average that skipped it would flatter the rest
    dose: over((d) => d.dose ?? 0), steps: mean(steps), zone1: over((d) => d.zone1 ?? (d.dose ? null : 0)), zone2: over((d) => d.zone2), zone3: over((d) => d.zone3), strength: over((d) => d.strength),
    rhr: nights("resting_hr"), hrv: most && most[1].length >= NIGHTS ? mean(most[1]) : null, sleep: nights("sleep_minutes"), device: most ? most[0] : null,
  };
}

/** A figure of the card as it is rounded to be read, and so as it is compared: a strength week to one decimal, the rest whole. */
const read1 = (k: AheadKey, v: number) => (k === "strength" ? Math.round(v * 10) / 10 : Math.round(v));
const clock = (min: number) => `${Math.floor(min / 60)} h ${String(Math.round(min) % 60).padStart(2, "0")}`;
const figureOf = (k: AheadKey, v: number) => (k === "sleep" ? clock(v) : k === "strength" ? String(v) : n(v));
const unitOf = (k: AheadKey, v: number) => ({ dose: "MET-min", steps: "a day", zone1: "min a week", zone2: "min a week", zone3: "min a week", strength: `${plural(v, "session")} a week`, rhr: "bpm", hrv: "ms", sleep: "a night" })[k];
const gapOf = (k: AheadKey, d: number) => (k === "strength" ? `${d > 0 ? "+" : "−"}${Math.round(Math.abs(d) * 10) / 10}` : gainLabel(d, k === "sleep" ? " min" : ""));

export type AheadRow = { key: AheadKey; label: string; now: number; before: number; /** "8,275" · "a day" · "+1,375" */ figure: string; unit: string; gap: string };
export type BeginRow = { key: AheadKey; label: string; figure: string; unit: string };
export type Ahead = {
  /** "begin": the start on its own. "ahead": an average finished week beside it. */ kind: "begin" | "ahead";
  title: string; /** Under the title. */ line: string;
  /** "begin" only. Sleep is not one of them: the card holds two columns of four. */ begin: BeginRow[];
  /** "ahead" only: what moved the right way. */ rows: AheadRow[];
  /** "Not ahead yet: sleep, heart rate variability." Null when everything compared is ahead. */ notYet: string | null;
};
/** Where the figures are the reader's own, "you"; on a page someone else reads, the horizon. */
const WHO = (you: boolean) => ({ started: you ? "before you started" : "before the start", began: you ? "where you began" : "the start", begin: you ? "Where you begin" : "The start", first: you ? "your first week" : "the first week", far: you ? "how far ahead you are" : "how far ahead it is" });

/** The numbered weeks that are over and have arrived whole. */
const finishedOf = (ws: Week[], person: Person, today: string): Week[] => ws.filter((w) => w.to < today && comparedDays(person, w.from, w.to).to === w.to);
function aheadOf(h: HorizonLike, person: Person, today: string, over: boolean, you: boolean): Ahead {
  const w = WHO(you), ws = numbered(h), finished = finishedOf(ws, person, today);
  const four = weeksBefore(h, person), own = four.length === 0;
  // with nothing on file from before, the first finished week is the start, and the weeks after it are what is set beside it
  const base = averageOf(person, own ? finished.slice(0, 1) : four), later = own ? finished.slice(1) : finished;
  const turns = (own ? ws[1] : ws[0])?.to ?? null;
  const from = !turns || later.length ? null : today <= turns ? `From ${weekdayDayMonth(addDays(turns, 1))} this shows ${w.far}.`
    // the week is over and the phone has not sent all of it
    : you ? `Open Verve on your phone to see ${w.far}.` : `Once the whole of week ${own ? 2 : 1} has arrived this shows ${w.far}.`;
  const now = later.length ? averageOf(person, later) : null;
  const weeksWord = four.length === 1 ? `the week ${w.started}` : `the ${four.length} weeks ${w.started}`;
  if (!base || !now) {
    const begin = base ? AHEAD_KEYS.filter((k) => k !== "sleep" && base[k] != null).map((key) => { const v = read1(key, base[key]!); return { key, label: AHEAD_LABEL[key], figure: figureOf(key, v), unit: unitOf(key, v) }; }) : [];
    const what = base ? (own ? `${cap(w.first)}.` : four.length === 1 ? `${cap(weeksWord)}.` : `An average week of the ${four.length} ${w.started}.`)
      : `Nothing from ${w.started} is on file, so ${w.first} is ${you ? "where you begin" : "the start"}.`;
    return { kind: "begin", title: w.begin, line: [what, from ?? (later.length ? "Nothing has arrived yet for the weeks since." : null)].filter(Boolean).join(" "), begin, rows: [], notYet: null };
  }
  const oneDevice = !base.device || !now.device || base.device === now.device;
  const rows: AheadRow[] = [], left: string[] = [];
  for (const key of AHEAD_KEYS) {
    if (base[key] == null || now[key] == null) continue;
    if ((key === "rhr" || key === "hrv" || key === "sleep") && !oneDevice) continue;
    const a = read1(key, now[key]!), b = read1(key, base[key]!), gap = read1(key, a - b);
    if (key === "sleep" && b >= SLEEP_ENOUGH_MIN && a >= SLEEP_ENOUGH_MIN) continue;
    const ahead = key === "rhr" ? gap < 0 : key === "sleep" ? gap > 0 && b < SLEEP_ENOUGH_MIN : gap > 0;
    if (ahead) rows.push({ key, label: AHEAD_LABEL[key], now: a, before: b, figure: figureOf(key, a), unit: unitOf(key, a), gap: gapOf(key, gap) });
    else left.push(/^Zone/.test(AHEAD_LABEL[key]) ? AHEAD_LABEL[key] : lower(AHEAD_LABEL[key]));
  }
  const avg = own ? "An average week since" : over && finished.length === ws.length ? `An average week of the ${ws.length}` : "An average week so far";
  return { kind: "ahead", title: rows.length ? `Ahead of ${w.began}` : `Beside ${w.began}`, line: `${avg}, beside ${own ? w.first : weeksWord}.`, begin: [], rows, notYet: left.length ? `Not ahead yet: ${left.join(", ")}.` : null };
}

// ── the climb ────────────────────────────────────────────────────────────────────────────────────────────────────

export type ClimbWeek = { week: number; /** Its zone 2 and zone 3–5 minutes; null for a week still to come. */ minutes: number | null; now: boolean };
export type LongClimb = {
  /** Zone 2 and zone 3–5 minutes added up at the end of each day so far, to the last that has arrived, and zone 2's share of it. */ all: number[]; zone2: number[];
  total: number;
  /** Beside the pace before, at the last full day; null with no pace to set it beside, and until a minute has been done by then. */ delta: number | null;
  /** "by Tue", after that difference; null where the line stops on the day it is taken. */ by: string | null;
  /** The weeks the chart holds. */ shown: ClimbWeek[];
  /** Minutes a day of an average week before Start: the dashed line. Null when there is none. */ pace: number | null;
  /** What the dashed line is, for the key. */ paceWord: string;
  /** The top of the axis: the climb, or the dashed line where that ends higher. */ top: number;
};
/** The chart holds two weeks at first, then four, then eight, then all of them. */
export const windowOf = (week: number, weeks: number) => Math.min(weeks, [2, 4, 8, 12].find((x) => week <= x) ?? weeks);

/** A week's days for one zone, brought to the week's own figure: the days where they add up to it, else the figure spread evenly (its days did not arrive in full, and the week must still end where its figure says). */
function daysTo(figure: number, days: number[]): number[] {
  const sum = days.reduce((t, v) => t + v, 0);
  if (sum > 0 && Math.abs(sum - figure) <= DAYS_AGREE_WITHIN) return days.map((v) => (v * figure) / sum);
  return days.map(() => figure / Math.max(1, days.length));
}
function longClimb(h: HorizonLike, person: Person, today: string, done: (Done | null)[], place: Place, you: boolean): LongClimb {
  const ws = numbered(h).filter((w) => w.from <= today), last = today < h.ends_on ? today : h.ends_on, sent = countedTo(person, last);
  const all: number[] = [], zone2: number[] = [];
  let a = 0, b = 0;
  ws.forEach((w, i) => {
    const shown = Math.max(0, Math.min(7, daysBetween(w.from, sent) + 1)), days = weekDays(person, w.from, shown).values;
    const z2 = daysTo(amount(done[i], "zone2"), days.zone2), z3 = daysTo(amount(done[i], "zone3"), days.zone3);
    z2.forEach((v, j) => { b += v; a += v + z3[j]; zone2.push(b); all.push(a); });
  });
  const four = weeksBefore(h, person), own = !four.length;
  const base = averageOf(person, own ? finishedOf(ws, person, today).slice(0, 1) : four);
  const pace = base && base.zone2 != null && base.zone3 != null ? (base.zone2 + base.zone3) / 7 : null;
  const total = sumOf(done, "zone2") + sumOf(done, "zone3"), window = windowOf(ws.length, place.weeks);
  // beside the pace at the end of the last full day: part of a day against a whole day's pace is behind by the hour it is read
  const c = ws.length ? comparedDays(person, ws[0].from, last, today) : null, k = c?.to ? Math.min(all.length, daysBetween(ws[0].from, c.to) + 1) : 0, by = k > 0 ? Math.round(all[k - 1]) : 0;
  const minutes = done.map((d) => amount(d, "zone2") + amount(d, "zone3"));
  return {
    all, zone2, total, pace, delta: pace != null && by > 0 ? by - Math.round(pace * k) : null, by: k < all.length ? c!.by : null,
    shown: Array.from({ length: window }, (_, i) => ({ week: i + 1, minutes: i < ws.length && ws[i].from <= sent ? minutes[i] : null, now: !place.over && i === ws.length - 1 })),
    paceWord: own ? (you ? "The pace of your first week" : "The pace of the first week") : you ? "Your pace before you started" : "The pace before the start",
    top: Math.max(total, (pace ?? 0) * window * 7, 1) * 1.04,
  };
}

// ── the page ─────────────────────────────────────────────────────────────────────────────────────────────────────

export type Snapshot = {
  place: Place; phase: Phase;
  /** The first card's title, and a line under it in the days before week 1. */ title: string; line: string | null;
  sums: Sum[];
  /** Null before the first Monday: the twelve weeks have not begun. */ climb: LongClimb | null;
  climbTitle: string;
  ahead: Ahead;
};
/** What "added up" says was added, and since when; nothing where no day since then has arrived yet. */
const since = <T extends string>(when: T, from: string, person: Person, today: string): T | null => (countedTo(person, today) >= from ? when : null);
/** Everything the Snapshot shows, from one person and one day. `you`: the page is read by the horizon's owner. */
export function snapshotOf(a: { horizon: HorizonLike; person: Person; today: string; you?: boolean }): Snapshot {
  const { horizon: h, person, today } = a, you = a.you !== false;
  const place = placeOf(h, today), phase = phaseOf(place);
  const ahead = aheadOf(h, person, today, place.over, you), sure = countedLine(person, today, today, you) == null;
  const whole = (from: string) => doneBetween(person, from, addDays(from, 7), true);
  if (phase === "before") {
    // the week the horizon was set in, whole from its Monday: the week "This week" shows (./weekDone.ts weekDone)
    const week = whole(mondayOf(new Date(today + "T00:00:00"))), day = doneBetween(person, today, addDays(today, 1), false);
    return { place, phase, title: "This week so far", line: `${you ? "Yours to keep. " : ""}${place.begins}, and the adding up starts with it.`, sums: sumsOf([week], day, since("today", today, person, today), false, sure), climb: null, climbTitle: "", ahead };
  }
  const done = numbered(h).filter((w) => w.from <= today).map((w) => whole(w.from));
  const first = phase === "day-one" || phase === "first-week";
  const now = first ? doneBetween(person, today, addDays(today, 1), false) : place.week != null ? done[done.length - 1] : null;
  const climb = longClimb(h, person, today, done, place, you);
  return {
    place, phase, title: phase === "day-one" ? "Counting from today" : phase === "over" ? `Added up over ${you ? "your" : "the"} ${place.weeks} weeks` : `Added up since ${you ? "you started" : "the start"}`, line: null,
    sums: sumsOf(done, now, phase === "over" || place.week == null ? null : first ? since("today", today, person, today) : since("this week", mondayOf(new Date(today + "T00:00:00")), person, today), phase === "day-one", sure),
    climb, climbTitle: climb.total > 0 ? (phase === "over" ? `${you ? "Your" : "The"} climb` : `${you ? "Your" : "The"} climb so far`) : `${you ? "Your" : "The"} climb starts here`, ahead,
  };
}

// ── how Monday's email opens ─────────────────────────────────────────────────────────────────────────────────────

export type LeadKey = "steps" | "dose" | "strength";
export const LEAD_KEYS: LeadKey[] = ["steps", "dose", "strength"];
export type LeadFigure = { key: LeadKey; label: string; /** "60,550" */ figure: string; /** "min", or nothing. */ unit: string; /** Beside the week before: "+5,250", "−40", "same". Null when that week is not on file. */ gap: string | null; more: boolean };
export type Lead = {
  /** The week that ended, in the three figures the Snapshot leads with. */ week: LeadFigure[];
  /** The days `gap` is about, where the app had not sent the week to its end in full: "Mon to Sat". Null when it is the whole week. */ days: string | null;
  /** "Counted up to Friday 11 December." when the app has not sent the days after it; null when the week is all there. */ upto: string | null;
  soFar: {
    /** Finished weeks, and how many there are. */ done: number; weeks: number;
    /** The same three, added up since the first Monday; empty until a week has finished. */ sums: { key: LeadKey; figure: string; unit: string }[];
    /** Under them: "The same three, added up since 30 November.", or that week 1 starts today. */ line: string;
  };
};
/** How Monday's email opens for a horizon: the week that began on `weekStart`, and the horizon up to its Sunday. Null when the horizon has no day in that week, or nothing arrived for it. */
export function leadOf(a: { horizon: HorizonLike; person: Person; weekStart: string }): Lead | null {
  const { horizon: h, person, weekStart } = a, next = addDays(weekStart, 7), sunday = addDays(weekStart, 6);
  if (h.starts_on.slice(0, 10) > sunday || h.ends_on < weekStart || !arrived(person, weekStart, next)) return null;
  const now = doneBetween(person, weekStart, next, true);
  if (!now) return null;
  // the days that arrived in full, beside the same days a week earlier: the whole of both weeks where all of it did
  const c = comparedDays(person, weekStart, sunday), [full, before] = besideBefore(person, weekStart, c, c.to === sunday, now);
  const ws = numbered(h), ended = ws.filter((w) => w.to <= sunday), done = ended.map((w) => doneBetween(person, w.from, addDays(w.to, 1), true));
  const last = countedTo(person, sunday);
  return {
    week: LEAD_KEYS.map((key) => {
      // a figure whose full days hold none of it is set beside nothing: what there is of it came after them
      const v = amount(now, key), part = amount(full, key), gap = before && (part > 0 || v === 0) ? part - amount(before, key) : null;
      return { key, label: SUM_LABEL[key], figure: n(v), unit: SUM_UNIT[key], gap: gap == null ? null : gainLabel(gap), more: (gap ?? 0) > 0 };
    }),
    days: before ? c.days : null,
    upto: last < sunday ? `Counted up to ${weekdayDayMonth(last)}.` : null,
    soFar: {
      done: ended.length, weeks: ws.length, sums: ended.length ? LEAD_KEYS.map((key) => ({ key, figure: n(sumOf(done, key)), unit: SUM_UNIT[key] })) : [],
      line: ended.length ? `The same three, added up since ${dayMonthLong(ws[0].from)}.` : `Week 1 starts on ${weekdayDayMonth(ws[0]?.from ?? h.starts_on)}.`,
    },
  };
}
