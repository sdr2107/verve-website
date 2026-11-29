/**
 * weekDone — a week of the page in five steps, as WHAT WAS DONE (the founder, 28 November 2026):
 *
 *   "I want the weekly exercise minutes flexible - cant force the user to do this - they can do what they can
 *    manage ... no magic number to reach."        and, of steps and strength too: "Yes, no numbers anywhere".
 *
 * Five figures a week, always the same five in the same order: steps a day, zone 1 minutes, zone 2 minutes,
 * strength sessions with their minutes, the weekly dose. Each is what the person did, and under it one line beside
 * their OWN last week ("12 more than last week", "Same as last week"). Nothing here is asked, so nothing is "of",
 * "short" or "reached"; that reading of a week is ./simple.ts, kept and not shown (./pages.ts HORIZON_FIVE_STEPS).
 *
 * NOTHING IS COUNTED A SECOND WAY. A whole week is the plan's own reader (./guidePlan.ts doneOf, which the old page
 * and Monday's email ask), with two figures that reader does not carry taken from the same week row of the app:
 * zone 1 minutes, and the minutes of the strength sessions (strength_min, sent by the app since 28 November 2026;
 * the sessions' own minutes until a row carries it). A stretch that is not a whole week is counted from its own
 * days and sessions (./derive.ts countedFigures), the rule this site already has for one.
 *
 * LIKE FOR LIKE. A week that is still running is set beside the SAME DAYS of last week, never beside the whole of
 * it: Monday to Wednesday against Monday to Wednesday, both counted from their days. Against a whole week every
 * unfinished week would read "fewer" until Sunday. The line says so: "than this time last week".
 *
 * A figure that has not arrived is left out, never shown as a nought: the row says "Nothing yet" and carries no
 * comparison.
 *
 * THE WEEK A HORIZON IS SET IN IS SHOWN WHOLE (the founder, 29 November 2026, setting his own on a Sunday: "even if i
 * start the horizon on sunday and the week starts getting counted from monday - can you show me what i have
 * accumulated this week so far ... All sessions of this week must appear ... Then we tell them their assessment will
 * start from coming monday - they get to keep this week"). The short first week, the days from Start to Sunday, is
 * read as its whole calendar week from Monday, days before Start too, by the same whole-week reader as every other
 * week, so it is the app's own week row. It still has no number, and its line says the twelve weeks begin on the
 * Monday after. Monday's email reads it the same way (weekEnded).
 *
 * MONDAY'S EMAIL says a week of such a horizon with this file too (weekEnded, below): the horizon function copies it
 * (METTracker tools/sync-horizon-web.sh), so a week in the email is the week on the page, counted once.
 *
 * Pure, no DOM, no fetch; tests/week-done.test.mjs runs it under node.
 */
import { addDays, localDay } from "../derive/format.ts";
import { appWeekRows, countedFigures, dayMonthLong, daysWords, dedupeSessions, horizonSpans, spanOf, weekOf, weekdayDayMonth, type HorizonLike, type Person } from "./derive.ts";
import { BODY_KEYS, bodyDef, shown, type BodyKey } from "./bodyTargets.ts";
import { doneOf } from "./guidePlan.ts";
import { arrived } from "./midweek.ts";
import { sessionRows, type SessionRow } from "./simple.ts";

