/**
 * weekGraphs — a week of the page in five steps, DRAWN (the founder, 5 December 2026):
 *
 *   "can we make the numbers more easier to grasp ... can we make it like a graph or a chart thats easy to understand
 *    at a glance, the past week can then populate this graph and show how its progressing. Could we add the MVPA
 *    ascent line on this week along with the horizontal bar for the MET-min."
 *
 *   and, of the first mock: "this week should have the ascent climb, the weekly dose - yes. For zones, strength we
 *    should have monday to sunday in the this week card. Weekly dose can be removed from below the strength line as
 *    its duplicated ... visually picking it rather than reading it". He approved the second mock with "Yes, build it".
 *
 * THIS WEEK is the week's climb (zone 2 and zone 3–5 minutes added up day by day, the week before as a dashed line)
 * and the weekly dose as one bar; under them the five figures, each drawn Monday to Sunday, with ONE bar beside the
 * same days of last week: grey up to last week's level, a coloured tip for what was added, a dashed gap for what
 * was not. PAST WEEKS is the horizon's numbered weeks as six strips, the week before week 1 as a hollow first bar;
 * one week is chosen, its figures are said beside the strips, and it opens day by day.
 *
 * NOTHING IS COUNTED A NEW WAY. Every figure and every comparison is ./weekDone.ts: its rows are the words, and
 * doneBetween is asked for the same stretches weekDone asks, so a bar and the line of words it replaced can never
 * disagree (tests/week-graphs.test.mjs holds the two equal). A finished week is said by weekEnded, the reader
 * Monday's email uses, so the page and the email say one week alike. That file is copied into the horizon function
 * for the email (METTracker tools/sync-horizon-web.sh) and is not changed here.
 *
 * MONDAY'S EMAIL DRAWS THE SAME WEEK (the founder, 7 December 2026: "Can we match what we have done to the website
 * horizon page to reflect in the newsletter as well"). endedWeekGraph is the one reading of a finished week for both:
 * the page's opened past week asks it, and the horizon function asks it for part B of the email. So this file is
 * copied into the function too, with src/data/weekly-ascent.ts; the email only draws what it answers.
 *
 * THE DAYS are the app's own days: steps and zone minutes from the day rows it sends (daily_signals), strength
 * minutes from the day's logged strength sessions. Where the app sent no zone split for a stretch, a day's zone 2 is
 * its sessions' zone 2 minutes and what its training minutes hold above them is zone 3–5: the rule ./derive.ts
 * countedFigures has for a stretch, asked a day at a time. So a week's days add up to the figure beside them.
 *
 * NOTHING IS ASKED. The climb has no goal line and no ceiling; a flag is planted only once the climb has passed it
 * (src/data/weekly-ascent.ts, the app's own figures). The dose bar carries the person's weekly goal from the app,
 * as the app's own bar does (the founder, of the dose on this page: "the weekly dose - yes"). A figure that has not
 * arrived, or is a nought in a week still running, says "Nothing yet" and is set beside nothing; a week that is over
 * says a nought, and the bar shows what the week before did.
 *
 * A DRAWING NEVER CONTRADICTS ITS FIGURE (the founder, 7 December 2026, of the page: "Yes, fix the page"). A week's
 * figure is the app's own week row where it wrote one, and its days come from the app's day rows, or from the sessions
 * where it sent no zone split. Where the two were not sent alike, a strip of those days beside that figure, or a
 * climb beside the two zone rows, would say two different things. So each reading here answers `drawn`: a strip is
 * drawn only where its days add up to its figure, the climb only where both training zones' do, the dashed line of
 * the week before only where THAT week's days add up to its own figures, and one line names what is left out.
 *
 * ONLY FULL DAYS ARE SET SIDE BY SIDE (the founder, 16 December 2026; ./sentDays.ts). The bars, the dose's difference and
 * the climb's are of the days weekDone.ts compares, and where those are fewer than the days counted the drawing names
 * them ("Last week, Mon to Tue"; "+30 by Tue"), since the figure it stands beside holds more. A day the phone has not
 * sent is drawn as a day still to come.
 *
 * Pure, no DOM, no fetch; tests/week-graphs.test.mjs runs it under node.
 */
