/**
 * Two reads the page in five steps makes for itself (./pages.ts HORIZON_FIVE_STEPS; views/FiveSteps.tsx), each of
 * which must be able to say "I could not tell" apart from "no":
 *
 *   fiveStepsReady   whether a horizon can be STARTED on the page yet;
 *   loadAsked        a horizon's four answers and its three health answers, with whether they could be read at all.
 *                    api.ts loadAnswers and loadScreen answer null for "none" and for "the read failed" alike, which
 *                    is right for a page that only shows them. This page also decides from them which activities it
 *                    may name (./ways.ts), and a failed read must never read as "nothing rules a name out".
 */
import type { SupabaseClient } from "@supabase/supabase-js";
import { bodyTargetsReady, planAnswer } from "./api.ts";
import type { ScreenAnswers } from "./guidePlan.ts";
import { answersOf, type Answers } from "./questionnaire.ts";

/**
 * Whether a horizon can be STARTED on the page in five steps (./pages.ts HORIZON_FIVE_STEPS). Two things must both
 * be in place, and either one missing reads as "not yet":
 *   - the database keeps the answers, the aim and a hip (bodyTargetsReady above);
 *   - the horizon function knows the three body targets: its `plan` answer carries `body_targets: true` from the
 *     deploy that takes a hip target at Start and leaves such a horizon out of the Guide's check-ins and out of
 *     Monday's horizon lines. Before that deploy the function refuses a hip, and its Monday round does not know one.
 * Until both are, the one-screen set-up is offered as before, so Start works on every day in between.
 */
export async function fiveStepsReady(sb: SupabaseClient): Promise<boolean> {
  // A yes is given once a tab (29 November 2026): the database and the function do not stop taking the body targets
  // while a page is open, and the page asked the horizon function again each time the Horizon tab was pressed.
  if (saidYes) return true;
  try {
    const [db, plan] = await Promise.all([bodyTargetsReady(sb), planAnswer(sb)]);
    const yes = db && plan.ok && plan.out?.body_targets === true;
    if (yes) saidYes = true;
    return yes;
  } catch { return false; }
}
let saidYes = false;

export type Asked = {
  /** Both reads came back. False when either failed: the page then names no activity. */ read: boolean;
  /** The four answers; null when the horizon has none (one set before this page) or the read failed. */ answers: Answers | null;
  /** The three health answers; null the same way. */ screen: ScreenAnswers | null;
};
/** A horizon's answers, for its owner: the database gives them to nobody else. Never throws. */
export async function loadAsked(sb: SupabaseClient, horizonId: string): Promise<Asked> {
  try {
    const [a, s] = await Promise.all([
      sb.from("horizon_answers").select("horizon_id, health_now, health_wanted, obstacle_1, obstacle_2, obstacle_3, limits, answered_at").eq("horizon_id", horizonId).maybeSingle(),
      sb.from("horizon_screens").select("*").eq("horizon_id", horizonId).maybeSingle(),
    ]);
    const kept = a.error || !a.data ? null : answersOf(a.data);
    const row = s.error || !s.data ? null : (s.data as Record<string, unknown>);
    const screen = row && typeof row.active === "boolean" && typeof row.disease === "boolean" && typeof row.symptoms === "boolean" ? { active: row.active, disease: row.disease, symptoms: row.symptoms } : null;
    return {
      read: !a.error && !s.error,
      answers: kept ? { health_now: kept.health_now, health_wanted: kept.health_wanted, obstacles: kept.obstacles, limits: kept.limits } : null,
      screen,
    };
  } catch { return { read: false, answers: null, screen: null }; }
}