export type DoneKey = "steps" | "zone1" | "zone2" | "strength" | "dose";
/** The five, in the order they are always shown. */
export const DONE_KEYS: DoneKey[] = ["steps", "zone1", "zone2", "strength", "dose"];
/** The three a row of "Past weeks" shows at a phone's width; the other two are behind a press. */
export const DONE_KEYS_NARROW: DoneKey[] = ["steps", "zone2", "strength"];
export const DONE_LABEL: Record<DoneKey, string> = { steps: "Steps", zone1: "Zone 1", zone2: "Zone 2", strength: "Strength", dose: "Weekly dose" };
export const DONE_UNIT: Record<DoneKey, string> = { steps: "a day", zone1: "min", zone2: "min", strength: "sessions", dose: "MET-min" };
export const NOTHING_YET = "Nothing yet";
/** The line of the week a horizon is set in: "This week, Mon 23 to Sun 29 Nov, is yours to keep. ..." */
export const keepWeekLine = (monday: string, sunday: string, tense: "is" | "was" = "is") =>
  `This week, ${daysWords(monday, sunday)}, ${tense} yours to keep: ${tense === "is" ? "it shows" : "it showed"} all you did from Monday, before you pressed Start too. Your twelve weeks begin on ${weekdayDayMonth(addDays(sunday, 1))}.`;
export const NOTHING_ON_FILE = "Nothing on file";

const num = (x: unknown): number | null => (x != null && x !== "" && Number.isFinite(Number(x)) ? Number(x) : null);
const thousands = (n: number) => Math.round(n).toLocaleString("en-GB");
const whole = (n: number) => String(Math.round(n));
const WRITE: Record<DoneKey, (n: number) => string> = { steps: thousands, zone1: whole, zone2: whole, strength: whole, dose: thousands };

/** What a stretch of days did. A figure that never arrived is null; a strength count is always a count. */
export type Done = { steps: number | null; zone1: number | null; zone2: number | null; strength: number; strengthMin: number; dose: number | null };

const inDays = (d: string, from: string, toExclusive: string) => d >= from && d < toExclusive;
const strengthMinutes = (person: Person, from: string, toExclusive: string) =>
  dedupeSessions(person.acts).filter((s) => inDays(localDay(s.timestamp), from, toExclusive) && s.activity_type === "strength")
    .reduce((t, s) => t + Math.max(0, Math.round(Number(s.duration_minutes) || 0)), 0);
const stepsAverage = (person: Person, from: string, toExclusive: string): number | null => {
  const days = (person.signals ?? []).filter((s) => s?.steps != null && inDays(String(s?.day ?? "").slice(0, 10), from, toExclusive)).map((s) => Number(s.steps));
  return days.length ? Math.round(days.reduce((t, v) => t + v, 0) / days.length) : null;
};
/** Zone 1 minutes from the app's own days (daily_signals zone1_min, which add up to its week row); null when no day carries them. */
const zone1OfDays = (person: Person, from: string, toExclusive: string): number | null => {
  const days = (person.signals ?? []).filter((s) => s?.zone1_min != null && inDays(String(s?.day ?? "").slice(0, 10), from, toExclusive)).map((s) => Number(s.zone1_min) || 0);
  return days.length ? Math.round(days.reduce((t, v) => t + v, 0)) : null;
};

/**
 * What a stretch of days did; null when nothing at all arrived for it. `wholeWeek` is a Monday to Sunday: it is read
 * by the plan's own reader and the app's week row. Anything else is counted from its own days.
 */
export function doneBetween(person: Person, from: string, toExclusive: string, wholeWeek: boolean): Done | null {
  if (!(toExclusive > from) || !arrived(person, from, toExclusive)) return null;
  if (wholeWeek) {
    const d = doneOf(person, from), row = appWeekRows(person.doc).get(from);
    const z1 = num(row?.zone1_min), sm = num(row?.strength_min);
    return { steps: d.steps, zone1: z1 != null ? Math.round(z1) : zone1OfDays(person, from, toExclusive), zone2: d.zone2, strength: d.strength,
      strengthMin: sm != null ? Math.round(sm) : strengthMinutes(person, from, toExclusive), dose: d.dose };
  }
  const f = countedFigures(person, from, toExclusive);
  return { steps: stepsAverage(person, from, toExclusive), zone1: zone1OfDays(person, from, toExclusive), zone2: f.zone2 != null ? Math.round(f.zone2) : null,
    strength: f.strength, strengthMin: strengthMinutes(person, from, toExclusive), dose: f.dose != null ? Math.round(f.dose) : null };
}

