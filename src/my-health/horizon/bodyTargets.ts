/**
 * bodyTargets — what a horizon aims at on the page in five steps (the founder, 28 November 2026): three body
 * measurements, weight, waist and hip, each measured at the start and at the end.
 *
 *   "targets should be weight, waist, hip circumference ... let's keep the body measurements before and after as
 *    the metric to measure"
 *   "no magic number to reach. Just that they should go closer to their goal at the end - or achieve it or crush
 *    the goal."
 *
 * Three things live here, and nothing a week is judged by:
 *
 *   1. THE AIM. Lose weight, gain muscle and build fitness, maintain fitness. It says which way the three figures
 *      should move (plan-rules.ts bodyTargets.asks) and sets no weekly amount.
 *   2. THE LOWEST WEIGHT VERVE WILL SET. Two lines, whichever is higher: the start less 0.68 kg (1.5 lb) for each
 *      week of the horizon, and a body-mass index of 18.5. Both figures are the data file's. They hold for any
 *      weight target below the start, whatever the aim.
 *   3. THE WORD AT THE END, for each figure: Closer, Reached, Past your target; Held for a figure that was to
 *      stay where it was. A figure that ended further from its target than it began gets NO word: the figures
 *      are shown and nothing is said about them.
 *
 * "Reached", never "met": that word sits beside MET-minutes all over the product.
 *
 * Pure, no DOM, no fetch; tests/body-targets.test.mjs runs it under node. Where each thing is kept is api.ts
 * (aim, end figures) and WIRING.md ("The page in five steps: what is kept where").
 */
import RULES from "../../data/plan-rules.ts";
import type { GoalKey } from "../../data/programme.ts";
import { MARKER_BY_KEY } from "./derive.ts";

const B = RULES.bodyTargets;

// ── the aim ──

export type Aim = "lose" | "build" | "maintain";
export const AIMS: { key: Aim; title: string }[] = [
  { key: "lose", title: "Lose weight" },
  { key: "build", title: "Gain muscle and build fitness" },
  { key: "maintain", title: "Maintain fitness" },
];
export const isAim = (x: unknown): x is Aim => x === "lose" || x === "build" || x === "maintain";
/** A horizon's aim, read from its row; null on a horizon set before the page in five steps. */
export const aimOf = (h: { aim?: unknown } | null | undefined): Aim | null => (h && isAim(h.aim) ? h.aim : null);
/** The older programme goal an aim reads as, for anything that still asks for one. The aim is the source; this is never stored beside it. */
export const AIM_GOAL: Record<Aim, GoalKey> = { lose: "lose_weight", build: "build_fitness", maintain: "hold" };

// ── the three figures ──

export type BodyKey = "weight" | "waist" | "hip";
export const BODY_KEYS: BodyKey[] = ["weight", "waist", "hip"];
export const isBodyKey = (x: unknown): x is BodyKey => x === "weight" || x === "waist" || x === "hip";
/** A figure's name, unit and decimals: the catalogue's own (derive.ts MARKERS), never a second copy. */
export const bodyDef = (key: BodyKey) => MARKER_BY_KEY[key];
/** A figure at the precision it is shown at: 0.1 kg, a whole centimetre. Every comparison here is made on these. */
export const shown = (key: BodyKey, v: number): number => { const f = 10 ** bodyDef(key).decimals; return Math.round(v * f) / f; };

export type Ask = "lower" | "own" | "hold";
/** What the aim asks of a figure. */
export const askOf = (aim: Aim, key: BodyKey): Ask => B.asks[aim][key];

export type Direction = "down" | "up" | "hold";
/** Which way a target lies from its start, read from the two figures as shown. */
export function directionOf(key: BodyKey, start: number, target: number): Direction {
  const s = shown(key, start), t = shown(key, target);
  return t < s ? "down" : t > s ? "up" : "hold";
}

// ── the lowest weight Verve will set ──

const DAY_MS = 86_400_000;
const utcDay = (d: string) => Date.UTC(Number(d.slice(0, 4)), Number(d.slice(5, 7)) - 1, Number(d.slice(8, 10)));
/** The weeks a horizon runs, from its two dates: 84 days is 12, 91 is 13. Not rounded. */
export const weeksOf = (startsOn: string, endsOn: string): number => Math.max(0, (utcDay(endsOn) - utcDay(startsOn)) / DAY_MS / 7);

