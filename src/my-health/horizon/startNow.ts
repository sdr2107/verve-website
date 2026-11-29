/**
 * Start, fast (29 November 2026). The founder pressed Start on his own horizon and "Starting…" stayed for about
 * eleven seconds: six writes went one after another, then the page read every horizon again before it drew one.
 *
 * Now there are three waits, and the page draws at the end of the third:
 *
 *   1. the function's start: the horizon and its three targets (only when this Start has not made one already);
 *   2. the four answers and the three health answers, sent TOGETHER (two tables, neither needs the other);
 *   3. the aim, alone and last: writing it is what "Start" means. From that moment the database keeps the aim, the
 *      dates and the targets as they are (horizons_start_guard, horizon_targets_start_guard).
 *
 * Then the Weeks step is drawn at once from what the person has just set (startedHorizon, below), and the horizons
 * are read again quietly behind it; the server's answer replaces the drawn copy when it lands.
 *
 * What may cost a line but never the start (the figures typed today as the person's own body rows, and the Monday
 * email) is sent only once the aim is in, as before, and nothing waits for it: a failure is said in one line.
 *
 * No Start can end locked and half written. The aim is the only write that locks anything, and it is sent only after
 * the answers and the health answers have both been kept. A Start that stops before it leaves a horizon with no aim,
 * which the page offers to delete and which pressing Start again picks up (`startedId`, `answersKept`).
 *
 * Pure but for the writes it is handed, so the order and the time can be held by tests with a stand-in (the
 * founder's own figures never enter one).
 */
import type { ApiError, HorizonFull, Result, StartPayload, TargetRow } from "./api.ts";
import type { Aim } from "./bodyTargets.ts";

/** The writes Start makes, handed in: the page passes the real ones (./api.ts, ../accountApi.ts), tests stand-ins. */
export type StartWrites = {
  /** The function's start. */ start: () => Promise<Result<{ id: string }>>;
  /** The four answers, an insert: kept once. */ answers: (id: string) => Promise<string | null>;
  /** The three health answers. */ screen: (id: string) => Promise<string | null>;
  /** The aim, last. */ aim: (id: string) => Promise<string | null>;
  /** After the aim, and never waited for: each answers a line to say when it was not kept, or null. */
  afterwards?: (() => Promise<string | null>)[];
};

export type StartStop =
  | { stage: "start"; error: ApiError; detail: string }
  | { stage: "answers" | "screen" | "aim"; message: string };

export type StartOutcome =
  | { ok: true; id: string; answersKept: true;
      /** The lines of what was not kept after the aim; resolves once those writes have answered. */ notes: Promise<string[]> }
  | { ok: false; id: string | null; answersKept: boolean; stop: StartStop };

/** An insert refused because the row is already there: the answers were kept by an earlier press. */
const alreadyKept = (message: string | null): boolean => !!message && /duplicate|unique/i.test(message);

/**
 * Run Start. `startedId` and `answersKept` say what an earlier press of this same Start already wrote, so a second
 * press picks up where the first stopped and writes nothing twice.
 */
export async function runStart(a: { startedId: string | null; answersKept: boolean; writes: StartWrites }): Promise<StartOutcome> {
  let id = a.startedId;
  if (!id) {
    const res = await a.writes.start();
    if (!res.ok) return { ok: false, id: null, answersKept: false, stop: { stage: "start", error: res.error, detail: res.detail } };
    id = res.data.id;
  }
  // the answers and the health answers together: two tables, neither needs the other
  const [answersErr, screenErr] = await Promise.all([
    a.answersKept ? Promise.resolve(null) : a.writes.answers(id),
    a.writes.screen(id),
  ]);
  const answersKept = a.answersKept || !answersErr || alreadyKept(answersErr);
  if (!answersKept) return { ok: false, id, answersKept, stop: { stage: "answers", message: answersErr! } };
  if (screenErr) return { ok: false, id, answersKept, stop: { stage: "screen", message: screenErr } };
  // the aim, last and alone: nothing is locked until it is in
  const aimErr = await a.writes.aim(id);
  if (aimErr) return { ok: false, id, answersKept, stop: { stage: "aim", message: aimErr } };
  // what can cost a line and never the start, sent now and not waited for
  const notes = Promise.all((a.writes.afterwards ?? []).map((w) => w().catch(() => "it could not be kept."))).then((xs) => xs.filter((x): x is string => !!x));
  return { ok: true, id, answersKept: true, notes };
}

/** What the page says when Start stopped, by where it stopped. `apiWords` words a refusal of the function's start. */
export function stopWords(stop: StartStop, apiWords: (e: ApiError, detail: string) => string): string {
  switch (stop.stage) {
    case "start": return apiWords(stop.error, stop.detail);
    case "answers": return `Your answers could not be kept, so the horizon has not started. Press Start again. (${stop.message})`;
    case "screen": return `Your health answers could not be kept, so the horizon has not started. Press Start again. (${stop.message})`;
    case "aim": return `The horizon could not be started. Press Start again. (${stop.message})`;
  }
}

/**
 * The horizon just started, as the page draws it at once: what the function was asked for, with the aim, as the
 * horizons read will hand it back. Its targets' ids are not known yet (only the Final step uses them, and it is weeks
 * away); the read behind it brings the real row and takes this one's place.
 */
export function startedHorizon(a: { id: string; userId: string; payload: StartPayload; aim: Aim; now?: Date }): HorizonFull {
  const at = (a.now ?? new Date()).toISOString();
  const p = a.payload;
  const targets: TargetRow[] = p.targets.map((t, i) => ({
    id: `${PENDING_TARGET}${i}`, horizon_id: a.id, user_id: a.userId, marker: t.marker, label: t.label, unit: t.unit,
    start_value: t.start_value, start_on: t.start_on, target_value: t.target_value, cadence: t.cadence, created_at: at,
    mode: null, low_value: null, method: null, end_value: null, end_on: null,
  }));
  return {
    id: a.id, user_id: a.userId, person_id: p.person_id, title: p.title, kind: p.kind, months: p.months,
    starts_on: p.starts_on, ends_on: p.ends_on, checkin_monday: p.checkin_monday, checkin_month: p.checkin_month,
    send_to_coach: p.send_to_coach, closed_at: null, created_at: at, timezone: p.timezone ?? null,
    email_checkin: p.email_checkin ?? false, programme: null, pauses: null, ends_on_set: null, checkin_midweek: null,
    aim: a.aim, targets, plan: null, checkins: [],
  };
}
/** A target id the page made up while the real one is on its way: nothing is written to a target that carries it. */
export const PENDING_TARGET = "pending-";

/** The horizons with the one just started in its place (any copy of it replaced), in the read's own order: by date. */
export function withStarted(list: HorizonFull[] | null | undefined, h: HorizonFull): HorizonFull[] {
  return [...(list ?? []).filter((x) => x.id !== h.id), h].sort((x, y) => (x.ends_on < y.ends_on ? -1 : x.ends_on > y.ends_on ? 1 : 0));
}
