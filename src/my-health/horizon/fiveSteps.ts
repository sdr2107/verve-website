/**
 * fiveSteps — the Horizon page as five steps in one row (the founder, 28 November 2026):
 *
 *   Questionnaire · Initial assessment · Target · Weeks 1 to 12 · Final assessment
 *
 * "will the horizon dashboard cards be horizontal and on click open in the page with the completed cards getting
 * highlighted as green with a tick". A finished step is green with a tick, the one in play is marked, one not
 * reached is a plain circle, and the pressed one opens below. At a phone's width the row is the same five as a
 * tick or a circle over one word (Questions · Start · Target · Weeks · Final): he said "Yes, use it".
 *
 * What is here, and nothing a week is judged by:
 *
 *   THE STEPS      their names, and where each stands for a set-up, a started horizon and a horizon set before
 *                  this page (its first two steps and its last were never asked of it);
 *   THE SET-UP     what a person has typed so far, what is still needed before Start, and the horizon Start asks
 *                  the function for: twelve whole weeks, the three body targets, no weekly plan and no check-in
 *                  of the Guide's;
 *   THE HEALTH QUESTIONS   the three questions and their rule are the plan's own, unchanged (./guidePlan.ts
 *                  screenOutcome). With no weekly amounts on this page, what each outcome means here is below
 *                  (effortLines): it decides only whether an activity is named, and what is said about effort;
 *   THE END        when the Final step opens, and what it shows for each figure.
 *
 * WHAT IS REQUIRED BEFORE START (missingOf says it in plain words, one line each):
 *   - an answer to the first two questions, at least one obstacle, and the fourth question;
 *   - the three health questions;
 *   - a weight, a waist and a hip to start from (Verve's own figure when it has one, else typed);
 *   - an aim, and a target for each figure the aim leaves to the person. A lower weight is held to the two lines
 *     of ./bodyTargets.ts, so it needs the height from the app's profile.
 * Age, gender, height and the fitness test are shown when Verve has them and are not typed here: the website has
 * nowhere of its own to keep them, and the app does. Only the height can hold Start back, and only for a lower weight.
 *
 * Pure, no DOM, no fetch; tests/five-steps.test.mjs runs it under node. The order Start writes in is WIRING.md's.
 */
import { addDays } from "../derive/format.ts";
import RULES from "../../data/plan-rules.ts";
import { MARKER_BY_KEY, dayMonthLong, numberWord, weekdayDayMonth } from "./derive.ts";
import { AIMS, BODY_KEYS, askOf, bodyDef, checkTarget, endRead, heldTarget, shown, weeksOf, weightRefusal, type Aim, type BodyKey, type EndWord } from "./bodyTargets.ts";
import { screenOutcome, type ScreenAnswers, type ScreenOutcome } from "./guidePlan.ts";
import { OBSTACLES, cleanAnswers, limitEffect, type Answers, type Limit } from "./questionnaire.ts";
import type { StartPayload, StartTarget } from "./api.ts";

// ── the steps ──

export type StepKey = "questions" | "start" | "target" | "weeks" | "final";
/** How many whole weeks a horizon set on this page holds. */
export const WEEKS = 12;
export const STEPS: { key: StepKey; /** Its full name, over the open step. */ title: string; /** One word, under its mark at a phone's width. */ short: string }[] = [
  { key: "questions", title: "Questionnaire", short: "Questions" },
  { key: "start", title: "Initial assessment", short: "Start" },
  // "Set target" since 29 November 2026, the founder's word; a phone keeps one word under the mark, as the others do,
  // because that row truncates (FiveSteps.tsx StepsRow) and "Set target" would be cut at 375 points
  { key: "target", title: "Set target", short: "Target" },
  { key: "weeks", title: `Weeks 1 to ${WEEKS}`, short: "Weeks" },
  { key: "final", title: "Final assessment", short: "Final" },
];
export const stepOf = (key: StepKey) => STEPS.find((s) => s.key === key)!;
/** done: green with a tick. current: marked. ahead: a plain circle. not-asked: a horizon set before this page was never asked it. */
export type StepState = "done" | "current" | "ahead" | "not-asked";
export const STATE_WORDS: Record<StepState, string> = { done: "done", current: "now", ahead: "not reached", "not-asked": "not asked" };
export const NOT_ASKED = "This horizon was set before this step was part of Horizon.";

