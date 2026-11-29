/**
 * ways — "Ways to do your zone 2" (the founder, 28 November 2026): a few activities the page may name for this
 * person, chosen by two rules and no more. The table, the figures and where each comes from are the data file's
 * (../../data/zone2-ways.ts); nothing is typed here.
 *
 *   RULE 1   an activity is named when its MET value is inside the person's own zone 2, written in METs: the
 *            zone 2 rule the plan already has (plan-rules.ts zone2, 40% to 60% of heart-rate reserve) applied to
 *            the fitness test's result. With no test, the guideline's range for moderate effort. Nearest the
 *            plan's own zone 2 level first (guidePlan.ts metPerMinute), one from each family.
 *   RULE 2   someone who answered "Pain or an injury when I run or jump" is never named an activity in which
 *            they would run or jump.
 *
 * AND NOTHING IS NAMED AT ALL to someone the three health questions send to a doctor first (guidePlan.ts
 * screenOutcome "none"), or whose answers the page could not read. Leaving a name out is always safe; naming one
 * that an answer ruled out is not. A person kept to zone 1 and zone 2 (the fourth answer's third choice, or the
 * screen's "easy" outcomes) is named the same zone 2 activities, and told harder effort waits.
 *
 * Pure, no DOM, no fetch; tests/ways.test.mjs runs it under node.
 */
import RULES from "../../data/plan-rules.ts";
import WAYS, { type WayFamily, type WayRow } from "../../data/zone2-ways.ts";
import { metPerMinute, type ScreenOutcome } from "./guidePlan.ts";
import { limitEffect, type Limit } from "./questionnaire.ts";

const round1 = (v: number) => Math.round(v * 10) / 10;

export type Zone2Band = {
  /** The band in METs, to one decimal, as it is printed and compared. */ low: number; high: number;
  /** The plan's own zone 2 level, which the nearest activity is read against. */ centre: number;
  from: "fitness" | "guideline";
};
/** A person's zone 2 in METs: from the fitness test's result, else the guideline's range for moderate effort. */
export function zone2Band(mets: number | null | undefined): Zone2Band {
  const at = metPerMinute(mets == null ? null : Number(mets));
  if (at.from === "guideline") return { low: WAYS.guidelineBand.lowMet, high: WAYS.guidelineBand.highMet, centre: at.zone2, from: "guideline" };
  const reserve = Number(mets) - 1;
  return { low: round1(1 + (RULES.zone2.hrrLowPct / 100) * reserve), high: round1(1 + (RULES.zone2.hrrHighPct / 100) * reserve), centre: at.zone2, from: "fitness" };
}

export type Way = { code: string; label: string; met: number; family: WayFamily };
export type Ways =
  /** A doctor first: nothing is named (the three health questions). */
  | { state: "doctor" }
  /** The answers could not be read: nothing is named. */
  | { state: "unread" }
  /** Names to give, or none in the table inside this band. */
  | { state: "list"; ways: Way[]; band: Zone2Band; mets: number | null;
      /** Running and jumping were left out (the fourth answer). */ gentle: boolean;
      /** Zone 1 and zone 2 only (the fourth answer's third choice, or the screen). */ easyOnly: boolean };

const allowed = (r: WayRow, gentle: boolean) => !(gentle && r.runsOrJumps);

/**
 * The names for one person. `outcome` is what the three health questions gave (null where they were never asked: a
 * horizon set before the page in five steps); `limit` is the fourth answer (null the same way). `read` is false
 * when a horizon that HAS answers could not be read just now: nothing is named then.
 */
export function waysFor(a: { mets: number | null | undefined; limit: Limit | null | undefined; outcome: ScreenOutcome | null | undefined; read?: boolean }): Ways {
  if (a.read === false) return { state: "unread" };
  if (a.outcome === "none") return { state: "doctor" };
  const effect = limitEffect(a.limit ?? null);
  const band = zone2Band(a.mets);
  const mets = a.mets != null && Number(a.mets) > 1 ? Number(a.mets) : null;
  const inside = WAYS.rows.map((r, i) => ({ r, i })).filter(({ r }) => allowed(r, effect.gentleOnJoints) && r.met >= band.low && r.met <= band.high)
    .sort((x, y) => Math.abs(x.r.met - band.centre) - Math.abs(y.r.met - band.centre) || x.i - y.i);
  const seen = new Set<WayFamily>(), ways: Way[] = [];
  for (const { r } of inside) {
    if (seen.has(r.family) || ways.length >= WAYS.most) continue;
    seen.add(r.family);
    ways.push({ code: r.code, label: r.label, met: r.met, family: r.family });
  }
  return { state: "list", ways, band, mets, gentle: effect.gentleOnJoints, easyOnly: effect.zoneTwoOnly || a.outcome === "easy" || a.outcome === "easy4" };
}

const one = (v: number) => (Math.round(v * 10) / 10).toFixed(1);
/** What is said when nothing is named, and why. */
export const WAYS_DOCTOR = "See a doctor before you add activity. Verve names no activity on this horizon.";
export const WAYS_UNREAD = "Your answers could not be read just now, so no activity is named. Open the page again to try once more.";
export const WAYS_NONE = "No activity in Verve's list sits inside your zone 2. Go by the heart-rate band and by feel.";
export const WAYS_DAY = "These are averages for adults. Your heart rate and how it feels decide on the day.";
export const WAYS_GENTLE = "Running and jumping are left out, from your answer about pain.";

/** The words over and under the names: where the band came from, what was left out, and what decides on the day. */
export function waysWords(w: Ways): { lead: string; names: string[]; notes: string[] } {
  if (w.state === "doctor") return { lead: WAYS_DOCTOR, names: [], notes: [] };
  if (w.state === "unread") return { lead: WAYS_UNREAD, names: [], notes: [] };
  const where = w.band.from === "fitness" && w.mets != null
    ? `From your fitness test (${one(w.mets)} METs), your zone 2 is about ${one(w.band.low)} to ${one(w.band.high)} METs.`
    : `With no fitness test on file, this is what most adults find moderate (${one(w.band.low)} to ${one(w.band.high)} METs).`;
  if (!w.ways.length) return { lead: where, names: [], notes: [WAYS_NONE, ...(w.gentle ? [WAYS_GENTLE] : [])] };
  return { lead: where, names: w.ways.map((x) => x.label), notes: [WAYS_DAY, ...(w.gentle ? [WAYS_GENTLE] : [])] };
}