import { addDays, daysBetween, localDay } from "../derive/format.ts";
import PLAN_RULES from "../../data/plan-rules.ts";
import ASCENT from "../../data/weekly-ascent.ts";
import { countedFigures, daysWords, dedupeSessions, horizonSpans, lastCompleteMonday, weekFigures, type HorizonLike, type Person } from "./derive.ts";
import { arrived } from "./midweek.ts";
import { countedTo } from "./sentDays.ts";
import { sessionRows, type SessionRow } from "./simple.ts";
import { DONE_KEYS, DONE_LABEL, besideBefore, doneBetween, valueOf, weekEnded, type Done, type DoneKey, type DoneRow, type DoneWeek, type EndedWeek } from "./weekDone.ts";

/** The five that are drawn day by day, in the page's order. The weekly dose is the bar above them. */
export type DayKey = "steps" | "zone1" | "zone2" | "zone3" | "strength";
export const DAY_KEYS: DayKey[] = ["steps", "zone1", "zone2", "zone3", "strength"];
/** The three whose strip and whose bar beside last week are one amount: a zone's minutes. */
const ZONE_KEYS: DayKey[] = ["zone1", "zone2", "zone3"];

const pos = (x: unknown): number => { const v = Number(x); return Number.isFinite(v) && v > 0 ? v : 0; };
const dayName = (d: string) => new Date(d + "T00:00:00").toLocaleDateString("en-GB", { weekday: "short" });

// ── the days of a week ───────────────────────────────────────────────────────────────────────────────────────────

export type WeekDays = {
  /** The seven days, the week's first day first; and each as "Mon" to "Sun". */ dates: string[]; names: string[];
  /** How many of the seven are drawn, from the first: the days so far in a week still running, all of a finished one. */ shown: number;
  /** Each of the five on each day drawn: steps, the three zones' minutes, the minutes of the day's strength sessions. A day with none is a nought. */
  values: Record<DayKey, number[]>;
};

/** The first `shown` days of the week that begins on `from`, as the app's own days and the logged sessions say them. */
export function weekDays(person: Person, from: string, shown: number): WeekDays {
  const k = Math.max(0, Math.min(7, Math.round(shown)));
  const dates = Array.from({ length: 7 }, (_, i) => addDays(from, i));
  const to = addDays(from, k);
  const rows = new Map<string, any[]>();
  for (const r of person.signals ?? []) {
    const d = String(r?.day ?? "").slice(0, 10);
    if (d >= from && d < to) rows.set(d, [...(rows.get(d) ?? []), r]);
  }
  // the app's zone split for the stretch, when any of its days carries one (countedFigures decides the same way)
  const fromApp = [...rows.values()].flat().some((r) => r?.zone2_min != null || r?.zone3_min != null);
  const strength = new Map<string, number>();
  for (const s of dedupeSessions(person.acts)) {
    const d = localDay(s.timestamp);
    if (d >= from && d < to && s.activity_type === "strength") strength.set(d, (strength.get(d) ?? 0) + Math.max(0, Math.round(Number(s.duration_minutes) || 0)));
  }
  const sum = (d: string, col: string) => (rows.get(d) ?? []).reduce((t, r) => t + pos(r?.[col]), 0);
  const values: Record<DayKey, number[]> = { steps: [], zone1: [], zone2: [], zone3: [], strength: [] };
  for (const d of dates.slice(0, k)) {
    values.steps.push(sum(d, "steps"));
    values.zone1.push(sum(d, "zone1_min"));
    if (fromApp) { values.zone2.push(sum(d, "zone2_min")); values.zone3.push(sum(d, "zone3_min")); }
    else {
      const f = countedFigures(person, d, addDays(d, 1)), z2 = pos(f.zone2);
      values.zone2.push(z2); values.zone3.push(Math.max(0, pos(f.zoned) - z2));
    }
    values.strength.push(strength.get(d) ?? 0);
  }
  return { dates, names: dates.map(dayName), shown: k, values };
}

// ── the climb ────────────────────────────────────────────────────────────────────────────────────────────────────

export type ClimbFlag = { minutes: number; label: string; /** Where the climb crossed it, in days from the week's first morning: 2.4 is two fifths of the way through its third day. */ at: number };
export type Climb = {
  /** Zone 2 and zone 3–5 minutes added up, at the end of each day drawn: the line. */ all: number[];
  /** Zone 2's share of it, added up the same way: the lower band. */ zone2: number[];
  /** Whether each day drawn added any minutes: a day that did carries a dot. */ trained: boolean[];
  /** The week before added up over its seven days, the dashed line; null when nothing arrived for it. */ before: number[] | null;
  /** Where the climb stands, in whole minutes. */ total: number;
  /** Its full days beside the same days of the week before; null when there is nothing to set it beside, and while nothing has been done. */ delta: number | null;
  /** The flags the climb has passed, lowest first. None is drawn before it is passed. */ flags: ClimbFlag[];
  /** The top of the axis: it follows the week, and the week before where that climbed higher. Never a goal. */ top: number;
};