type HorizonDays = { starts_on: string; ends_on: string; aim?: unknown; closed_at?: string | null };

/** The first day the Final step may be written on: the Monday of a horizon's last seven days. The database allows one day more (its guard's grace). */
export const finalOpensOn = (h: { ends_on: string }) => addDays(h.ends_on, -6);
export const finalOpen = (h: { ends_on: string }, today: string) => today >= finalOpensOn(h);

/**
 * Where each step stands. `setup` is what the set-up's three steps hold so far (no horizon yet). For a horizon:
 * `aim` says whether it was set on this page, and `ends` how many of its three end figures are written.
 */
export function stepStates(a: {
  horizon: HorizonDays | null; aim?: Aim | null; today: string; setup?: { questions: boolean; start: boolean; target: boolean };
  /**
   * The set-up steps whose Next the person has pressed (the founder, 29 November 2026, after his first Start: "When i
   * finish questions page the initial assessment is already green ticked"). A step is ticked only once it is complete
   * AND its Next has been pressed: Verve may hold every figure of the assessment already, and it is still not done until
   * the person has opened it and gone on. Absent: read as pressed, as the page was before (the tests of that page).
   */
  passed?: { questions: boolean; start: boolean }; ends?: number;
}): Record<StepKey, StepState> {
  const h = a.horizon;
  if (!h) {
    const full = a.setup ?? { questions: false, start: false, target: false };
    const p = a.passed ?? { questions: true, start: true };
    const s = { questions: full.questions && p.questions, start: full.start && p.start, target: full.target };
    const order: ("questions" | "start" | "target")[] = ["questions", "start", "target"];
    // In order (the founder, 29 November 2026: "it has to be completed in order"): a step is done only when every
    // step before it is done too. A step whose fields happen to be full already (Verve has the person's figures, so
    // the assessment is complete from the start) waits behind an unfinished one, and reads "not reached".
    const firstAt = order.findIndex((k) => !s[k]);
    const first = firstAt < 0 ? "target" : order[firstAt];          // all three ready: Start is pressed on Target
    const of = (k: "questions" | "start" | "target"): StepState => {
      const i = order.indexOf(k);
      return k === first ? "current" : firstAt < 0 || i < firstAt ? "done" : "ahead";
    };
    return { questions: of("questions"), start: of("start"), target: of("target"), weeks: "ahead", final: "ahead" };
  }
  const over = a.today > h.ends_on || !!h.closed_at;
  const weeks: StepState = over ? "done" : "current";
  if (!a.aim) return { questions: "not-asked", start: "not-asked", target: "done", weeks, final: "not-asked" };
  const final: StepState = (a.ends ?? 0) >= BODY_KEYS.length ? "done" : finalOpen(h, a.today) ? "current" : "ahead";
  return { questions: "done", start: "done", target: "done", weeks, final };
}
/** The step a page opens on: the Final step while it waits to be written, else the weeks; in a set-up, the first step still to do. */
/**
 * Whether a step may be opened (the founder, 29 November 2026: "user cannot skip the questioanrire and go directly to
 * initial assessment - it has to be completed in order"). While a horizon is being set up, a step opens only once every
 * step before it is complete: the step being worked on and the ones behind it. Going back to correct one stays open
 * until Start. Once a horizon exists every step can be opened to read; Final says when it opens.
 */
export function mayOpen(states: Record<StepKey, StepState>, key: StepKey, settingUp: boolean): boolean {
  if (!settingUp) return true;
  return states[key] === "done" || states[key] === "current";
}
/** The step shown: the one asked for, or, where that may not be opened yet, the step being worked on. */
export function shownStep(states: Record<StepKey, StepState>, asked: StepKey, settingUp: boolean): StepKey {
  if (mayOpen(states, asked, settingUp)) return asked;
  return STEPS.find((s) => states[s.key] === "current")?.key ?? "questions";
}
/** Whether a set-up step is complete, so its Next (or, on Target, Start) is the main button. */
export const stepComplete = (missing: Missing[], step: "questions" | "start" | "target"): boolean =>
  step === "target" ? !missing.length : !missing.some((m) => m.step === step);

