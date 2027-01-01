/**
 * Where a person sits on three scales: body-mass index, waist to height, and waist to hip (the founder, 29 November
 * 2026, after his first Start: "In the initial assessment ... show BMI - where the person is on that scale ... show waist
 * to height and waist to hip ratios with normal ranges and where the user is relative to that scale, we show this again
 * at the end assessment"). Drawn on Initial assessment (one mark), on Target (today and the targets) and on Final (the
 * start and the end).
 *
 * Every line is read from ../../data/body-thresholds.ts, the website's copy of the app's thresholds file, and none is
 * written here:
 *   BMI              WHO's international 18.5, 25 and 30, with the WHO Asian action points (23, 27.5) marked on the
 *                    same scale (WHO Expert Consultation, Lancet 2004).
 *   waist to height  0.5, and 0.6 for "high" (Ashwell 2012; NICE NG246, 2025). For adults with a BMI under 35.
 *   waist to hip     0.90 for men, 0.85 for women (WHO 2008). With no gender on file the ratio is shown without a word.
 *
 * A scale is drawn over a fixed run (BMI 15 to 35, for one) and is made longer, a whole step at a time, when a mark
 * falls outside it (reach): two figures past the end would otherwise both be drawn on the end, the target over today,
 * and today could not be seen (the founder, 1 January 2027).
 *
 * Words are plain and say where the figure sits against a line. Nothing here is a diagnosis; the page says once that it
 * is not medical advice.
 *
 * And one suggestion on Target (hipSuggestion): a hip that falls further than the waist RAISES the waist-to-hip ratio.
 * From the waist target and the ratio at the start, the lowest hip that keeps the ratio from rising is said, and the
 * field is filled with it until the person types their own. It is arithmetic on the person's own figures, never a rule:
 * nothing is refused.
 */
import T from "../../data/body-thresholds.ts";

const BMI = T.bodyMassIndex;
const WHTR = T.centralAdiposity.waistToHeight;
const WHR = T.centralAdiposity.waistToHip;

/** A band of a scale: where it runs, and its tone (good, caution, concern). */
export type Band = { from: number; to: number; tone: "good" | "caution" | "concern" };
/** One mark on a scale: "now" (today, the start) or "then" (the target, the end). */
export type Mark = { value: number; kind: "start" | "target" | "end" };
export type Scale = {
  key: "bmi" | "whtr" | "whr";
  name: string;
  /** Where the scale's drawing runs from and to. */ min: number; max: number;
  bands: Band[];
  /** Figures printed under the bar, as they are written. */ ticks: { value: number; label: string }[];
  marks: Mark[];
  /** One plain line: the figure(s) and where the latest sits. */ line: string;
  /** Where the line comes from, in a few words. */ note: string;
};

const r1 = (v: number) => Math.round(v * 10) / 10;
const r2 = (v: number) => Math.round(v * 100) / 100;
export const two = (v: number) => r2(v).toFixed(2);
const one = (v: number) => r1(v).toFixed(1);
const ok = (v: unknown): v is number => typeof v === "number" && Number.isFinite(v) && v > 0;

/**
 * Where a scale's drawing runs: its usual run, made longer by whole steps until every mark is on it. A mark on the
 * usual run changes nothing, so the scale most people see is the same one.
 */
export function reach(min: number, max: number, step: number, values: (number | null)[]): { min: number; max: number } {
  const seen = values.filter((v): v is number => typeof v === "number" && Number.isFinite(v));
  const lo = Math.min(min, ...seen), hi = Math.max(max, ...seen);
  const down = lo < min ? Math.ceil((min - lo) / step - 1e-9) : 0, up = hi > max ? Math.ceil((hi - max) / step - 1e-9) : 0;
  // written through a fixed number of places, so 0.7 + 0.1 is 0.8 and not 0.7999999999999999
  const tidy = (v: number) => Number(v.toFixed(6));
  return { min: tidy(Math.max(0, min - down * step)), max: tidy(max + up * step) };
}

/** Body-mass index, kg over metres squared; null without a weight or a height. */
export const bmiOf = (kg: number | null | undefined, heightCm: number | null | undefined): number | null =>
  ok(kg) && ok(heightCm) ? kg / Math.pow(heightCm / 100, 2) : null;
export const whtrOf = (waist: number | null | undefined, heightCm: number | null | undefined): number | null =>
  ok(waist) && ok(heightCm) ? waist / heightCm : null;
export const whrOf = (waist: number | null | undefined, hip: number | null | undefined): number | null =>
  ok(waist) && ok(hip) ? waist / hip : null;