const addedUp = (xs: number[]) => { let t = 0; return xs.map((x) => (t += x)); };

/** A week's climb from its days, with the week before as the line it is set beside. `full`: how many of its days are compared; all of them, unless told. */
export function climbOf(days: WeekDays, before: WeekDays | null, full: number = days.shown): Climb {
  const each = days.values.zone2.map((z, i) => z + days.values.zone3[i]);
  const all = addedUp(each), zone2 = addedUp(days.values.zone2);
  const was = before && before.shown === 7 ? addedUp(before.values.zone2.map((z, i) => z + before.values.zone3[i])) : null;
  const total = Math.round(all[all.length - 1] ?? 0);
  const k = Math.min(full, days.shown), done = k > 0 ? Math.round(all[k - 1]) : 0, same = was && k > 0 ? Math.round(was[k - 1]) : null;
  const flags: ClimbFlag[] = [];
  for (const f of ASCENT.flags) {
    const i = all.findIndex((q) => q >= f.minutes);
    if (i < 0) continue;
    const prev = i ? all[i - 1] : 0;
    flags.push({ minutes: f.minutes, label: f.label, at: i + (f.minutes - prev) / Math.max(1e-9, all[i] - prev) });
  }
  return { all, zone2, trained: each.map((x) => x > 0), before: was, total, delta: done > 0 && same != null ? done - same : null, flags,
    top: Math.max(60, Math.max(all[all.length - 1] ?? 0, was?.[6] ?? 0) * 1.2) };
}

// ── the days beside their figure ─────────────────────────────────────────────────────────────────────────────────

/** Seven days each rounded can differ from the week rounded once by this much, and no more. */
export const DAYS_AGREE_WITHIN = 3;
const sumOf = (xs: number[]) => xs.reduce((t, v) => t + v, 0);
/** Whether a strip of days adds up to the figure it stands beside. A figure not on file is read as none. */
const addsUp = (days: number[], figure: number | null) => Math.abs(sumOf(days) - (figure ?? 0)) <= DAYS_AGREE_WITHIN;
/** The figure each of the five strips stands beside: steps and strength minutes in total, a zone's minutes. */
const besideOf = (d: Done | null): Record<DayKey, number | null> =>
  ({ steps: d?.stepsTotal ?? null, zone1: d?.zone1 ?? null, zone2: d?.zone2 ?? null, zone3: d?.zone3 ?? null, strength: d ? d.strengthMin : null });

export type Drawn = {
  /** Whether each of the five is drawn day by day: its days add up to the figure beside it (all noughts beside no figure do). */ strips: Record<DayKey, boolean>;
  /** Whether the climb is drawn: it is the two training zones' days, so both must add up. */ climb: boolean;
  /** The ones left out, in the page's order. */ left: DayKey[];
  /** One line that names them; null when nothing is left out. */ line: string | null;
};
const listed = (xs: string[]) => (xs.length > 1 ? `${xs.slice(0, -1).join(", ")} and ${xs[xs.length - 1]}` : xs[0] ?? "");
/** "Shown as totals only: Zone 2 and Zone 3–5. Their days did not reach Verve in full." */
export const leftOutLine = (left: DayKey[]): string | null =>
  !left.length ? null
    : left.length === 1 ? `Shown as a total only: ${DONE_LABEL[left[0]]}. Its days did not reach Verve in full.`
    : `Shown as totals only: ${listed(left.map((k) => DONE_LABEL[k]))}. Their days did not reach Verve in full.`;
/** What of a week may be drawn day by day: `done` is the reading its figures are written from, `days` the days set beside them. */
export function drawnOf(days: WeekDays, done: Done | null): Drawn {
  const beside = besideOf(done), strips = {} as Record<DayKey, boolean>;
  for (const k of DAY_KEYS) strips[k] = addsUp(days.values[k], beside[k]);
  const left = DAY_KEYS.filter((k) => !strips[k]);
  return { strips, climb: strips.zone2 && strips.zone3, left, line: leftOutLine(left) };
}
/**
 * The week before, for the climb's dashed line: its seven days, and only where they add up to that week's own two
 * zone figures. Null when nothing arrived for it, and when its days and its figures were not sent alike.
 */