/**
 * The one line over "This week" on the page (the founder, 29 November 2026: "Do we need this or we can remove it? 'A short
 * first week, Sun 29 Nov. Week 1 begins on Monday 30 November. What you did so far, beside the same days of last
 * week'"). In the short first week: "Week 1 starts on Monday 30 November." In a whole week: nothing, since every figure
 * already says "than this time last week" and the week's number is in the head. A week set aside, the short last week and
 * a horizon past its date keep the week's own line (./weekDone.ts). Monday's email keeps weekDone.ts's words as they are.
 */
export function pageWeekLine(week: { week: number | null; from: string; to: string; line: string | null }, startsOn: string): string | null {
  if (week.week == null && week.from === startsOn && week.line) return `Week 1 starts on ${weekdayDayMonth(addDays(week.to, 1))}.`;
  return week.line;
}

/** A step of a started horizon as the sidebar and the foot of the Snapshot list it. */
export type StepItem = { key: Exclude<StepKey, "weeks">; title: string; state: "done" | "open" | "ahead"; /** Beside it: "week 12", "Open". */ note: string | null };
/**
 * The steps of a started horizon, as a list (the founder, 16 December 2026: "these three cards and the final assessment
 * can stay in the left side bar of horizon"): the three it was set with, ticked, and the final assessment, which says
 * the week it opens in until it is open. A step a horizon was never asked (set before 28 November 2026) is not listed.
 */
export function stepItems(states: Record<StepKey, StepState>, weeks: number): StepItem[] {
  return STEPS.filter((s) => s.key !== "weeks" && states[s.key] !== "not-asked").map((s) => {
    const st = states[s.key], state = st === "done" ? "done" : st === "current" ? "open" : "ahead";
    return { key: s.key as StepItem["key"], title: s.title, state, note: state === "open" ? "Open" : state === "ahead" ? `week ${weeks}` : null };
  });
}

export function openStep(states: Record<StepKey, StepState>): StepKey {
  if (states.weeks === "ahead") return (STEPS.find((s) => states[s.key] === "current")?.key ?? "questions");
  return states.final === "current" ? "final" : "weeks";
}

// ── twelve weeks ──

/**
 * The days of a horizon set on a day: it reads from that day, and its twelve weeks run Monday to Sunday from the
 * first Monday on or after it. So it always ends on a Sunday, and "Week 1 of 12" is always a whole week. A day
 * that is not a Monday leaves a short first week before week 1, as every horizon has had since 15 November 2026.
 */
export function twelveWeeksFrom(today: string): { starts_on: string; ends_on: string; firstMonday: string } {
  const day = new Date(today + "T00:00:00").getDay();               // 0 Sunday … 6 Saturday
  const firstMonday = addDays(today, (8 - day) % 7);
  return { starts_on: today, ends_on: addDays(firstMonday, WEEKS * 7 - 1), firstMonday };
}

// ── the health questions, with no weekly amounts ──

/**
 * What the three health questions and the fourth answer mean on this page. They set no amount, because the page
 * has none. They decide whether an activity is named (./ways.ts) and what is said about effort:
 *   full    nothing is said;
 *   easy4   zone 1 and zone 2 for the first four weeks;
 *   easy    zone 1 and zone 2, harder effort after a doctor's word; the fourth answer's third choice reads the same;
 *   none    a doctor first: the horizon may still be started, for its three body targets, and no activity is named on it.
 */
