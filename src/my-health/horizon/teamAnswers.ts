/**
 * The Verve team reads members' questionnaires (the founder, 29 November 2026: "we should have access to the
 * questionanire of the user in horizon").
 *
 * The four answers a horizon starts with (horizon_answers) are readable by their person alone, by the table's own
 * rules. The team reads them through ONE function the database keeps for team accounts, horizon_answers_for_team()
 * (METTracker supabase/migrations/20261129_team_reads_horizon_answers.sql): it answers a team account (one in
 * programme_testers) with every five-step horizon's answers, and anyone else with nothing. No rule opens the table
 * itself, and nothing here reaches a model, an email or a coach.
 *
 * The page asks only in the team's view, and draws nothing at all when the function is not there yet or the answer
 * cannot be read (views/TeamAnswers.tsx). Pure but for loadTeamAnswers; tests/team-answers.test.mjs.
 */
import { AIMS } from "./bodyTargets.ts";
import { LIMITS, QUESTIONS, answersOf } from "./questionnaire.ts";

export const TEAM_ANSWERS_FN = "horizon_answers_for_team";

export type TeamAnswer = {
  horizonId: string;
  /** The account's email: whose answers these are. */ who: string;
  /** The day the horizon started (its starts_on). */ started: string;
  /** The aim, in its words; "" when none is on file. */ aim: string;
  /** The questions and the answers as typed, in the order they were asked; an obstacle left empty is not listed. */
  answers: { question: string; answer: string }[];
};

/** One row of the function's answer, read for the page; null for a row that is not one. */
export function teamAnswerOf(row: unknown): TeamAnswer | null {
  if (!row || typeof row !== "object") return null;
  const r = row as Record<string, unknown>;
  const a = answersOf(r);
  if (!a || typeof r.horizon_id !== "string" || typeof r.started_on !== "string") return null;
  const obstacles = a.obstacles.map((o) => (o ?? "").trim()).filter(Boolean);
  const limit = LIMITS.find((l) => l.key === a.limits)?.label ?? "";
  return {
    horizonId: r.horizon_id,
    who: typeof r.email === "string" && r.email ? r.email : "An account with no email",
    started: r.started_on.slice(0, 10),
    aim: AIMS.find((x) => x.key === r.aim)?.title ?? "",
    answers: ([
      { question: QUESTIONS.health_now, answer: a.health_now ?? "" },
      { question: QUESTIONS.health_wanted, answer: a.health_wanted ?? "" },
      { question: QUESTIONS.obstacles, answer: obstacles.join(" · ") },
      { question: QUESTIONS.limits, answer: limit },
    ] as { question: string; answer: string }[]).filter((x) => x.answer),
  };
}

/**
 * The answers, newest horizon first; null when they cannot be read (the function is not in the database yet, the
 * account is not the team's, the network failed). Never throws. A null draws nothing.
 */
export async function loadTeamAnswers(sb: { rpc: (fn: string) => PromiseLike<{ data: unknown; error: unknown }> }): Promise<TeamAnswer[] | null> {
  try {
    const { data, error } = await sb.rpc(TEAM_ANSWERS_FN);
    if (error || !Array.isArray(data)) return null;
    return data.map(teamAnswerOf).filter((x): x is TeamAnswer => !!x).sort((x, y) => (x.started < y.started ? 1 : x.started > y.started ? -1 : 0));
  } catch {
    return null;
  }
}