function daysBefore(person: Person, monday: string): WeekDays | null {
  const next = addDays(monday, 7);
  if (!arrived(person, monday, next)) return null;
  const days = weekDays(person, monday, 7), was = besideOf(doneBetween(person, monday, next, true));
  return addsUp(days.values.zone2, was.zone2) && addsUp(days.values.zone3, was.zone3) ? days : null;
}

// ── one figure beside another ────────────────────────────────────────────────────────────────────────────────────

/** A figure and the one it is set beside, in whole units, and the difference. */
export type Gain = { now: number; before: number; delta: number };
/**
 * A figure beside the same stretch a week earlier, or null where the page sets it beside nothing: either side not on
 * file; and a nought in a week still running (weekDone.ts compareWords: the row says "Nothing yet", and a "fewer"
 * under that would be a verdict). A week that is over says its nought, so there the bar shows what the week before did.
 */
export function gainOf(now: number | null, before: number | null, over: boolean): Gain | null {
  if (now == null || before == null) return null;
  const a = Math.round(now), b = Math.round(before);
  if (!(a > 0) && !(over && b > 0)) return null;
  return { now: a, before: b, delta: a - b };
}
/** The difference as the page writes it beside a bar: "+1,180", "−45", "same". */
export const gainLabel = (delta: number, unit = ""): string =>
  delta === 0 ? "same" : `${delta > 0 ? "+" : "−"}${Math.abs(Math.round(delta)).toLocaleString("en-GB")}${unit}`;

// ── the weekly dose, as one bar ──────────────────────────────────────────────────────────────────────────────────

export type DoseBar = {
  /** The week's dose in MET-minutes; null while there is none. */ done: number | null;
  /** The same stretch a week earlier, as a tick under the bar; null when there was none. */ before: number | null;
  delta: number | null;
  /** The person's weekly goal in the app, else the guideline's low figure: the bar is amber up to it and green from it. */ goal: number;
  /** The guideline's two figures (500 and 1,000 MET-minutes), each a flag once the dose has passed it. */ marks: number[];
  /** What the bar's full length stands for: the largest of the goal, the dose and the dose before. */ scale: number;
};

/** The weekly goal the app keeps for a week: that week's own row, else the last complete week's, else the guideline's low figure (guidePlan.ts aimsOf reads the same floor). */
export function goalOf(person: Person, monday: string, today: string): number {
  for (const m of [monday, lastCompleteMonday(today)]) {
    const g = weekFigures(person, m).goal;
    if (g != null && g > 0) return Math.round(g);
  }
  return PLAN_RULES.dose.lowMetMin;
}
function doseBar(done: number | null, gain: Gain | null, before: number | null, goal: number): DoseBar {
  const d = done != null && done > 0 ? Math.round(done) : null, b = before != null && before > 0 ? Math.round(before) : null;
  return { done: d, before: b, delta: gain ? gain.delta : null, goal,
    marks: [PLAN_RULES.dose.lowMetMin, PLAN_RULES.dose.highMetMin].filter((m) => d != null && d >= m), scale: Math.max(goal, d ?? 0, b ?? 0, 1) };
}

// ── this week ────────────────────────────────────────────────────────────────────────────────────────────────────

export type WeekGraph = {
  from: string; to: string;
  /** Today's place among the seven days (0 is the week's first); null when today is not one of them. */ today: number | null;
  days: WeekDays; climb: Climb; dose: DoseBar;
  /** Each of the six beside the same stretch a week earlier; null where its row carries no comparison. */ gains: Record<DoneKey, Gain | null>;
  /** What the figures are set beside, as the legend says it. */ beside: string;
  /** The same, beside the dose's tick: "last week", "last week by Tue". */ than: string;
  /** "by Tue", after a difference whose figure holds more days than it compares; null where they are the same days. */ by: string | null;
  /** Nothing is set beside last week yet, since no day of this one is full; said in the legend's place. */ waits: boolean;
  /** The dashed line of the climb, in two words. */ line: string;
  /** What of the week is drawn day by day, and the line for what is not. */ drawn: Drawn;
};

/**
 * The week today is in, drawn. `week` is weekDone's reading of it: its days, whether anything has arrived, and
 * which of its days are compared. The stretches asked of doneBetween here are the ones weekDone asks, so each bar is
 * the line of words that row carried.
 */