const valueOf = (d: Done | null, key: DoneKey): number | null => (d ? (key === "strength" ? d.strength : d[key]) : null);

/**
 * One line beside last week. Null when either side has nothing to say: a figure that has not arrived, or a nought
 * this week (the row then says "Nothing yet", and a "fewer" under that would be a verdict).
 */
export function compareWords(key: DoneKey, now: number | null, before: number | null, whole: boolean, thanWhat?: string): string | null {
  if (now == null || before == null || !(now > 0)) return null;
  const than = thanWhat ?? (whole ? "last week" : "this time last week");
  const d = Math.round(now) - Math.round(before);
  if (d === 0) return `Same as ${than}`;
  return `${WRITE[key](Math.abs(d))} ${d > 0 ? "more" : "fewer"} than ${than}`;
}

export type DoneRow = {
  key: DoneKey; label: string;
  /** "6,900", "64", "2", "610"; null when the figure has not arrived or is a nought. */ figure: string | null;
  /** "a day", "min", "session" or "sessions", "MET-min". */ unit: string;
  /** Beside the figure, in the same line: the minutes of the week's strength sessions ("50 min"). */ extra: string | null;
  /** Under it: "12 more than last week". */ compare: string | null;
};
export type DoneWeek = {
  from: string; to: string;
  /** The week's number among the horizon's twelve; null in a short first week and in one set aside. */ week: number | null; weeks: number;
  /** Whether anything at all has arrived for the week. */ arrived: boolean;
  /** The week is complete, so it is set beside the whole of the week before. */ whole: boolean;
  rows: DoneRow[];
  /** One quiet line, where the week needs a word: a short first week, a week set aside, a horizon past its date. */ line: string | null;
};

function rowOf(key: DoneKey, now: Done | null, before: Done | null, whole: boolean, thanWhat?: string): DoneRow {
  const v = valueOf(now, key);
  const has = v != null && v > 0;
  const unit = key === "strength" ? (v === 1 ? "session" : "sessions") : DONE_UNIT[key];
  return { key, label: DONE_LABEL[key], figure: has ? WRITE[key](v!) : null, unit: has ? unit : "", extra: key === "strength" && has && now!.strengthMin > 0 ? `${now!.strengthMin} min` : null,
    compare: has ? compareWords(key, v, valueOf(before, key), whole, thanWhat) : null };
}

/**
 * The week today is in, as the five rows. The week's own figure is the plan's reader for the week; the line under
 * it is this week so far against the same days of last week, both counted the same way. Null only for a horizon
 * with no day in it.
 */
export function weekDone(a: { horizon: HorizonLike; person: Person; today: string }): DoneWeek | null {
  const { horizon: h, person, today } = a;
  const span = spanOf(h, today);
  if (!span) return null;
  const { weeks, short, paused } = weekOf(h, today);
  const over = today > span.to;                                   // the horizon is past its date: its last week, finished
  // the week a horizon is set in is read whole, from its Monday (see the head of this file)
  const first = short === "first" && !over;
  const from = first ? addDays(span.to, -6) : span.from;
  const days = first ? 7 : span.days;
  const last = over || today >= span.to ? span.to : today;
  const upto = addDays(last, 1);
  const whole = last === span.to && days === 7;
  const here = today >= span.from && arrived(person, from, upto);
  const now = here ? doneBetween(person, from, days === 7 ? addDays(from, 7) : upto, days === 7) : null;
  // the line under each figure: the same stretch, a week earlier, counted as this one is
  const stretchNow = here ? (whole ? now : doneBetween(person, from, upto, false)) : null;
  const stretchBefore = here ? doneBetween(person, addDays(from, -7), addDays(upto, -7), whole) : null;
  const rows = DONE_KEYS.map((key) => {
    const r = rowOf(key, now, null, whole);
    return r.figure ? { ...r, compare: compareWords(key, valueOf(stretchNow, key), valueOf(stretchBefore, key), whole) } : r;
  });
  const line = over ? `These twelve weeks ended on ${dayMonthLong(h.ends_on)}. This was the last of them.`
    : paused ? "This week is set aside."
    : first ? keepWeekLine(from, span.to)
    : short === "last" ? `The short last week, ${daysWords(span.from, span.to)}.`
    : null;
  return { from, to: span.to, week: span.week, weeks, arrived: here, whole, rows, line };
}