export const SCREEN_LINE: Record<ScreenOutcome, string | null> = {
  full: null,
  easy4: `For your first ${numberWord(RULES.screening.harderAfterWeeks)} weeks, keep to zone 1 and zone 2. Harder effort can come after that.`,
  easy: "Keep to zone 1 and zone 2. Harder effort waits for a doctor's word.",
  none: "See a doctor before you add activity. You can still set your three targets. Verve names no activity on this horizon.",
};
export const PAIN_LINE = "Verve leaves out running and jumping when it names activities.";
/** The lines for a person's answers, each said once. `screen` may be part-answered: nothing is said of it until all three are. */
export function effortLines(screen: Partial<ScreenAnswers> | null | undefined, limit: Limit | null | undefined): string[] {
  const out: string[] = [];
  const outcome = outcomeOf(screen);
  if (outcome && SCREEN_LINE[outcome]) out.push(SCREEN_LINE[outcome]!);
  const e = limitEffect(limit ?? null);
  if (e.zoneTwoOnly && outcome !== "none" && !out.includes(SCREEN_LINE.easy!)) out.push(SCREEN_LINE.easy!);
  if (e.gentleOnJoints && outcome !== "none") out.push(PAIN_LINE);
  return out;
}
/** The same lines without the one about which activities are named: under the names themselves, that is already said (./ways.ts). */
export const effortOnly = (screen: Partial<ScreenAnswers> | null | undefined, limit: Limit | null | undefined): string[] => effortLines(screen, limit).filter((l) => l !== PAIN_LINE && l !== SCREEN_LINE.none);
/**
 * The small line under a health question. The plan's own line for the second question ends "the plan reads your
 * pressure from your page" (./guidePlan.ts SCREEN_QUESTIONS); this page has no plan that reads it, so it keeps that
 * line's first two sentences and leaves the last clause out.
 */
export const SCREEN_HELP: Partial<Record<keyof ScreenAnswers, string>> = {
  disease: "Heart disease includes disease of the blood vessels and a past stroke. High blood pressure by itself is not counted here.",
};
/** The rule's outcome once all three are answered; null before. */
export function outcomeOf(screen: Partial<ScreenAnswers> | null | undefined): ScreenOutcome | null {
  if (!screen || typeof screen.active !== "boolean" || typeof screen.disease !== "boolean" || typeof screen.symptoms !== "boolean") return null;
  return screenOutcome(screen as ScreenAnswers);
}

// ── the set-up ──

/** What a person has typed so far. Nothing here is kept anywhere until Start. */
export type Draft = {
  health_now: string; health_wanted: string; obstacles: string[]; limits: Limit | null;
  screen: Partial<ScreenAnswers>;
  /** A start figure as its field holds it: Verve's own until the person types over it. */ figures: Record<BodyKey, string>;
  aim: Aim | null;
  /** A target as typed. */ targets: Record<BodyKey, string>;
};
export const emptyDraft = (): Draft => ({
  health_now: "", health_wanted: "", obstacles: Array.from({ length: OBSTACLES }, () => ""), limits: null, screen: {},
  figures: { weight: "", waist: "", hip: "" }, aim: null, targets: { weight: "", waist: "", hip: "" },
});

/** A figure Verve already has for the person: its value and the day it is from. */
export type Known = { value: number; on: string };
export type KnownFigures = Record<BodyKey, Known | null>;

/** A typed figure as a number, or null: empty, not a number, or nought and under. A comma is read as a decimal point. */
export function typedNumber(s: string | null | undefined): number | null {
  const t = String(s ?? "").trim().replace(",", ".");
  if (!t || !/^\d+(\.\d+)?$/.test(t)) return null;
  const v = Number(t);
  return Number.isFinite(v) && v > 0 ? v : null;
}
/** A figure as its field shows it: "72.0", "88". The set-up fills a field with Verve's own figure until the person types in it. */
export const fieldOf = (key: BodyKey, v: number): string => shown(key, v).toFixed(bodyDef(key).decimals);
/**
 * Where a figure starts: what its field holds. A field still holding Verve's own figure starts on that figure's own
 * day; anything else was typed today, and is kept as today's (api.ts keepBodyDay). Null for an empty field and for
 * one that is not a figure.
 */
export function startOf(key: BodyKey, d: Draft, known: KnownFigures, today: string): { value: number; on: string; typed: boolean } | null {
  const t = typedNumber(d.figures[key]);
  if (t == null) return null;
  const k = known[key];
  return k && shown(key, k.value) === shown(key, t) ? { value: shown(key, k.value), on: k.on, typed: false } : { value: shown(key, t), on: today, typed: true };
}
/** A figure's target under the draft's aim: the start itself where the aim holds it, else what was typed. */
export function targetOf(key: BodyKey, d: Draft, start: number | null): number | null {
  if (!d.aim || start == null) return null;
  const held = heldTarget(d.aim, key, start);
  if (held != null) return held;
  const t = typedNumber(d.targets[key]);
  return t != null ? shown(key, t) : null;
}