export function thisWeekGraph(a: { person: Person; today: string; week: DoneWeek }): WeekGraph {
  const { person, today, week } = a;
  const from = week.from, last = today > week.to ? week.to : today;
  const upto = addDays(last, 1), seven = daysBetween(from, week.to) === 6;
  const through = (d: string | null) => (d == null ? 0 : Math.max(0, Math.min(7, daysBetween(from, d) + 1)));
  const shown = through(countedTo(person, last)), c = week.compared;
  const now = week.arrived ? doneBetween(person, from, seven ? addDays(from, 7) : upto, seven) : null;
  const [stretchNow, stretchBefore] = week.arrived ? besideBefore(person, from, c, week.whole, now) : [null, null];
  const gains = {} as Record<DoneKey, Gain | null>;
  // a row with no figure carries no comparison (weekDone.ts): its bar is left out with it
  for (const k of DONE_KEYS) gains[k] = week.rows.find((r) => r.key === k)?.figure ? gainOf(valueOf(stretchNow, k), valueOf(stretchBefore, k), false) : null;
  const days = weekDays(person, from, shown);
  // `now` is the reading weekDone writes the rows' figures from
  const drawn = drawnOf(days, now);
  // Until it is complete a seven-day week's figure is the week's own reading and its bar is the same days of both
  // weeks, counted from the days. Where a zone's days do not add up to its figure, that bar is of another amount than the
  // figure it stands under ("36 min" over "+37"): it is left out with the strip.
  if (seven && !week.whole) for (const k of ZONE_KEYS) if (!drawn.strips[k]) gains[k] = null;
  return {
    from, to: week.to, today: today >= from && today <= week.to ? daysBetween(from, today) : null,
    days, climb: climbOf(days, daysBefore(person, addDays(from, -7)), through(c.to)), dose: doseBar(now?.dose ?? null, gains.dose, stretchBefore?.dose ?? null, goalOf(person, from, today)), gains,
    beside: week.whole ? "Last week" : c.days ? `Last week, ${c.days}` : "The same days last week", than: week.whole ? "last week" : c.by ? `last week ${c.by}` : "this time last week", by: c.by,
    waits: week.arrived && c.to == null, line: "last week", drawn,
  };
}

// ── past weeks ───────────────────────────────────────────────────────────────────────────────────────────────────

export type PastWeek = {
  week: number; from: string; to: string; /** "Mon 30 Nov to Sun 6 Dec" */ dates: string;
  /** The week is over. One still running, or still to come, is a place on the strip and nothing more. */ finished: boolean;
  /** What a finished week did; null for one with nothing on file, and for a week that is not over. */ done: Done | null;
};
export type PastGraph = {
  /** The whole week before week 1: the first, hollow bar of each strip. Null when nothing arrived for it. */ before: Done | null;
  /** The horizon's numbered weeks, in order. */ weeks: PastWeek[];
  /** The numbers of the finished ones, oldest first. */ finished: number[];
};

/** The horizon's numbered weeks as they stand today, and the week before the first of them. A week set aside has no number and is not one of them. */
export function pastGraph(a: { horizon: HorizonLike; person: Person; today: string }): PastGraph {
  const { horizon: h, person, today } = a;
  const weeks: PastWeek[] = [];
  for (const s of horizonSpans(h)) {
    if (!s.full || s.week == null) continue;
    const finished = s.to < today;
    weeks.push({ week: s.week, from: s.from, to: s.to, dates: daysWords(s.from, s.to), finished, done: finished ? doneBetween(person, s.from, addDays(s.to, 1), true) : null });
  }
  const first = weeks[0];
  return { before: first ? doneBetween(person, addDays(first.from, -7), first.from, true) : null, weeks, finished: weeks.filter((w) => w.finished).map((w) => w.week) };
}

export type Strip = {
  /** The week before week 1. */ before: number | null;
  /** One figure a numbered week, in order; null for a week that is not over, and for a figure not on file. */ weeks: (number | null)[];
  /** The tallest of them, never under 1: a bar's height is its share of this. */ max: number;
};
/** One of the six across the weeks: steps in total, a zone's minutes, strength sessions, the weekly dose. */
export function stripOf(g: PastGraph, key: DoneKey): Strip {
  const before = valueOf(g.before, key), weeks = g.weeks.map((w) => (w.finished ? valueOf(w.done, key) : null));
  return { before, weeks, max: Math.max(1, before ?? 0, ...weeks.map((v) => v ?? 0)) };
}

// ── a week that is over ──────────────────────────────────────────────────────────────────────────────────────────