export type PastCell = { key: DoneKey; label: string; /** "6,900", "64", "2"; null when the figure is not on file. */ text: string | null; /** Beside it: the minutes of the week's strength sessions ("50 min"). */ extra: string | null };
export type PastDoneWeek = {
  from: string; to: string; week: number; /** "Mon 30 Nov to Sun 6 Dec" */ dates: string;
  cells: PastCell[];
  /** The week's sessions, shown when its row is opened. */ sessions: SessionRow[];
};

/** Every finished, numbered week of the horizon, newest first: the same five, as they were done. */
export function pastDone(a: { horizon: HorizonLike; person: Person; today: string }): PastDoneWeek[] {
  const { horizon: h, person, today } = a;
  const out: PastDoneWeek[] = [];
  for (const s of horizonSpans(h)) {
    if (!s.full || s.week == null || s.to >= today) continue;
    const to = addDays(s.to, 1);
    const d = doneBetween(person, s.from, to, true);
    const cells: PastCell[] = DONE_KEYS.map((key) => {
      const v = valueOf(d, key);
      return { key, label: DONE_LABEL[key], text: v == null ? null : WRITE[key](v), extra: key === "strength" && v != null && d!.strengthMin > 0 ? `${d!.strengthMin} min` : null };
    });
    out.push({ from: s.from, to: s.to, week: s.week, dates: daysWords(s.from, s.to), cells, sessions: sessionRows(person, s.from, to) });
  }
  return out.reverse();
}

// ── a week that has ended, for Monday's email ────────────────────────────────────────────────────────────────────
//
// Monday's email is about the week that ended yesterday. For a horizon set in five steps its part B is that week as
// the page showed it on Sunday: what was done, each figure beside the person's own week before (the founder, 28 and
// 29 November 2026). The function asks this file and writes nothing of its own: no figure, no sentence.

/**
 * The four rows the email's part B says, in the page's order. The weekly dose is not one of them: the email already
 * says it in part A ("do not show the weekly dose line - its covered in part A", the founder, 29 November 2026).
 */
export const DONE_KEYS_EMAIL: DoneKey[] = ["steps", "zone1", "zone2", "strength"];
/** A finished stretch shorter than a week is set beside the same days a week earlier, and says so. */
export const THAN_SAME_DAYS = "the same days the week before";
/** The email's one line about the last step of the page. */
export const FINAL_OPEN = "The Final step is open on your page.";

export type EndedWeek = DoneWeek & {
  /** "first": the week the horizon was set in, before week 1, read whole from its Monday. "last": a last week that stops before Sunday. Null for a numbered week. */ short: "first" | "last" | null;
  /** The horizon's last day is in this stretch: its weeks are over. */ last: boolean;
  /** The week that begins the day after this stretch is the horizon's last. */ lastBegins: boolean;
};

/**
 * The stretch of a horizon that lies in one calendar week (its Monday is `weekStart`), finished: the same rows the
 * page drew for it, each beside the week before. Null when the horizon has no day in that week (not yet set, or its
 * weeks already over). A whole week is read as the page reads a past week. The week a horizon was set in is read
 * whole too, from its Monday, as the page showed it (see the head of this file); a short LAST week is counted from
 * its own days and set beside the same days a week earlier.
 */