const NAME: Record<BodyKey, string> = { weight: "weight", waist: "waist", hip: "hip" };
export type Missing = { step: "questions" | "start" | "target"; words: string };

/** Why a typed target cannot be set, in the page's words; null when it can, and when nothing is typed yet. */
export function targetProblem(key: BodyKey, d: Draft, start: number | null, heightCm: number | null | undefined, weeks = WEEKS): string | null {
  if (!d.aim || start == null) return null;
  if (askOf(d.aim, key) === "hold") return null;
  if (!d.targets[key].trim()) return null;
  const target = typedNumber(d.targets[key]);
  const c = checkTarget({ aim: d.aim, key, start, target, weeks, heightCm });
  if (c.ok) return null;
  if (c.why === "number") return "Type a figure, such as 68.5.";
  if (c.why === "not-lower") return `To lose weight, your weight target is under ${bodyDef(key).decimals ? shown(key, start).toFixed(1) : shown(key, start)} ${bodyDef(key).unit}.`;
  if (c.why === "weight") return weightRefusal(c.check, weeks);
  return null;
}

/** Everything still needed before Start, in the order the page asks it. Empty when Start may be pressed. */
export function missingOf(d: Draft, a: { known: KnownFigures; heightCm: number | null | undefined; today: string }): Missing[] {
  const out: Missing[] = [];
  if (!d.health_now.trim()) out.push({ step: "questions", words: "Your current health, in your own words" });
  if (!d.health_wanted.trim()) out.push({ step: "questions", words: "The health you want, in your own words" });
  if (!d.obstacles.some((o) => o.trim())) out.push({ step: "questions", words: "At least one obstacle" });
  if (!d.limits) out.push({ step: "questions", words: "The question about running and hard exercise" });
  if (!outcomeOf(d.screen)) out.push({ step: "questions", words: "The three health questions" });
  const starts = {} as Record<BodyKey, number | null>;
  for (const key of BODY_KEYS) {
    const s = startOf(key, d, a.known, a.today);
    starts[key] = s ? s.value : null;
    if (!s) out.push({ step: "start", words: `Your ${NAME[key]}` });
  }
  if (!d.aim) { out.push({ step: "target", words: "An aim" }); return out; }
  for (const key of BODY_KEYS) {
    const start = starts[key];
    if (start == null || askOf(d.aim, key) === "hold") continue;
    const problem = targetProblem(key, d, start, a.heightCm);
    if (!d.targets[key].trim()) out.push({ step: "target", words: `A target for your ${NAME[key]}` });
    else if (problem) out.push({ step: "target", words: `Your ${NAME[key]} target: ${problem}` });
  }
  return out;
}
/** Which of the set-up's three steps hold everything they ask. */
export function setupDone(missing: Missing[]): { questions: boolean; start: boolean; target: boolean } {
  const has = (s: Missing["step"]) => missing.some((m) => m.step === s);
  return { questions: !has("questions"), start: !has("start"), target: !missing.length };
}

/** The four answers as they are kept, from a draft that holds them. */
export const answersOfDraft = (d: Draft): Answers | null => cleanAnswers({ health_now: d.health_now, health_wanted: d.health_wanted, obstacles: d.obstacles, limits: d.limits });

/** The three targets Start hands the function, weight, waist and hip, in that order. Null while anything is missing. */
export function startTargets(d: Draft, known: KnownFigures, today: string): StartTarget[] | null {
  const out: StartTarget[] = [];
  for (const key of BODY_KEYS) {
    const s = startOf(key, d, known, today), def = MARKER_BY_KEY[key];
    const target = targetOf(key, d, s ? s.value : null);
    if (!s || target == null) return null;
    out.push({ marker: key, label: def.label, unit: def.unit, start_value: s.value, start_on: s.on, target_value: target, cadence: def.cadence });
  }
  return out;
}

/**
 * What Start asks the horizon function for (WIRING.md, "The page in five steps": the first of three writes). Twelve
 * whole weeks, the three body targets, no weekly plan, and none of the Guide's check-ins: a week of this horizon
 * is read on the page, as what was done.
 */