/** Up to the next 0.1: a limit is never stated a hair past itself. */
const up1 = (v: number) => Math.ceil(v * 10 - 1e-9) / 10;
const round1 = (v: number) => Math.round(v * 10) / 10;
const round2 = (v: number) => Math.round(v * 100) / 100;
export const LB_PER_KG = 2.2046226218;
export const kgToLb = (kg: number): number => kg * LB_PER_KG;

/** The weight, at a height, on the body-mass index line Verve sets no target under. Up to the next 0.1 kg. */
export const floorKgAt = (heightCm: number): number => up1(B.minBmi * (heightCm / 100) ** 2);

export type WeightLimit =
  /** The lowest target Verve will set, and which of the two lines it is. */
  | { ok: true; lowest: number; by: "pace" | "floor"; paceKg: number; floorKg: number }
  /** No height on file: a lower weight cannot be checked against the body-mass index line, so none is set. */
  | { ok: false; why: "height" }
  /** The person is already at or under the line: no lower weight is set. */
  | { ok: false; why: "at-floor"; floorKg: number }
  /** The horizon is too short for 0.1 kg at the pace. */
  | { ok: false; why: "too-short" };

/**
 * The lowest weight target for a horizon: the start less the pace for each of its weeks, never under the
 * body-mass index line. Height is needed: without it there is no lower target at all.
 */
export function lowestWeight(a: { startKg: number; weeks: number; heightCm: number | null | undefined }): WeightLimit {
  const start = round1(a.startKg);
  const h = Number(a.heightCm);
  if (!(h > 0)) return { ok: false, why: "height" };
  const floorKg = floorKgAt(h);
  if (floorKg >= start) return { ok: false, why: "at-floor", floorKg };
  const paceKg = up1(a.startKg - B.maxLossKgPerWeek * Math.max(0, a.weeks));
  if (paceKg >= start) return { ok: false, why: "too-short" };
  return paceKg >= floorKg ? { ok: true, lowest: paceKg, by: "pace", paceKg, floorKg } : { ok: true, lowest: floorKg, by: "floor", paceKg, floorKg };
}

export type WeightCheck =
  /** Not a loss: nothing to hold it to. */
  | { ok: true; loss: 0 }
  /** A loss inside both lines: how much, the pace it implies, and its share of the start. */
  | { ok: true; loss: number; kgPerWeek: number; lbPerWeek: number; sharePct: number }
  | { ok: false; why: "pace" | "floor"; lowest: number }
  | { ok: false; why: "height" | "at-floor" | "too-short" };

/** A weight target against the two lines. Any target below the start is checked, whatever the aim. */
export function checkWeight(a: { startKg: number; targetKg: number; weeks: number; heightCm: number | null | undefined }): WeightCheck {
  const start = round1(a.startKg), target = round1(a.targetKg);
  if (!(target < start)) return { ok: true, loss: 0 };
  const lim = lowestWeight(a);
  if (!lim.ok) return { ok: false, why: lim.why };
  if (target < lim.lowest) return { ok: false, why: lim.by, lowest: lim.lowest };
  const loss = round1(start - target), perWeek = a.weeks > 0 ? loss / a.weeks : loss;
  return { ok: true, loss, kgPerWeek: round2(perWeek), lbPerWeek: round1(kgToLb(perWeek)), sharePct: round1((loss / start) * 100) };
}

const kg = (v: number) => v.toFixed(1) + " kg";
const weeksWord = (w: number) => { const n = Math.round(w * 10) / 10; return (Number.isInteger(n) ? String(n) : n.toFixed(1)) + (n === 1 ? " week" : " weeks"); };
/** The one plain line for a weight target Verve will not set. Null for one it will. */
export function weightRefusal(c: WeightCheck, weeks: number): string | null {
  if (c.ok) return null;
  switch (c.why) {
    case "pace": return "The lowest Verve will set is " + kg(c.lowest) + ": " + B.maxLossKgPerWeek + " kg (" + B.maxLossLbPerWeek + " lb) a week over " + weeksWord(weeks) + ".";
    case "floor": return "The lowest Verve will set is " + kg(c.lowest) + ". Under it your body-mass index would be below " + B.minBmi + ".";
    case "height": return "Add your height first. Verve checks a lower weight against it.";
    case "at-floor": return "Verve sets no lower weight for you. Your body-mass index is at or under " + B.minBmi + ".";
    case "too-short": return "This horizon is too short to set a lower weight on.";
  }
}