export type EndedWeekGraph = {
  /** The week as Monday's email says it (weekDone.ts weekEnded): its six rows, a nought as "None", and its first line. */ ended: EndedWeek;
  /** Each of the six beside the same stretch a week earlier: the stretches the rows' own words are written from. */ gains: Record<DoneKey, Gain | null>;
  /** The stretch's days, from its Monday: seven of a whole week, fewer of a short last one and of one the app has not sent to its end. */ days: WeekDays;
  climb: Climb;
  /** The stretch's dose as one bar, with the weekly goal the app kept for that week. */ dose: DoseBar;
  /**
   * Whether the days drawn for each of the five add up to the figure beside them. They do when the app sent the
   * stretch day by day. Where a figure is the app's week figure and its days came another way (or did not come),
   * they can differ, and a drawing of those days beside that figure would contradict it: Monday's email draws a
   * strip only where this is true, and the climb only where it is true of both training zones.
   */
  agree: Record<DayKey, boolean>;
  /**
   * The same question as the page asks it: there a strip of noughts beside a figure that is not on file is still
   * drawn (dashes beside "None"), so `drawn` is true wherever `agree` is, and where there is no figure and no day.
   */
  drawn: Drawn;
};

/**
 * One finished week of a horizon, drawn: the week that began on `weekStart` as weekEnded reads it, each figure beside
 * the same stretch a week earlier, its days, its climb and its dose. Null when the horizon has no day in that week.
 * The page's opened past week and Monday's email both ask this, so they draw one week alike.
 */
export function endedWeekGraph(a: { horizon: HorizonLike; person: Person; weekStart: string }): EndedWeekGraph | null {
  const { horizon, person } = a;
  const ended = weekEnded({ horizon, person, weekStart: a.weekStart });
  if (!ended) return null;
  const from = ended.from, upto = addDays(ended.to, 1), earlier = addDays(from, -7);
  // the two stretches weekEnded asks, so a bar is the line of words its row carries
  const now = doneBetween(person, from, upto, ended.whole), c = ended.compared;
  const [full, before] = besideBefore(person, from, c, ended.whole && c.to === ended.to, now);
  const gains = {} as Record<DoneKey, Gain | null>;
  // a nought of the whole stretch says what the week before did; one of its full days alone is set beside nothing, since the row's own figure is more
  for (const k of DONE_KEYS) gains[k] = gainOf(valueOf(full, k), valueOf(before, k), !((valueOf(now, k) ?? 0) > 0));
  const days = weekDays(person, from, daysBetween(from, countedTo(person, ended.to)) + 1);
  const beside = besideOf(now), agree = {} as Record<DayKey, boolean>;
  for (const k of DAY_KEYS) agree[k] = beside[k] != null && addsUp(days.values[k], beside[k]);
  return { ended, gains, days, climb: climbOf(days, before ? daysBefore(person, earlier) : null, c.to == null ? 0 : daysBetween(from, c.to) + 1), dose: doseBar(now?.dose ?? null, gains.dose, before?.dose ?? null, goalOf(person, from, upto)), agree, drawn: drawnOf(days, now) };
}

export type PastWeekGraph = {
  week: PastWeek;
  /** The week's six rows as Monday's email says them (weekDone.ts weekEnded): a nought is "None". */ rows: DoneRow[];
  /** Each of the six beside the whole week before it, or the days of it that had arrived in full. */ gains: Record<DoneKey, Gain | null>;
  /** What they are set beside, as the legend says it. */ beside: string; /** "by Sat", after the climb's difference; null where every day is compared. */ by: string | null;
  days: WeekDays; climb: Climb; sessions: SessionRow[];
  /** What of the week is drawn day by day, and the line for what is not. */ drawn: Drawn;
};

/** One finished week, chosen: its figures beside the week before it, and its seven days. Null when the horizon has no such week. */
export function pastWeekGraph(a: { horizon: HorizonLike; person: Person; week: PastWeek }): PastWeekGraph | null {
  const { horizon, person, week } = a;
  const g = endedWeekGraph({ horizon, person, weekStart: week.from });
  if (!g) return null;
  const c = g.ended.compared;
  return { week, rows: g.ended.rows, gains: g.gains, beside: c.days ? `Week before, ${c.days}` : "The week before", by: c.by, days: g.days, climb: g.climb, sessions: sessionRows(person, week.from, addDays(week.to, 1)), drawn: g.drawn };
}