/** "male" or "female" from the profile's own word; null for anything else. */
export function sexOf(s: unknown): "male" | "female" | null {
  const t = typeof s === "string" ? s.trim().toLowerCase() : "";
  return t === "male" || t === "m" || t === "man" ? "male" : t === "female" || t === "f" || t === "woman" ? "female" : null;
}
/** The waist-to-hip line for a person: 0.90 for men, 0.85 for women, null with no gender on file. */
export const whrLine = (sex: "male" | "female" | null): number | null => (sex === "male" ? WHR.elevatedMale : sex === "female" ? WHR.elevatedFemale : null);

// ── where a figure sits, in words ──

export function bmiWords(v: number): string {
  if (v < BMI.underweightBelow) return `under ${BMI.underweightBelow}, below the healthy range`;
  if (v < BMI.overweightFrom) {
    const asian = BMI.asianActionPoints[0];
    return v >= asian ? `in the healthy range (${BMI.underweightBelow} to ${BMI.overweightFrom - 0.1}), above ${asian}` : `in the healthy range (${BMI.underweightBelow} to ${BMI.overweightFrom - 0.1})`;
  }
  if (v < BMI.obeseFrom) return `in the overweight range (${BMI.overweightFrom} to ${BMI.obeseFrom - 0.1})`;
  return `${BMI.obeseFrom} or more, in the obesity range`;
}
export function whtrWords(v: number): string {
  if (v < WHTR.elevated) return "under half your height";
  if (v < WHTR.high) return `at or over half your height, under ${WHTR.high.toFixed(1)}`;
  return `${WHTR.high.toFixed(1)} or more`;
}
export function whrWords(v: number, line: number | null): string | null {
  if (line == null) return null;
  return r2(v) < line ? `under the line of ${line.toFixed(2)}` : `at or over the line of ${line.toFixed(2)}`;
}

// ── the three scales ──

export type Figures = { weight?: number | null; waist?: number | null; hip?: number | null };
type Pair = { start: Figures; then?: Figures | null; thenKind?: "target" | "end" };

const ASIAN_NOTE = `WHO's healthy range is ${BMI.underweightBelow} to ${BMI.overweightFrom - 0.1}. For Asian adults WHO also marks ${BMI.asianActionPoints[0]} and ${BMI.asianActionPoints[1]}, where risk rises sooner.`;

/**
 * The scales that can be drawn for a person: BMI needs a height and a weight; waist to height a height and a waist;
 * waist to hip a waist and a hip. `then` adds a second mark (the targets, or the end); the line then reads "start → then".
 */
export function bodyScales(a: Pair & { heightCm: number | null | undefined; sex: unknown }): Scale[] {
  const out: Scale[] = [];
  const kind = a.thenKind ?? "target";
  const sex = sexOf(a.sex);
  const pair = (f: (x: Figures) => number | null) => ({ s: f(a.start), t: a.then ? f(a.then) : null });

  const bmi = pair((x) => bmiOf(x.weight, a.heightCm));
  if (bmi.s != null) {
    const last = bmi.t ?? bmi.s, run = reach(15, 35, 5, [bmi.s, bmi.t]);
    out.push({
      key: "bmi", name: "BMI", min: run.min, max: run.max,
      bands: [
        { from: run.min, to: BMI.underweightBelow, tone: "caution" }, { from: BMI.underweightBelow, to: BMI.overweightFrom, tone: "good" },
        { from: BMI.overweightFrom, to: BMI.obeseFrom, tone: "caution" }, { from: BMI.obeseFrom, to: run.max, tone: "concern" },
      ],
      ticks: [BMI.underweightBelow, BMI.asianActionPoints[0], BMI.overweightFrom, BMI.asianActionPoints[1], BMI.obeseFrom].map((v) => ({ value: v, label: String(v) })),
      marks: marks(bmi.s, bmi.t, kind),
      line: `${bmi.t != null ? `${one(bmi.s)} → ${one(bmi.t)}` : one(bmi.s)} · ${bmiWords(r1(last))}`,
      note: ASIAN_NOTE,
    });
  }
  const whtr = pair((x) => whtrOf(x.waist, a.heightCm));
  if (whtr.s != null) {
    const last = whtr.t ?? whtr.s, run = reach(0.4, 0.7, 0.1, [whtr.s, whtr.t]);
    out.push({
      key: "whtr", name: "Waist to height", min: run.min, max: run.max,
      bands: [{ from: run.min, to: WHTR.elevated, tone: "good" }, { from: WHTR.elevated, to: WHTR.high, tone: "caution" }, { from: WHTR.high, to: run.max, tone: "concern" }],
      ticks: [WHTR.elevated, WHTR.high].map((v) => ({ value: v, label: v.toFixed(1) })),
      marks: marks(whtr.s, whtr.t, kind),
      line: `${whtr.t != null ? `${two(whtr.s)} → ${two(whtr.t)}` : two(whtr.s)} · ${whtrWords(r2(last))}`,
      note: `The line is ${WHTR.elevated.toFixed(1)}, a waist of half your height. NICE calls ${WHTR.high.toFixed(1)} or more high.`,
    });
  }
  const whr = pair((x) => whrOf(x.waist, x.hip));
  if (whr.s != null) {
    const last = whr.t ?? whr.s, line = whrLine(sex), words = whrWords(last, line), run = reach(0.75, 1.05, 0.05, [whr.s, whr.t]);
    out.push({
      key: "whr", name: "Waist to hip", min: run.min, max: run.max,
      bands: line == null ? [] : [{ from: run.min, to: line, tone: "good" }, { from: line, to: run.max, tone: "caution" }],
      ticks: (line == null ? [0.8, 0.9, 1.0] : [0.8, line, 1.0]).map((v) => ({ value: v, label: v.toFixed(2) })),
      marks: marks(whr.s, whr.t, kind),
      line: `${whr.t != null ? `${two(whr.s)} → ${two(whr.t)}` : two(whr.s)}${words ? ` · ${words}` : ""}`,
      note: line == null ? `WHO's line is ${WHR.elevatedMale.toFixed(2)} for men and ${WHR.elevatedFemale.toFixed(2)} for women. Add your gender in the Verve app to see yours.` : `WHO's line is ${line.toFixed(2)} for ${sex === "male" ? "men" : "women"}.`,
    });
  }
  return out;
}
function marks(s: number, t: number | null, kind: "target" | "end"): Mark[] {
  return t == null ? [{ value: s, kind: "start" }] : [{ value: s, kind: "start" }, { value: t, kind }];
}