export function startPayload(a: { personId: string; today: string; aim: Aim; targets: StartTarget[]; timezone: string | null }): StartPayload {
  const { starts_on, ends_on } = twelveWeeksFrom(a.today);
  return {
    person_id: a.personId, title: AIMS.find((x) => x.key === a.aim)!.title, kind: "date", months: null, starts_on, ends_on,
    targets: a.targets, plan: { rows: [], author: null }, checkin_monday: false, checkin_month: false, send_to_coach: false, email_checkin: false, timezone: a.timezone,
  };
}

// ── the three figures, once set ──

type TargetLike = { id?: string; marker: string; start_value: number | null; start_on?: string | null; target_value: number; end_value?: number | null; end_on?: string | null };
export type BodyRow = {
  key: BodyKey; label: string; unit: string; id: string | null;
  /** "72.0", "88": the figures as shown. Null where a figure is not on file. */ start: string | null; target: string | null; end: string | null;
  /** The aim holds this figure where it started. */ held: boolean;
  /** Closer · Reached · Past your target · Held; null when nothing is said, and before the end is written. */ word: EndWord | null;
  endOn: string | null;
};
const write = (key: BodyKey, v: number | null | undefined): string | null => (v == null || !Number.isFinite(Number(v)) ? null : shown(key, Number(v)).toFixed(bodyDef(key).decimals));
/** A horizon's weight, waist and hip targets as the Target and Final steps show them, in that order; one it does not have is left out. */
export function bodyRows(targets: TargetLike[], aim: Aim | null): BodyRow[] {
  const out: BodyRow[] = [];
  for (const key of BODY_KEYS) {
    const t = targets.find((x) => x.marker === key);
    if (!t) continue;
    const def = bodyDef(key);
    out.push({ key, label: def.label, unit: def.unit, id: t.id ?? null, start: write(key, t.start_value), target: write(key, t.target_value), end: write(key, t.end_value),
      held: !!aim && askOf(aim, key) === "hold", word: endRead({ key, start: t.start_value, target: t.target_value, end: t.end_value })?.word ?? null, endOn: t.end_on ? String(t.end_on).slice(0, 10) : null });
  }
  return out;
}
/**
 * A horizon whose Start did not finish: the function made it with its three body targets, and the page's own
 * writes (the answers, then the aim) did not all land, so it has no aim and nothing locks it. Start picks up where
 * it stopped while the set-up is still open; a person who left meets the horizon here, and is told what it is.
 * Told apart from a horizon set before this page by what only this page asks for: exactly the three body targets,
 * a dated horizon, and none of the Guide's check-ins.
 */
export function unfinishedStart(h: { aim?: unknown; kind?: unknown; checkin_monday?: unknown; checkin_month?: unknown; targets: { marker: string }[] }): boolean {
  if (typeof h.aim === "string" && h.aim) return false;
  const markers = h.targets.map((t) => t.marker).sort().join(",");
  return markers === [...BODY_KEYS].sort().join(",") && h.kind === "date" && h.checkin_monday === false && h.checkin_month === false;
}
export const UNFINISHED_WORDS = "Start did not finish for this horizon, so its answers and its aim were not kept. Delete it in Settings, then set it again.";
/** How many of a horizon's three end figures are written. */
export const endsWritten = (targets: TargetLike[]) => BODY_KEYS.filter((k) => targets.some((t) => t.marker === k && t.end_value != null)).length;

/** After Start: the one sentence that says the step is locked. */
export const lockedWords = (h: { starts_on: string; ends_on: string }) =>
  `Set on ${dayMonthLong(h.starts_on)}. Your aim and your three targets stay as they are until ${dayMonthLong(h.ends_on)}.`;
/** Before its week: when the Final step opens. */
export const finalWaits = (h: { ends_on: string }) => `This opens in your last week, from ${dayMonthLong(finalOpensOn(h))}. You measure your weight, waist and hip again then.`;
/** The weeks of a horizon by its days, for the weight limit: twelve on this page, whatever a short first week adds. */
export const weeksFor = (h: { starts_on: string; ends_on: string }) => Math.max(1, Math.round(weeksOf(h.starts_on, h.ends_on)));