export function weekEnded(a: { horizon: HorizonLike; person: Person; weekStart: string }): EndedWeek | null {
  const { horizon: h, person, weekStart } = a;
  const weekEnd = addDays(weekStart, 6);
  const spans = horizonSpans(h);
  const i = spans.findIndex((s) => s.from >= weekStart && s.to <= weekEnd);
  if (i < 0) return null;
  const span = spans[i];
  const short = span.days === 7 ? null : i === 0 ? "first" : "last";
  // the week a horizon was set in: the whole calendar week, from its Monday
  const from = short === "first" ? weekStart : span.from;
  const whole = span.days === 7 || short === "first";
  const upto = addDays(span.to, 1);
  const now = doneBetween(person, from, upto, whole);
  const before = doneBetween(person, addDays(from, -7), addDays(upto, -7), whole);
  const rows = DONE_KEYS.map((key) => rowOf(key, now, before, whole, whole ? undefined : THAN_SAME_DAYS));
  const last = i === spans.length - 1;
  const line = short === "first" ? keepWeekLine(from, span.to, "was")
    : short === "last" ? `The short last week, ${daysWords(span.from, span.to)}.`
    : last ? `These twelve weeks ended on ${dayMonthLong(h.ends_on)}. This was the last of them.`
    : null;
  return { from, to: span.to, week: span.week, weeks: weekOf(h, span.to).weeks, arrived: now != null, whole, rows, line, short, last, lastBegins: i === spans.length - 2 };
}

type BodyTarget = { marker: string; start_value?: number | string | null; end_value?: number | string | null };
/** Every figure of the Final step is typed: the page's own rule (fiveSteps.ts endsWritten against BODY_KEYS, held equal by tests/week-done.test.mjs). */
export const finalWritten = (targets: BodyTarget[]): boolean => BODY_KEYS.every((k) => targets.some((t) => t.marker === k && num(t.end_value) != null));
/**
 * What Monday's email says of the Final step, or nothing: once when the last week has begun (the step opens with
 * it, fiveSteps.ts finalOpensOn), and once more when the weeks are over and a figure at the end is still to be typed.
 */
export function finalLine(e: Pick<EndedWeek, "last" | "lastBegins" | "weeks">, targets: BodyTarget[]): string | null {
  if (finalWritten(targets)) return null;
  if (e.lastBegins) return `Week ${e.weeks}, the last, has begun. ${FINAL_OPEN}`;
  if (e.last) return FINAL_OPEN;
  return null;
}

/** A row's figure as one phrase, for a line of text: "6,400 a day", "2 sessions · 50 min". Null where the row has no figure. */
export const figureWords = (r: DoneRow): string | null => (r.figure == null ? null : `${r.figure} ${r.unit}${r.extra ? ` · ${r.extra}` : ""}`);

/**
 * The two figures Monday's email names in a plain line each, every week: the waist and the hip as they were measured
 * at the start (the founder, 29 November 2026: "weekly emails only show what was measured in the beginning every
 * week as a visual reminder to the user"). Never a headline figure. Weight is not one of them: the week's weight
 * from the scale is already a figure of the email's part A.
 */
export const START_KEYS: BodyKey[] = ["waist", "hip"];
export type StartLine = { key: BodyKey; label: string; /** "88 cm at the start · measured again in week 12" */ words: string };
/**
 * Those lines, from a horizon's own target rows. A figure that was not measured at the start has no line. Only the
 * start is ever a figure here: the end is written and read on the page, and the line says where the second
 * measuring stands.
 */
export function startLines(targets: BodyTarget[], e: Pick<EndedWeek, "weeks" | "last" | "lastBegins">): StartLine[] {
  const out: StartLine[] = [];
  for (const key of START_KEYS) {
    const t = targets.find((x) => x.marker === key), start = num(t?.start_value);
    if (!t || start == null) continue;
    const def = bodyDef(key);
    const again = num(t.end_value) != null ? "measured again at the end" : e.last ? "not measured again yet" : e.lastBegins ? "measured again this week" : `measured again in week ${e.weeks}`;
    out.push({ key, label: def.label, words: `${shown(key, start).toFixed(def.decimals)} ${def.unit} at the start · ${again}` });
  }
  return out;
}