// ── the hip, on Target ──

export type HipSuggestion = {
  /** The lowest hip, in whole cm, that keeps the waist-to-hip ratio where it starts with this waist target. */ floor: number;
  /** The ratio at the start, and with the targets (null until a hip target is typed). */ start: number; target: number | null;
  /** The hip target typed is under the floor, so the ratio rises. */ raises: boolean;
  /** The waist, in whole cm, that would bring the ratio under the line with the hip as it starts; null with no line, or when the waist target already does. */ waistUnder: number | null;
  /** The lines under the hip field, in order: the floor (or, where the hip typed is under it, what that does to the ratio), then the waist that would bring the ratio under the line, where there is one. */ words: string[];
};

/**
 * What to say under the hip field, from the start's waist and hip, the waist target, the hip target typed (or null) and
 * the person's gender. Null where no suggestion applies: a figure missing, or a waist target that is not below the start
 * (a waist kept or let rise is not this question).
 */
export function hipSuggestion(a: { waist0: number | null | undefined; hip0: number | null | undefined; waistTarget: number | null | undefined; hipTarget: number | null | undefined; sex: unknown }): HipSuggestion | null {
  if (!ok(a.waist0) || !ok(a.hip0) || !ok(a.waistTarget)) return null;
  if (a.waistTarget >= a.waist0) return null;
  const start = a.waist0 / a.hip0;
  // waistTarget / hip <= start  ⇔  hip >= waistTarget × hip0 / waist0
  const floor = Math.ceil(a.waistTarget * a.hip0 / a.waist0 - 1e-9);
  const target = ok(a.hipTarget) ? a.waistTarget / a.hipTarget : null;
  const raises = target != null && r2(target) > r2(start);
  const line = whrLine(sexOf(a.sex));
  // The whole cm under the line: the largest whole waist whose ratio with the start's hip reads under it, at the two
  // places the page shows (so 88 over 104 reads 0.85, which is not under a line of 0.85). Said only when the waist
  // target is above it.
  let waistUnder: number | null = null;
  if (line != null) {
    let w = Math.floor(a.hip0 * line) + 1;
    while (w > 0 && r2(w / a.hip0) >= line) w -= 1;
    waistUnder = w > 0 && a.waistTarget > w ? w : null;
  }
  const words: string[] = [];
  if (raises) words.push(`A hip of ${fmt(a.hipTarget!)} cm would raise your waist-to-hip ratio, from ${two(start)} to ${two(target!)}. With your waist at ${fmt(a.waistTarget)} cm, keep your hip at ${floor} cm or more so it does not rise.`);
  else words.push(`With your waist at ${fmt(a.waistTarget)} cm, a hip of ${floor} cm or more keeps your waist-to-hip ratio from rising above ${two(start)}.`);
  if (waistUnder != null) words.push(`Your waist does the work here: ${waistUnder} cm, with your hip as it is, would bring it under ${line!.toFixed(2)}.`);
  return { floor, start, target, raises, waistUnder, words };
}
const fmt = (v: number) => (Number.isInteger(v) ? String(v) : r1(v).toFixed(1));
