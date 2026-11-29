/**
 * questionnaire — the four questions a horizon starts with on the page in five steps (the founder, 28 November
 * 2026). Three are answered in the person's own words; the fourth is a choice of three.
 *
 * THESE ARE HEALTH ANSWERS. A person may write a diagnosis, a medicine or a symptom in the first three. They are
 * kept in horizon_answers (METTracker supabase/migrations/20261128_horizon_body_targets.sql). Two may read them: the
 * person, and since 29 November 2026 the Verve team that runs the programme (the founder: "we should have access to
 * the questionanire of the user in horizon"), through horizon_answers_for_team(), which answers a team account only
 * (BodyScale-Tracker team-reads-answers-paste.sql). The person is told so on the questionnaire before they type
 * (FiveSteps.tsx). No coach or viewer can read that table, and the horizon function's role holds no privilege on it,
 * so nothing here can reach a model, an email or a check-in. Nothing in this file sends them anywhere either. They
 * are written once,
 * when the horizon starts, and are not changed after (the founder, 27 November: "let us not allow the member to
 * change anything").
 *
 * They are NOT the three screening questions (guidePlan.ts SCREEN_QUESTIONS, the ACSM's of 2015). Those decide
 * whether a plan is offered and whether it carries harder minutes. The fourth question here decides only which
 * activities are suggested: `limitEffect` below is all the plan may take from it.
 *
 * The length limits are the table's own checks; change both together. Pure; tests/questionnaire.test.mjs.
 */

/** The questions as asked. The first three are the founder's own words. */
export const QUESTIONS = {
  health_now: "What is your current health status?",
  health_wanted: "What is your desired health status?",
  obstacles: "What are the top three obstacles that are preventing you from achieving your desired health?",
  limits: "Does anything stop you from running, or from moderate or hard exercise?",
} as const;

export type Limit = "none" | "pain" | "limit";
/** The fourth question's three answers, in the order they are offered. No free text: the plan acts on a choice. */
export const LIMITS: { key: Limit; label: string }[] = [
  { key: "none", label: "No" },
  { key: "pain", label: "Pain or an injury when I run or jump" },
  { key: "limit", label: "A health condition, or my doctor, limits how hard I exercise" },
];
export const isLimit = (x: unknown): x is Limit => x === "none" || x === "pain" || x === "limit";

/** The most a typed answer keeps (horizon_answers' checks). */
export const TEXT_MAX = 600;
export const OBSTACLE_MAX = 200;
export const OBSTACLES = 3;

export type Answers = {
  /** As typed, trimmed; null when left empty. */
  health_now: string | null;
  health_wanted: string | null;
  /** Up to three, in the order typed; the empty ones dropped. */
  obstacles: string[];
  limits: Limit;
};

const text = (x: unknown, max: number): string | null => {
  if (typeof x !== "string") return null;
  const t = x.replace(/\s+/g, " ").trim();
  return t ? t.slice(0, max) : null;
};

/**
 * What the person typed, made safe to keep: trimmed, runs of space made one, cut to the table's limits, empty
 * answers dropped. Null when the fourth question has no answer: it is the one the plan needs, so a row is not
 * written without it.
 */
export function cleanAnswers(x: unknown): Answers | null {
  if (!x || typeof x !== "object") return null;
  const r = x as Record<string, unknown>;
  if (!isLimit(r.limits)) return null;
  const obstacles = (Array.isArray(r.obstacles) ? r.obstacles : []).map((o) => text(o, OBSTACLE_MAX)).filter((o): o is string => o != null).slice(0, OBSTACLES);
  return { health_now: text(r.health_now, TEXT_MAX), health_wanted: text(r.health_wanted, TEXT_MAX), obstacles, limits: r.limits };
}

export type AnswersRow = {
  horizon_id: string; user_id: string;
  health_now: string | null; health_wanted: string | null;
  obstacle_1: string | null; obstacle_2: string | null; obstacle_3: string | null;
  limits: Limit; answered_at?: string;
};
/** The row horizon_answers keeps. */
export const answersRow = (horizonId: string, userId: string, a: Answers): AnswersRow => ({
  horizon_id: horizonId, user_id: userId, health_now: a.health_now, health_wanted: a.health_wanted,
  obstacle_1: a.obstacles[0] ?? null, obstacle_2: a.obstacles[1] ?? null, obstacle_3: a.obstacles[2] ?? null, limits: a.limits,
});
/** A kept row, read back. Null for anything that is not one. */
export function answersOf(row: unknown): (Answers & { answered_at: string | null }) | null {
  if (!row || typeof row !== "object") return null;
  const r = row as Record<string, unknown>;
  const a = cleanAnswers({ health_now: r.health_now, health_wanted: r.health_wanted, obstacles: [r.obstacle_1, r.obstacle_2, r.obstacle_3], limits: r.limits });
  return a ? { ...a, answered_at: typeof r.answered_at === "string" ? r.answered_at : null } : null;
}

/**
 * All the plan may take from the fourth question, and nothing from the first three:
 *   pain    running and jumping are never suggested; the same minutes are offered by other means.
 *   limit   zone 1 and zone 2 only, as a yes to the second screening question already gives (guidePlan.ts).
 * The rule for which activities count as hard on the joints is step 5's, and is not here.
 */
export function limitEffect(limit: Limit | null | undefined): { gentleOnJoints: boolean; zoneTwoOnly: boolean } {
  return { gentleOnJoints: limit === "pain", zoneTwoOnly: limit === "limit" };
}