// ── a target against its aim ──

export type TargetCheck =
  | { ok: true }
  /** No start figure: a target is read against where it began. */
  | { ok: false; why: "start" }
  /** Not a figure: empty, zero or less. */
  | { ok: false; why: "number" }
  /** The aim asks for a lower figure than the start (lose weight: the weight). */
  | { ok: false; why: "not-lower" }
  /** The aim holds this figure where it started (maintain): its target is the start itself. */
  | { ok: false; why: "held" }
  | { ok: false; why: "weight"; check: WeightCheck };

/** Whether a figure's target can be set under an aim. A weight below its start is always held to the two lines. */
export function checkTarget(a: { aim: Aim; key: BodyKey; start: number | null | undefined; target: number | null | undefined; weeks: number; heightCm?: number | null }): TargetCheck {
  if (a.start == null || !(Number(a.start) > 0)) return { ok: false, why: "start" };
  if (a.target == null || !Number.isFinite(Number(a.target)) || !(Number(a.target) > 0)) return { ok: false, why: "number" };
  const start = Number(a.start), target = Number(a.target);
  const dir = directionOf(a.key, start, target), ask = askOf(a.aim, a.key);
  if (ask === "hold" && dir !== "hold") return { ok: false, why: "held" };
  if (ask === "lower" && dir !== "down") return { ok: false, why: "not-lower" };
  if (a.key === "weight" && dir === "down") {
    const check = checkWeight({ startKg: start, targetKg: target, weeks: a.weeks, heightCm: a.heightCm });
    if (!check.ok) return { ok: false, why: "weight", check };
  }
  return { ok: true };
}
/** The target a held figure is given: its own start, as shown. Null where the aim leaves the number to the person. */
export const heldTarget = (aim: Aim, key: BodyKey, start: number): number | null => (askOf(aim, key) === "hold" ? shown(key, start) : null);

// ── the word at the end ──

export const WORDS = { closer: "Closer", reached: "Reached", past: "Past your target", held: "Held" } as const;
export type EndWord = (typeof WORDS)[keyof typeof WORDS];
export type EndRead = {
  /** Closer, Reached, Past your target, Held; null when nothing is said (see below). */
  word: EndWord | null;
  direction: Direction;
  /** The end less the start, as shown: -2.4 is 2.4 down. */
  moved: number;
  /** What was still to go to the target, in the target's direction; 0 at it, negative past it. Null for a held figure. */
  left: number | null;
};

/**
 * Where a figure ended against where it started and where it was to get to. Every comparison is on the figures as
 * shown (0.1 kg, a whole centimetre), so "Reached" is said exactly when the two printed numbers are the same.
 *
 *   to go down (or up):  past the target      "Past your target"
 *                        at it                "Reached"
 *                        between the two      "Closer"
 *                        at the start, or further from the target than the start   no word
 *   to hold:             within 3% of the start (plan-rules.ts bodyTargets.heldWithinPct)   "Held"
 *                        outside it           no word
 *
 * No word is not a verdict. The page shows the three figures and leaves it there. Null when a figure is missing.
 */
export function endRead(a: { key: BodyKey; start: number | null | undefined; target: number | null | undefined; end: number | null | undefined }): EndRead | null {
  if (a.start == null || a.target == null || a.end == null) return null;
  if (![a.start, a.target, a.end].every((v) => Number.isFinite(Number(v)) && Number(v) > 0)) return null;
  const f = 10 ** bodyDef(a.key).decimals, fix = (v: number) => Math.round(v * f) / f;
  const s = shown(a.key, Number(a.start)), t = shown(a.key, Number(a.target)), e = shown(a.key, Number(a.end));
  const direction = directionOf(a.key, s, t), moved = fix(e - s);
  if (direction === "hold") return { word: (Math.abs(e - s) / s) * 100 < B.heldWithinPct ? WORDS.held : null, direction, moved, left: null };
  const sign = direction === "down" ? 1 : -1;          // so that "further along" is always a smaller number
  const left = fix((e - t) * sign);
  const gone = (s - e) * sign;                          // how far it went the right way
  const word = left < 0 ? WORDS.past : left === 0 ? WORDS.reached : gone > 0 ? WORDS.closer : null;
  return { word, direction, moved, left };
}
/** The word alone. */
export const endWord = (a: Parameters<typeof endRead>[0]): EndWord | null => endRead(a)?.word ?? null;
