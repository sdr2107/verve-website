/**
 * The Horizon page in five steps (the founder, 28 November 2026; horizon/fiveSteps.ts, horizon/pages.ts
 * HORIZON_FIVE_STEPS):
 *
 *   Questionnaire · Initial assessment · Set target · Weeks 1 to 12 · Final assessment
 *
 * One row of five. A finished step is green with a tick, the one in play is marked, one not reached is a plain
 * circle; the pressed one opens below, under its full name. At a phone's width the row is the same five as a mark
 * over one word, and nothing scrolls sideways.
 *
 * TWO VIEWS, ONE ROW.
 *   FiveSetup     no horizon yet: the first three steps are filled in, in any order, and Start is on the third.
 *                 Nothing is kept until Start. Start writes in WIRING.md's order: the horizon and its three targets
 *                 (the function), the answers and the three health questions, then the aim, last, which locks it.
 *   FiveHorizon   a horizon: its first three steps as they were set, in words and not to be changed; its weeks as
 *                 what was done beside the person's own last week (horizon/weekDone.ts), with no number to reach,
 *                 DRAWN since 5 December 2026 (./WeekGraphs.tsx, horizon/weekGraphs.ts; pages.ts
 *                 HORIZON_WEEK_GRAPHS, and the rows of words are kept here behind it);
 *                 its Final step, written once in its last week. A horizon set before this page opens here too:
 *                 its first two steps and its last say they were never asked.
 *
 * Weight, waist and hip are not headlines here (the founder: "do not want the weight, waist and hip as
 * headlines"): they appear inside the Target step and the Final step, and nowhere above them.
 *
 * Nothing on this page is worked out here. The steps and what Start needs are horizon/fiveSteps.ts; a week is
 * horizon/weekDone.ts; the activities named are horizon/ways.ts; the limit on a weight target and the word at the
 * end are horizon/bodyTargets.ts. Figures are the site's two figure styles (t-figure, t-figure-row) and no other.
 *
 * AFTER THE FIRST START (the founder, 29 November 2026). The page does not move when a step or a tab is pressed (BELOW);
 * a set-up step is ticked once it is complete AND its Next was pressed (fiveSteps.ts stepStates `passed`); three body
 * scales sit on Initial assessment, Target and Final (horizon/bodyScales.ts); the hip field on Target is filled with
 * the lowest hip that keeps the waist-to-hip ratio from rising, and says so (bodyScales.ts hipSuggestion); "This week"
 * has one line in the short first week and none in a whole one; the Monday email's switch sits under the three tabs of
 * the weeks for a member, and nowhere else (not under Final).
 *
 * THE WEEK IT IS SET IN (the founder, 29 November 2026). "This week" of a horizon set mid-week shows the whole
 * calendar week from its Monday, sessions before Start too, and says the twelve weeks begin the Monday after
 * (horizon/weekDone.ts keepWeekLine).
 *
 * A HORIZON THAT HAS STARTED OPENS ON ITS SNAPSHOT (the founder, 16 December 2026; horizon/pages.ts HORIZON_SNAPSHOT;
 * ./Snapshot.tsx). The set-up is as it was: the row of five, its first three steps filled in order. Once it has
 * started, FiveHorizon draws the aim, the day and the twelve weeks, four tabs (Snapshot, This week, Past weeks, Your
 * plan) with every card on its own, and the steps are pages opened from the sidebar, or on a phone from the foot of
 * the Snapshot. The row of five over "Weeks 1 to 12" and its three tabs are kept here behind the switch.
 */
import { useEffect, useMemo, useRef, useState } from "preact/hooks";
import type { ComponentChildren } from "preact";
import type { SupabaseClient } from "@supabase/supabase-js";
import type { PersonData } from "../derive/person.ts";
import COMMUNITY, { eatingLinkOf } from "../../data/community.ts";
import { HORIZON_EATING_LINE, SETUP_TODO_LIST } from "../horizon/pages.ts";
import { dayMonthLong, horizonFitness, latestOf, weekdayDayMonth, type Reading } from "../horizon/derive.ts";
import { AIMS, BODY_KEYS, aimOf, askOf, bodyDef, lowestWeight, type Aim, type BodyKey } from "../horizon/bodyTargets.ts";
import { LIMITS, OBSTACLE_MAX, QUESTIONS, TEXT_MAX, type Answers, type Limit } from "../horizon/questionnaire.ts";
import { SCREEN_QUESTIONS, screenOutcome, type ScreenAnswers } from "../horizon/guidePlan.ts";
import {
  NOT_ASKED, SCREEN_HELP, STATE_WORDS, STEPS, UNFINISHED_WORDS, WEEKS, answersOfDraft, bodyRows, effortLines, effortOnly, emptyDraft, endsWritten, fieldOf, finalOpen, finalWaits, lockedWords, missingOf, openStep, outcomeOf,
  pageWeekLine, setupDone, shownStep, mayOpen, stepComplete, stepItems, startOf, startPayload, startTargets, stepOf, stepStates, targetOf, targetProblem, twelveWeeksFrom, typedNumber, unfinishedStart,
  type BodyRow, type Draft, type KnownFigures, type StepKey, type StepState,
} from "../horizon/fiveSteps.ts";
import { DONE_INTENSITY, DONE_KEYS, DONE_KEYS_NARROW, DONE_LABEL, NOTHING_YET, pastDone, weekDone, type DoneKey, type DoneRow, type PastDoneWeek } from "../horizon/weekDone.ts";
import { waysFor, waysWords, type Ways } from "../horizon/ways.ts";
import { NO_SESSIONS, headLine, sessionRows, type SessionRow } from "../horizon/simple.ts";
import { STEADY_FEEL, heartSource, type Heart } from "../horizon/heartBand.ts";
import { HORIZON_HOME, HORIZON_SNAPSHOT, HORIZON_TABS, HORIZON_WEEK_GRAPHS, isTab, type HorizonStep, type HorizonTab } from "../horizon/pages.ts";
import { pastGraph, thisWeekGraph } from "../horizon/weekGraphs.ts";
import { countedLine } from "../horizon/sentDays.ts";
import { placeOf, snapshotOf } from "../horizon/snapshot.ts";
import { HORIZON_CARD, HorizonTabs, HorizonTop, SnapshotCards, StartAndFinish, StepTop } from "./Snapshot.tsx";
import { PastWeekGraphs, ThisWeekGraphs } from "./WeekGraphs.tsx";
import {
  ERROR_WORDS, forgetAccess, keepBodyDay, saveAnswers, saveEndFigure, saveScreen, setAim, startHorizon,
  type ApiError, type HorizonFull,
} from "../horizon/api.ts";
import { loadAsked } from "../horizon/fiveReady.ts";
import { loadWeekly, saveWeekly } from "../accountApi.ts";
import { WEEKLY_CHECKING, type WeeklyState } from "../account.ts";
import { clearSetup } from "../horizon/setupCards.ts";
import { bodyScales, hipSuggestion, type Figures, type Scale } from "../horizon/bodyScales.ts";
import { clearWayIn } from "./Programme.tsx";
import { runStart, startedHorizon, stopWords } from "../horizon/startNow.ts";

const browserZone = (): string | null => { try { return Intl.DateTimeFormat().resolvedOptions().timeZone || null; } catch { return null; } };

const card = "rounded-[16px] border border-border bg-card p-5";
const small = "m-0 text-[13px] leading-snug text-text-2";
const linkClass = "min-h-9 text-[13px] font-semibold text-accent-text hover:text-text";
const quietLink = "min-h-9 text-[13px] font-medium text-text-2 hover:text-text";
const primary = "inline-flex min-h-11 items-center justify-center rounded-[10px] bg-accent px-6 text-[15px] font-semibold text-canvas disabled:opacity-50";
/** A set-up step's Next (or Start) before the step is complete: there, quiet, and not yet pressable. */
const quietNext = "inline-flex min-h-11 items-center justify-center rounded-[10px] border border-border bg-alt px-6 text-[15px] font-semibold text-text-2 cursor-not-allowed";
const figureInput = "t-figure-row min-h-10 w-[104px] rounded-[10px] border border-border bg-alt px-3 text-right text-text outline-none focus:border-accent-border disabled:opacity-50";
const textInput = "w-full rounded-[10px] border border-border bg-alt px-3 py-2 text-[15px] leading-relaxed text-text outline-none focus:border-accent-border";
const choice = (on: boolean) => `min-h-10 rounded-[10px] border px-3 text-left text-[14px] ${on ? "border-accent-border bg-accent-fill font-semibold text-accent-text" : "border-border bg-alt font-medium text-text hover:border-border-strong"}`;
const head3 = "m-0 text-[15px] font-semibold text-text";

/**
 * The open step and all that follows it, in a box at least one screen tall, plus the height of a step's head and the
 * tabs of the weeks (the founder, 29 November 2026: "no jumping"). WHY THE PAGE MOVED: the steps, and the tabs of the
 * weeks, hold different amounts. Scrolled down to the row of five, pressing a step that holds less made the page
 * SHORTER than where the screen stood, so the browser pulled the whole page down to fill the screen again and the row
 * slid under the finger (measured: the row moved 28 px on the stand-in page; on a real page, by however much shorter the
 * step is). With this box there is always a screen of page below the row and below the tabs, so nothing needs pulling:
 * the screen stays exactly where it was, and after a short step the space is empty page.
 */
const BELOW = "flex min-h-[calc(100vh+8rem)] flex-col gap-4";

// ── three body scales: BMI, waist to height, waist to hip (horizon/bodyScales.ts) ──

const TONE_FILL: Record<"good" | "caution" | "concern", string> = { good: "bg-good/35", caution: "bg-caution/35", concern: "bg-concern/35" };
const across = (s: Scale, v: number) => `${(Math.min(1, Math.max(0, (v - s.min) / (s.max - s.min))) * 100).toFixed(1)}%`;
/** Today or the start, drawn as a ring beside a second mark; the target or the end, drawn filled. */
function ScaleDot({ ring }: { ring: boolean }) {
  return <span class={`inline-block h-3 w-3 shrink-0 rounded-full border-2 ${ring ? "border-text bg-card" : "border-card bg-text"}`} aria-hidden="true" />;
}
function ScaleRow({ s }: { s: Scale }) {
  const [figure, words] = s.line.split(" · ");
  const two = s.marks.length > 1;
  return (
    <div class="flex flex-col gap-1.5" data-scale={s.key}>
      <div class="flex flex-wrap items-baseline justify-between gap-x-3 gap-y-0.5">
        <span class="text-[15px] font-medium text-text">{s.name}</span>
        <span class="flex flex-wrap items-baseline justify-end gap-x-1.5 text-right"><span class="t-figure-row text-text">{figure}</span>{words ? <span class="text-[13px] text-text-2">{words}</span> : null}</span>
      </div>
      <span class="relative mt-1 block h-[6px] w-full rounded-full bg-alt" aria-hidden="true">
        {s.bands.map((b, i) => (
          <span key={i} class={`absolute top-0 h-full ${TONE_FILL[b.tone]} ${i === 0 ? "rounded-l-full" : ""} ${i === s.bands.length - 1 ? "rounded-r-full" : ""}`}
            style={{ left: across(s, b.from), width: `${(((Math.min(b.to, s.max) - Math.max(b.from, s.min)) / (s.max - s.min)) * 100).toFixed(1)}%` }} />
        ))}
        {s.marks.map((m) => <span key={m.kind} class={`absolute top-[-3px] h-3 w-3 -translate-x-1/2 rounded-full border-2 ${two && m.kind === "start" ? "border-text bg-card" : "border-card bg-text"}`} style={{ left: across(s, m.value) }} data-mark={m.kind} />)}
      </span>
      <span class="relative block h-4 text-[11px] leading-4 text-text-2" aria-hidden="true">
        {s.ticks.map((t) => <span key={t.label} class="absolute top-0 -translate-x-1/2 whitespace-nowrap" style={{ left: across(s, t.value) }}>{t.label}</span>)}
      </span>
      <p class="m-0 text-[12px] leading-snug text-text-2">{s.note}</p>
    </div>
  );
}
/** The scales a step can draw, under a title; with two marks, a key to them. Nothing where no scale can be drawn. */
function Scales({ list, title, first, then, noHeight = false }: { list: Scale[]; title: string; /** The ring's word, and the filled mark's. */ first: string; then: string; noHeight?: boolean }) {
  if (!list.length) return null;
  const two = list.some((s) => s.marks.length > 1);
  return (
    <div class="flex flex-col gap-4 border-t border-border pt-4" data-five="scales">
      <div class="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1">
        <span class={head3}>{title}</span>
        {two ? <span class="flex items-center gap-3 text-[12px] text-text-2" data-five="scale-key"><span class="flex items-center gap-1.5"><ScaleDot ring />{first}</span><span class="flex items-center gap-1.5"><ScaleDot ring={false} />{then}</span></span> : null}
      </div>
      {list.map((s) => <ScaleRow key={s.key} s={s} />)}
      {noHeight ? <p class={small} data-five="no-height">Your BMI and waist to height need your height. Add it in the Verve app, under Settings, then Profile.</p> : null}
    </div>
  );
}
const heightOf = (person: PersonData | null): number | null => (person?.profile?.height_cm != null && Number(person.profile.height_cm) > 0 ? Number(person.profile.height_cm) : null);

// ── the row of five ──

function Mark({ state }: { state: StepState }) {
  if (state === "done") return (
    <span class="grid h-7 w-7 shrink-0 place-items-center rounded-full bg-good text-canvas" aria-hidden="true">
      <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"><path d="M5 12.5l4.5 4.5L19 7.5" /></svg>
    </span>
  );
  if (state === "current") return <span class="grid h-7 w-7 shrink-0 place-items-center rounded-full border-2 border-accent bg-card" aria-hidden="true"><span class="block h-2.5 w-2.5 rounded-full bg-accent" /></span>;
  if (state === "not-asked") return <span class="block h-7 w-7 shrink-0 rounded-full border-2 border-dashed border-border-strong" aria-hidden="true" />;
  return <span class="block h-7 w-7 shrink-0 rounded-full border-2 border-border-strong" aria-hidden="true" />;
}

/** The five steps in one row: a mark over a word at a phone's width, a mark over the full name from there up. */
export function StepsRow({ states, open, onOpen, settingUp = false }: { states: Record<StepKey, StepState>; open: StepKey; onOpen: (k: StepKey) => void; /** A horizon being set up: a step ahead of the one being worked on cannot be pressed. */ settingUp?: boolean }) {
  return (
    <div class="grid w-full grid-cols-5 gap-0.5 rounded-[16px] border border-border bg-card p-1 sm:gap-1 sm:p-1.5" role="tablist" aria-label="The five steps" data-five="steps">
      {STEPS.map((s) => {
        const st = states[s.key], on = open === s.key, may = mayOpen(states, s.key, settingUp);
        return (
          <button type="button" role="tab" aria-selected={on} key={s.key} disabled={!may} aria-disabled={!may} onClick={() => { if (may) onOpen(s.key); }} data-step={s.key} data-state={st} data-may={may ? "yes" : "no"}
            class={`flex min-w-0 flex-col items-center gap-1.5 rounded-[12px] border px-0 py-2.5 text-center sm:px-0.5 ${on ? "border-accent-border bg-accent-fill" : may ? "border-transparent hover:border-border" : "cursor-default border-transparent"}`}>
            <Mark state={st} />
            <span class={`block w-full truncate text-[11px] font-semibold leading-tight tracking-tight sm:hidden ${on ? "text-accent-text" : st === "done" ? "text-good" : "text-text-2"}`}>{s.short}</span>
            <span class={`hidden w-full px-1 text-[13px] font-semibold leading-tight sm:block ${on ? "text-accent-text" : st === "done" ? "text-good" : "text-text-2"}`}>{s.title}</span>
            <span class="sr-only">{STATE_WORDS[st]}</span>
          </button>
        );
      })}
    </div>
  );
}

/** The open step: its full name, a word for where it stands, and what it holds. On a step's own page (`head`) the name is over the card, and the card opens with its first line. */
function Panel({ step, state, head, children }: { step: StepKey; state: StepState; head?: string; children: ComponentChildren }) {
  if (head != null) return (
    <section class={`${HORIZON_CARD} flex flex-col gap-4`} data-five="panel" data-panel={step}>
      <div class="flex items-baseline justify-between gap-x-3">
        <h2 class={head3}>{head}</h2>
        {state === "done" ? <span class="flex shrink-0 items-center gap-1.5 text-[13px] font-semibold text-good"><svg aria-hidden="true" width="14" height="14" viewBox="0 0 14 14"><path d="M3 7.5 L6 10.2 L11 4.4" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" /></svg>Done</span> : null}
      </div>
      {children}
    </section>
  );
  return (
    <section class={`${card} flex flex-col gap-4`} role="tabpanel" data-five="panel" data-panel={step}>
      <div class="flex flex-wrap items-baseline justify-between gap-x-3 gap-y-1">
        <h2 class="m-0 text-[18px] font-semibold text-text">{stepOf(step).title}</h2>
        {state === "done" ? <span class="text-[13px] font-semibold text-good">Done</span> : state === "not-asked" ? <span class="text-[13px] text-text-2">Not asked</span> : null}
      </div>
      {children}
    </section>
  );
}

/** The one sentence about eating, with the one fixed link when it has been set (data/community.ts). */
function EatingLine() {
  if (!HORIZON_EATING_LINE) return null;   // hidden on the Horizon page (horizon/pages.ts HORIZON_EATING_LINE)
  const link = eatingLinkOf();
  return (
    <p class={small} data-five="eating">
      {COMMUNITY.eatingLine}{link ? <>: <a href={link} target="_blank" rel="noopener noreferrer" class="font-semibold text-accent-text hover:text-text">{COMMUNITY.eatingLinkWords}</a>.</> : "."}
    </p>
  );
}

const yesNo = (v: boolean | undefined) => (v === true ? "Yes" : v === false ? "No" : "Not answered");
const cap = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);

type Fact = { label: string; /** A figure, in the site's row figure. */ figure?: string | null; /** Words: a unit after a figure, or the whole value where it is not a figure. */ words?: string | null; none: string };
/** What Verve holds of a person for the assessment: age, gender and height from the app's profile, and the fitness test. */
function profileRows(person: PersonData | null, fitness: Reading | null): Fact[] {
  const p = person?.profile ?? null;
  const age = p?.age != null && Number(p.age) > 0 ? `${Math.round(Number(p.age))}` : null;
  const sex = typeof p?.sex === "string" && p.sex.trim() ? cap(p.sex.trim().toLowerCase()) : null;
  const height = p?.height_cm != null && Number(p.height_cm) > 0 ? `${Math.round(Number(p.height_cm))}` : null;
  const app = "Not on your profile. Add it in the Verve app, under Settings, then Profile.";
  return [
    { label: "Age", figure: age, none: app },
    { label: "Gender", words: sex, none: app },
    { label: "Height", figure: height, words: height ? "cm" : null, none: app },
    { label: "Fitness test", figure: fitness ? fitness.value.toFixed(1) : null, words: fitness ? `METs, on ${dayMonthLong(fitness.on)}` : null, none: "No test on file. You take one in the Verve app. It is not needed to start." },
  ];
}
function FactRows({ rows }: { rows: Fact[] }) {
  return (
    <ul class="m-0 flex list-none flex-col divide-y divide-border p-0" data-five="facts">
      {rows.map((r) => (
        <li key={r.label} class="grid grid-cols-[104px_minmax(0,1fr)] items-baseline gap-x-4 py-2.5" data-fact={r.label}>
          <span class="text-[14px] text-text-2">{r.label}</span>
          {r.figure || r.words
            ? <span class="flex flex-wrap items-baseline gap-x-1.5">{r.figure ? <span class="t-figure-row text-text">{r.figure}</span> : null}{r.words ? <span class={r.figure ? "text-[13px] text-text-2" : "text-[15px] font-medium text-text"}>{r.words}</span> : null}</span>
            : <span class="text-[13px] leading-snug text-text-2">{r.none}</span>}
        </li>
      ))}
    </ul>
  );
}

// ── the set-up: the first three steps, and Start ──

export function FiveSetup({ sb, person, today, personId, userId, onStarted, onError, onCancel, hasOthers, onNote, waiting = false }: {
  sb: SupabaseClient; person: PersonData | null; today: string; personId: string; userId: () => Promise<string | null>;
  /** Start has finished: the horizon's id, and the horizon as Start drew it, to show at once while the page reads it again (../horizon/startNow.ts). */
  onStarted: (id: string, started?: HorizonFull) => Promise<void>; onError: (e: ApiError, retry: () => void) => boolean; onCancel: () => void; hasOthers: boolean;
  onNote?: (words: string) => void;
  /** The page is still on the copy this browser kept (horizon/kept.ts): Start waits for the server's own answer. */ waiting?: boolean;
}) {
  const [draft, setDraft] = useState<Draft>(emptyDraft);
  /** The start figures the person has typed in; an untouched field shows Verve's own figure. */
  const [touched, setTouched] = useState<Partial<Record<BodyKey, boolean>>>({});
  const known = useMemo<KnownFigures>(() => {
    const of = (k: BodyKey) => { const r = person ? latestOf(k, person, today) : null; return r && r.value > 0 ? { value: r.value, on: r.on } : null; };
    return { weight: of("weight"), waist: of("waist"), hip: of("hip") };
  }, [person, today]);
  // the draft as the rules read it: an untouched start field holds Verve's own figure
  const base = useMemo<Draft>(() => {
    const figures = { ...draft.figures };
    for (const k of BODY_KEYS) if (!touched[k]) figures[k] = known[k] ? fieldOf(k, known[k]!.value) : "";
    return { ...draft, figures };
  }, [draft, touched, known]);
  /** The targets the person has typed in; an untouched hip target holds the suggestion below. */
  const [touchedTargets, setTouchedTargets] = useState<Partial<Record<BodyKey, boolean>>>({});
  const sex = person?.profile?.sex ?? null;
  // The hip on Target (the founder, 29 November 2026): a hip that falls further than the waist raises the waist-to-hip
  // ratio. The lowest hip that keeps it from rising, from the waist target and the start's own ratio, fills the field
  // until the person types a figure of their own, and is said under it. A suggestion: nothing is refused.
  const hip = useMemo(() => {
    if (!draft.aim || askOf(draft.aim, "hip") === "hold") return null;
    return hipSuggestion({ waist0: startOf("waist", base, known, today)?.value, hip0: startOf("hip", base, known, today)?.value,
      waistTarget: typedNumber(draft.targets.waist), hipTarget: touchedTargets.hip ? typedNumber(draft.targets.hip) : null, sex });
  }, [base, known, today, draft.aim, draft.targets.waist, draft.targets.hip, touchedTargets.hip, sex]);
  const eff = useMemo<Draft>(() => (!touchedTargets.hip && hip ? { ...base, targets: { ...base.targets, hip: String(hip.floor) } } : base), [base, hip, touchedTargets.hip]);
  const heightCm = heightOf(person);
  const fitness = person ? latestOf("mets", person, today) : null;
  const missing = useMemo(() => missingOf(eff, { known, heightCm, today }), [eff, known, heightCm, today]);
  /** The set-up steps whose Next has been pressed: a step is ticked only once it is complete and gone on from. */
  const [passed, setPassed] = useState({ questions: false, start: false });
  const states = stepStates({ horizon: null, today, setup: setupDone(missing), passed });
  const [asked, setOpen] = useState<StepKey>("questions");
  const rowRef = useRef<HTMLDivElement>(null);
  // in order: a step ahead of the one being worked on is not opened, whatever was pressed before a field was emptied
  const open = shownStep(states, asked, true);
  const [busy, setBusy] = useState(false);
  const [problem, setProblem] = useState("");
  /** A horizon the function has started and Start has not finished: pressing Start again picks up where it stopped. */
  const [startedId, setStartedId] = useState<string | null>(null);
  const [answersKept, setAnswersKept] = useState(false);
  // "Your week", the Monday email: offered here only while it is off, and unticked until the person ticks it (21 December 2026, as in QuickSetup.tsx)
  const [weekly, setWeekly] = useState<WeeklyState | null>(null);
  const [emailMe, setEmailMe] = useState(false);
  useEffect(() => { let live = true; void userId().then((uid) => (uid ? loadWeekly(sb, uid) : null)).then((w) => { if (live) setWeekly(w); }).catch(() => { /* the line is not offered */ }); return () => { live = false; }; }, []);
  const offersEmail = weekly?.state === "off";

  const set = (patch: Partial<Draft>) => setDraft((d) => ({ ...d, ...patch }));
  const days = twelveWeeksFrom(today);
  const starts = Object.fromEntries(BODY_KEYS.map((k) => [k, startOf(k, eff, known, today)])) as Record<BodyKey, ReturnType<typeof startOf>>;
  const lines = effortLines(eff.screen, eff.limits);
  const locked = !!startedId;      // the horizon exists: what it was started with is no longer typed over

  async function start() {
    if (busy || waiting) return;
    const targets = startTargets(eff, known, today), answers = answersOfDraft(eff), aim = eff.aim;
    if (!targets || !answers || !aim || !outcomeOf(eff.screen) || missing.length) return;
    setBusy(true); setProblem("");
    const uid = await userId();
    if (!uid) { setBusy(false); setProblem("Sign in again to continue."); return; }
    // three waits, the aim alone and last, then the Weeks step drawn at once (../horizon/startNow.ts)
    const payload = startPayload({ personId, today, aim, targets, timezone: browserZone() });
    const typed = Object.fromEntries(BODY_KEYS.filter((k) => starts[k]?.typed).map((k) => [k === "weight" ? "weight_kg" : k === "waist" ? "waist_cm" : "hip_cm", starts[k]!.value])) as { weight_kg?: number; waist_cm?: number; hip_cm?: number };
    const afterwards: (() => Promise<string | null>)[] = [];
    if (Object.keys(typed).length) afterwards.push(async () => ((await keepBodyDay(sb, { user_id: uid, person_id: personId, measured_on: today, ...typed })) ? "the figures you typed were not added to your page. Your horizon has them." : null));
    if (offersEmail && emailMe) afterwards.push(async () => ((await saveWeekly(sb, uid, true, browserZone())).state !== "on" ? "the Monday email was not switched on. Settings has the switch." : null));
    const out = await runStart({ startedId, answersKept, writes: {
      start: () => startHorizon(sb, payload),
      answers: (id) => saveAnswers(sb, id, uid, answers),
      screen: (id) => saveScreen(sb, id, uid, eff.screen as ScreenAnswers),
      aim: (id) => setAim(sb, id, aim),
      afterwards,
    } });
    if (!out.ok) {
      if (out.id) setStartedId(out.id);
      setAnswersKept(out.answersKept);
      setBusy(false);
      const stop = out.stop;
      if (stop.stage === "start" && onError(stop.error, () => void start())) return;
      setProblem(stopWords(stop, (e, detail) => (detail ? `${ERROR_WORDS[e]} ${detail}` : ERROR_WORDS[e])));
      return;
    }
    setStartedId(out.id); setAnswersKept(true);
    forgetAccess(); clearWayIn(); clearSetup();
    void out.notes.then((notes) => { if (notes.length) onNote?.(`Your horizon has started. One part was not kept: ${notes[0]}`); });
    await onStarted(out.id, startedHorizon({ id: out.id, userId: uid, payload, aim }));
    setBusy(false);
  }

  /**
   * Next, at the foot of a step: the step is now ticked, and the next one opens. Pressed at the foot of a long step, the
   * row of five is above the screen; the page is brought back to the row, so the new step is read from its top. This is
   * the one press that moves the page, and only when the row is out of sight.
   */
  const goNext = (from: "questions" | "start", to: StepKey) => {
    setPassed((p) => ({ ...p, [from]: true }));
    setOpen(to);
    // after the new step is drawn (a timer, not a frame: a frame waits while the tab is in the background)
    setTimeout(() => {
      const r = rowRef.current?.getBoundingClientRect();
      if (r && r.top < 0) { try { window.scrollTo({ top: window.scrollY + r.top - 16 }); } catch { /* the page stays where it is */ } }
    }, 0);
  };
  const next = (from: "questions" | "start", to: StepKey, words: string) => {
    const ready = stepComplete(missing, from);
    return (
      <div class="flex flex-wrap items-center gap-x-4 gap-y-2 border-t border-border pt-4">
        <button type="button" disabled={!ready} aria-disabled={!ready} onClick={() => { if (ready) goNext(from, to); }} class={ready ? primary : quietNext} data-five="next" data-ready={ready ? "yes" : "no"}>{words}</button>
        {ready || !SETUP_TODO_LIST ? null : <span class="text-[13px] text-text-2" data-five="next-waits">Complete this step to go on.</span>}
      </div>
    );
  };
  const stepMissing = (s: "questions" | "start") => missing.filter((m) => m.step === s);

  return (
    <div class="flex max-w-[760px] flex-col gap-4" data-five="setup">
      <div class="flex flex-col gap-1">
        <h1 class="m-0 text-[20px] font-semibold text-text">Your {WEEKS} weeks</h1>
        <p class={small}>Three steps to set it up. Nothing is kept until you press Start.</p>
      </div>
      <div ref={rowRef}><StepsRow states={states} open={open} onOpen={setOpen} settingUp /></div>

      <div class={BELOW} data-five="below">
      {open === "questions" ? (
        <Panel step="questions" state={states.questions}>
          <p class={small} data-five="who-reads">{WHO_READS}</p>
          <label class="flex flex-col gap-1.5">
            <span class={head3}>{QUESTIONS.health_now}</span>
            <textarea rows={3} maxLength={TEXT_MAX} disabled={locked} value={draft.health_now} onInput={(e) => set({ health_now: (e.currentTarget as HTMLTextAreaElement).value })} class={textInput} data-five-answer="health_now" />
          </label>
          <label class="flex flex-col gap-1.5">
            <span class={head3}>{QUESTIONS.health_wanted}</span>
            <textarea rows={3} maxLength={TEXT_MAX} disabled={locked} value={draft.health_wanted} onInput={(e) => set({ health_wanted: (e.currentTarget as HTMLTextAreaElement).value })} class={textInput} data-five-answer="health_wanted" />
          </label>
          <div class="flex flex-col gap-1.5">
            <span class={head3}>{QUESTIONS.obstacles}</span>
            {draft.obstacles.map((o, i) => (
              <label key={i} class="grid grid-cols-[20px_minmax(0,1fr)] items-center gap-x-2">
                <span class="text-[13px] text-text-2">{i + 1}</span>
                <input type="text" maxLength={OBSTACLE_MAX} disabled={locked} value={o} aria-label={`Obstacle ${i + 1}`}
                  onInput={(e) => { const v = (e.currentTarget as HTMLInputElement).value; set({ obstacles: draft.obstacles.map((x, j) => (j === i ? v : x)) }); }} class={`${textInput} min-h-10`} data-five-answer={`obstacle-${i + 1}`} />
              </label>
            ))}
          </div>
          <div class="flex flex-col gap-2">
            <span class={head3}>{QUESTIONS.limits}</span>
            <div class="flex flex-col gap-2" role="radiogroup" aria-label={QUESTIONS.limits}>
              {LIMITS.map((l) => (
                <button type="button" key={l.key} role="radio" aria-checked={draft.limits === l.key} disabled={locked} onClick={() => set({ limits: l.key as Limit })} class={`${choice(draft.limits === l.key)} py-2`} data-five-limit={l.key}>{l.label}</button>
              ))}
            </div>
          </div>
          <div class="flex flex-col gap-1 border-t border-border pt-4">
            <span class={head3}>Three questions about your health</span>
            <ul class="m-0 flex list-none flex-col divide-y divide-border p-0">
              {SCREEN_QUESTIONS.map((q) => (
                <li key={q.key} class="grid grid-cols-1 items-center gap-x-4 gap-y-2 py-3 sm:grid-cols-[minmax(0,1fr)_auto]" data-five-screen={q.key}>
                  <span class="text-[15px] leading-snug text-text">{q.text}</span>
                  <span class="flex gap-2" role="radiogroup" aria-label={q.text}>
                    {([["Yes", true], ["No", false]] as const).map(([word, v]) => (
                      <button type="button" key={word} role="radio" aria-checked={draft.screen[q.key] === v} disabled={locked} onClick={() => set({ screen: { ...draft.screen, [q.key]: v } })}
                        class={`${choice(draft.screen[q.key] === v)} min-w-[56px] text-center`} data-five-screen-answer={word.toLowerCase()}>{word}</button>
                    ))}
                  </span>
                  {SCREEN_HELP[q.key] ? <span class="text-[12px] leading-snug text-text-2 sm:col-span-2">{SCREEN_HELP[q.key]}</span> : null}
                </li>
              ))}
            </ul>
            {lines.map((l) => <p key={l} class={small} data-five="effort-line">{l}</p>)}
          </div>
          {SETUP_TODO_LIST && stepMissing("questions").length ? <Needed list={stepMissing("questions").map((m) => m.words)} /> : null}
          {next("questions", "start", "Next: Initial assessment")}
        </Panel>
      ) : null}

      {open === "start" ? (
        <Panel step="start" state={states.start}>
          <p class={small}>Where you start. Verve fills in what it already has. Type over a figure if today's is different.</p>
          <ul class="m-0 flex list-none flex-col divide-y divide-border p-0" data-five="start-figures">
            {BODY_KEYS.map((k) => {
              const def = bodyDef(k), kn = known[k], value = touched[k] ? draft.figures[k] : kn ? fieldOf(k, kn.value) : "";
              const s = starts[k];
              return (
                <li key={k} class="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-x-4 gap-y-1 py-3" data-five-figure={k}>
                  <label for={`five-start-${k}`} class="flex min-w-0 flex-col">
                    <span class="text-[15px] font-medium text-text">{def.label}</span>
                    <span class="text-[12px] leading-snug text-text-2">{s && !s.typed && kn ? `From your page, ${dayMonthLong(kn.on)}` : s?.typed ? "Typed today" : value.trim() ? "Type a figure, such as 88" : cap(def.how)}</span>
                  </label>
                  <span class="flex items-baseline gap-2">
                    <input id={`five-start-${k}`} type="text" inputMode="decimal" autocomplete="off" disabled={locked} value={value}
                      onInput={(e) => { const v = (e.currentTarget as HTMLInputElement).value; setTouched((t) => ({ ...t, [k]: true })); set({ figures: { ...draft.figures, [k]: v } }); }} class={figureInput} />
                    <span class="w-6 text-[13px] text-text-2">{def.unit}</span>
                  </span>
                </li>
              );
            })}
          </ul>
          <FactRows rows={profileRows(person, fitness)} />
          <Scales list={bodyScales({ start: figuresOf((k) => starts[k]?.value), heightCm, sex })} title="Where you are today" first="Today" then="" noHeight={!heightCm} />
          {SETUP_TODO_LIST && stepMissing("start").length ? <Needed list={stepMissing("start").map((m) => m.words)} /> : null}
          {next("start", "target", "Next: Set target")}
        </Panel>
      ) : null}

      {open === "target" ? (
        <Panel step="target" state={states.target}>
          <div class="flex flex-col gap-2">
            <span class={head3}>Your aim</span>
            <div class="flex flex-col gap-2 sm:flex-row" role="radiogroup" aria-label="Your aim">
              {AIMS.map((a) => (
                <button type="button" key={a.key} role="radio" aria-checked={draft.aim === a.key} disabled={locked} onClick={() => set({ aim: a.key as Aim })} class={`${choice(draft.aim === a.key)} py-2 sm:flex-1`} data-five-aim={a.key}>{a.title}</button>
              ))}
            </div>
            {draft.aim ? <p class={small} data-five="aim-line">{AIM_LINE[draft.aim]}</p> : <p class={small}>It says which way your three figures should move. It sets no weekly amount.</p>}
          </div>
          {draft.aim ? (
            <ul class="m-0 flex list-none flex-col divide-y divide-border p-0" data-five="targets">
              {BODY_KEYS.map((k) => {
                const def = bodyDef(k), s = starts[k], held = askOf(draft.aim!, k) === "hold";
                const problem = s ? targetProblem(k, eff, s.value, heightCm) : null;
                const limit = k === "weight" && s && !held ? lowestWeight({ startKg: s.value, weeks: WEEKS, heightCm }) : null;
                return (
                  <li key={k} class="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-x-4 gap-y-1 py-3" data-five-target={k}>
                    <label for={`five-target-${k}`} class="flex min-w-0 flex-col">
                      <span class="text-[15px] font-medium text-text">{def.label}</span>
                      <span class="text-[12px] leading-snug text-text-2">{s ? <>Start <span class="t-figure-row text-text-2">{fieldOf(k, s.value)}</span> {def.unit}</> : `Add your ${def.label.toLowerCase()} in the step before`}</span>
                    </label>
                    {held
                      ? <span class="flex items-baseline gap-2 text-right" data-five-held><span class="text-[13px] text-text-2">Held at</span><span class="t-figure-row text-text">{s ? fieldOf(k, s.value) : ""}</span><span class="w-6 text-[13px] text-text-2">{s ? def.unit : ""}</span></span>
                      : <span class="flex items-baseline gap-2">
                          <input id={`five-target-${k}`} type="text" inputMode="decimal" autocomplete="off" disabled={locked || !s} value={eff.targets[k]} aria-label={`${def.label} target`}
                            onInput={(e) => { const v = (e.currentTarget as HTMLInputElement).value; setTouchedTargets((t) => ({ ...t, [k]: true })); set({ targets: { ...draft.targets, [k]: v } }); }} class={figureInput} />
                          <span class="w-6 text-[13px] text-text-2">{def.unit}</span>
                        </span>}
                    {problem ? <span class="col-span-2 text-[13px] leading-snug text-text" data-five="refusal">{problem}</span>
                      : limit?.ok && askOf(draft.aim!, k) === "lower" ? <span class="col-span-2 text-[12px] leading-snug text-text-2" data-five="limit">The lowest Verve will set is <span class="t-figure-row text-text-2">{limit.lowest.toFixed(1)}</span> kg.</span>
                      : k === "hip" && hip ? <span class="col-span-2 flex flex-col gap-1" data-five="hip-lines">{hip.words.map((w) => <span key={w} class={`text-[12px] leading-snug ${hip.raises && w === hip.words[0] ? "text-text" : "text-text-2"}`} data-five-hip={hip.raises && w === hip.words[0] ? "raises" : w.startsWith("Your waist") ? "waist" : "floor"}>{w}</span>)}</span>
                      : k !== "weight" && !held ? <span class="col-span-2 text-[12px] leading-snug text-text-2">Your own figure.</span> : null}
                  </li>
                );
              })}
            </ul>
          ) : null}
          {draft.aim ? <Scales list={bodyScales({ start: figuresOf((k) => starts[k]?.value), then: figuresOf((k) => targetOf(k, eff, starts[k]?.value ?? null)), thenKind: "target", heightCm, sex })} title="Today and your targets" first="Today" then="Target" noHeight={!heightCm} /> : null}
          {draft.aim ? <WeekShows /> : null}
          <p class={small} data-five="dates">Starts today, {dayMonthLong(days.starts_on)}. Week 1 begins on {weekdayDayMonth(days.firstMonday)}, and week {WEEKS} ends on {weekdayDayMonth(days.ends_on)}.</p>
          <p class={small}>This is not medical advice.</p>
          {offersEmail ? (
            <label class="flex cursor-pointer items-start gap-3 border-t border-border pt-4" data-five="email">
              <input type="checkbox" checked={emailMe} onChange={(e) => setEmailMe((e.currentTarget as HTMLInputElement).checked)} class="mt-0.5 h-5 w-5 shrink-0 accent-accent" />
              <span class="flex min-w-0 flex-col">
                <span class="text-[15px] font-medium text-text">Email me my week on Mondays</span>
                <span class="text-[12px] leading-snug text-text-2">One email a week. One click in any email turns it off.</span>
              </span>
            </label>
          ) : null}
          <div class="flex flex-col gap-3 border-t border-border pt-4">
            {SETUP_TODO_LIST && missing.length ? (
              <div class="flex flex-col gap-1.5" data-five="missing">
                <span class="text-[14px] font-semibold text-text">Before you can start</span>
                <ul class="m-0 flex list-none flex-col gap-1 p-0">
                  {missing.map((m) => (
                    <li key={`${m.step}-${m.words}`} class="flex flex-wrap items-baseline gap-x-2 text-[13px] leading-snug text-text-2">
                      <span>{m.words}</span>
                      {m.step !== "target" ? <button type="button" onClick={() => setOpen(m.step)} class="text-[13px] font-semibold text-accent-text hover:text-text">{stepOf(m.step).title}</button> : null}
                    </li>
                  ))}
                </ul>
              </div>
            ) : (
              <p class={small} data-five="start-warning">Once you press Start, your answers, your aim and your targets cannot be changed.</p>
            )}
            {/* Start ends the Target step as Next ends the two before it: the main button once nothing is missing */}
            <div class="flex flex-wrap items-center gap-x-4 gap-y-2">
              <button type="button" onClick={() => { if (!missing.length) void start(); }} disabled={busy || waiting || missing.length > 0} aria-disabled={busy || waiting || missing.length > 0}
                class={missing.length ? quietNext : primary} data-five="start-button" data-ready={missing.length ? "no" : "yes"} data-waiting={waiting ? "yes" : "no"}>{busy ? "Starting…" : "Start"}</button>
              {waiting && !problem && !missing.length ? <span class="text-[13px] text-text-2">Checking your horizons…</span> : null}
            </div>
            {problem ? <p class="m-0 text-[13px] leading-snug text-text" data-five="problem">{problem}</p> : null}
          </div>
        </Panel>
      ) : null}

      {open === "weeks" ? <Panel step="weeks" state={states.weeks}><p class={small} data-five="ahead">Your {WEEKS} weeks begin when you press Start. Each week shows what you did, beside your own week before.</p></Panel> : null}
      {open === "final" ? <Panel step="final" state={states.final}><p class={small} data-five="ahead">In your last week you measure your weight, waist and hip again, and see where each ended.</p></Panel> : null}

      <EatingLine />
      {hasOthers ? <div class="flex flex-wrap items-center gap-x-5 gap-y-1"><button type="button" onClick={() => { clearSetup(); onCancel(); }} class={quietLink} data-five-link="cancel">Cancel</button></div> : null}
      </div>
    </div>
  );
}

/** Weight, waist and hip as the scales read them, from one figure each. */
const figuresOf = (f: (k: BodyKey) => number | null | undefined): Figures => ({ weight: f("weight") ?? null, waist: f("waist") ?? null, hip: f("hip") ?? null });

/**
 * Who reads the questionnaire (the founder, 29 November 2026: "we should have access to the questionanire of the user in
 * horizon"). Said before the person types, and beside the answers once kept. The team reads them through one function
 * the database keeps for team accounts (METTracker supabase/migrations/20261129_team_reads_horizon_answers.sql).
 */
export const WHO_READS = "In your own words. Your answers are read by you and by the Verve team that runs the programme, and by nobody else.";
export const WHO_READS_AFTER = "Read by you and by the Verve team that runs the programme, and by nobody else.";

/** What an aim asks of the three figures, in one line. */
const AIM_LINE: Record<Aim, string> = {
  lose: "Your weight target is lower than where you start. Your waist and hip targets are your own.",
  build: "All three targets are your own figures.",
  maintain: "All three are held where they start.",
};

function Needed({ list }: { list: string[] }) {
  return (
    <div class="flex flex-col gap-1" data-five="needed">
      <span class="text-[13px] font-semibold text-text">Still to fill in here</span>
      <ul class="m-0 flex list-none flex-col gap-0.5 p-0">{list.map((w) => <li key={w} class="text-[13px] leading-snug text-text-2">{w}</li>)}</ul>
    </div>
  );
}

// ── a horizon: the five steps of one that exists ──

/** A week's sessions: the day, the activity, its minutes, and what it counted as. */
function Sessions({ rows, none }: { rows: SessionRow[]; none: string }) {
  if (!rows.length) return <p class="m-0 text-[14px] text-text-2" data-five="no-sessions">{none}</p>;
  return (
    <ul class="m-0 flex list-none flex-col p-0" data-five="sessions">
      {rows.map((s, i) => (
        <li key={`${s.date}-${i}`} class={`grid grid-cols-[40px_minmax(0,1fr)_auto] items-baseline gap-x-3 gap-y-0.5 py-2 sm:grid-cols-[40px_minmax(0,1fr)_72px_150px] ${i ? "border-t border-border" : ""}`}>
          <span class="text-[13px] text-text-2">{s.day}</span>
          <span class="min-w-0 truncate text-[15px] text-text">{s.name}</span>
          <span class="whitespace-nowrap text-right text-[14px] text-text">{s.minutes}</span>
          <span class="col-span-2 col-start-2 text-[13px] text-text-2 sm:col-span-1 sm:col-start-auto sm:text-right">{s.counted}</span>
        </li>
      ))}
    </ul>
  );
}

/**
 * What each week shows, on the Target step (the founder, 30 November 2026: "label Z2 as moderate intensity and Z3-5 as
 * vigorous intensity in the horizon - show in the set target page"). Names and words only: no number to reach.
 */
const WEEK_SHOWS: Record<DoneKey, string> = {
  steps: "In total, and a day", zone1: DONE_INTENSITY.zone1!, zone2: DONE_INTENSITY.zone2!, zone3: DONE_INTENSITY.zone3!, strength: "Sessions and minutes", dose: "MET-minutes",
};
function WeekShows() {
  return (
    <div class="flex flex-col gap-2 border-t border-border pt-4" data-five="week-shows">
      <span class={head3}>Each week shows</span>
      <ul class="m-0 flex list-none flex-col p-0">
        {DONE_KEYS.map((k) => (
          <li key={k} class="grid grid-cols-[96px_minmax(0,1fr)] items-baseline gap-x-3 py-1" data-shows={k}>
            <span class="text-[14px] font-medium text-text">{DONE_LABEL[k]}</span>
            <span class="text-[13px] text-text-2">{WEEK_SHOWS[k]}</span>
          </li>
        ))}
      </ul>
      <p class={small}>Nothing to reach: each is set beside your own week before.</p>
    </div>
  );
}

/** One of the six: its name (and a zone's intensity under it), what was done on one line, and under it the line beside last week. */
function Done({ r }: { r: DoneRow }) {
  const intensity = DONE_INTENSITY[r.key];
  return (
    <li class="grid grid-cols-[minmax(0,1fr)_auto] items-baseline gap-x-4 py-3" data-done={r.key}>
      <span class="flex min-w-0 flex-col">
        <span class="text-[15px] font-medium text-text">{r.label}</span>
        {intensity ? <span class="text-[12px] leading-snug text-text-2" data-intensity>{intensity}</span> : null}
      </span>
      <span class="flex min-w-0 flex-col items-end text-right">
        <span class="flex items-baseline gap-x-1.5 whitespace-nowrap">
          {r.figure ? <span class="t-figure-row text-text">{r.figure}</span> : <span class="text-[13px] text-text-2">{NOTHING_YET}</span>}
          {r.unit ? <span class="text-[13px] text-text-2">{r.unit}</span> : null}
          {r.extra ? <span class="text-[13px] text-text-2">· {r.extra}</span> : null}
        </span>
        {r.compare ? <span class="text-[13px] leading-snug text-text-2" data-compare>{r.compare}</span> : null}
      </span>
    </li>
  );
}

/** "Ways to do your zone 2": a few names for this person, where the band came from, and what decides on the day. */
function WaysBlock({ ways, lines, card: own = false }: { ways: Ways; lines: string[]; /** A card of its own on the page, and not a box inside one. */ card?: boolean }) {
  const w = waysWords(ways);
  const notes = ways.state === "list" ? [...w.notes, ...lines] : w.notes;
  return (
    <div class={`flex flex-col gap-2 border border-border p-4 ${own ? "rounded-[16px] bg-card sm:px-5" : "rounded-[12px] bg-alt"}`} data-five="ways" data-ways={ways.state}>
      <span class="text-[14px] font-semibold text-text">Ways to do your zone 2</span>
      <p class={small}>{w.lead}</p>
      {w.names.length ? <ul class="m-0 flex list-none flex-wrap gap-2 p-0" data-five="way-names">{w.names.map((n) => <li key={n} class="rounded-full border border-border bg-card px-3 py-1 text-[13px] font-medium text-text">{n}</li>)}</ul> : null}
      {notes.map((n) => <p key={n} class={small}>{n}</p>)}
    </div>
  );
}

const PAST_SHORT: Record<DoneKey, string> = { steps: "Steps", zone1: "Zone 1", zone2: "Zone 2", zone3: "Zone 3–5", strength: "Strength", dose: "Dose" };
/** A finished week: its number and days and the six figures (three at a phone's width, all six once pressed). Pressing it opens its sessions. */
function PastRow({ w, open, onToggle }: { w: PastDoneWeek; open: boolean; onToggle: () => void }) {
  return (
    <li data-week={w.week} class="border-t border-border first:border-t-0">
      <button type="button" onClick={onToggle} aria-expanded={open} class="grid w-full grid-cols-1 gap-y-2 py-3 text-left sm:grid-cols-[132px_minmax(0,1fr)] sm:gap-x-4">
        <span class="flex min-w-0 items-baseline justify-between gap-3 sm:flex-col sm:justify-start sm:gap-0">
          <span class="text-[15px] font-medium text-text">Week {w.week}</span>
          <span class="text-[12px] text-text-2">{w.dates}</span>
        </span>
        <span class="grid grid-cols-3 gap-x-3 gap-y-2 sm:grid-cols-6">
          {w.cells.map((c) => (
            <span key={c.key} data-cell={c.key} class={`min-w-0 flex-col ${DONE_KEYS_NARROW.includes(c.key) || open ? "flex" : "hidden sm:flex"}`}>
              <span class="text-[12px] text-text-2">{PAST_SHORT[c.key]}</span>
              {c.text ? <span class="flex flex-wrap items-baseline gap-x-1"><span class="t-figure-row text-text">{c.text}</span>{c.extra ? <span class="whitespace-nowrap text-[12px] text-text-2">{c.extra}</span> : null}</span>
                : <span class="text-[13px] text-text-2">None</span>}
            </span>
          ))}
        </span>
      </button>
      {open ? <div class="pb-3 sm:pl-[148px]" data-week-sessions><Sessions rows={w.sessions} none="No session was logged that week." /></div> : null}
    </li>
  );
}

/** The three figures of a horizon as a short table: where each started and its target; the end beside them once the Final step may show it. */
function BodyTable({ rows, end }: { rows: BodyRow[]; end: boolean }) {
  return (
    <ul class="m-0 flex list-none flex-col divide-y divide-border p-0" data-five="body">
      {rows.map((r) => (
        <li key={r.key} class="grid grid-cols-[minmax(0,1fr)_auto] items-baseline gap-x-4 gap-y-1 py-3" data-body={r.key}>
          <span class="text-[15px] font-medium text-text">{r.label}</span>
          <span class="flex flex-wrap items-baseline justify-end gap-x-2 text-right">
            <span class="text-[13px] text-text-2">Start</span><span class="t-figure-row text-text">{r.start ?? "–"}</span>
            <span class="text-[13px] text-text-2">{r.held ? "held at" : "target"}</span><span class="t-figure-row text-text">{r.target ?? "–"}</span>
            <span class="text-[13px] text-text-2">{r.unit}</span>
          </span>
          {end && r.end ? (
            <span class="col-span-2 flex flex-wrap items-baseline justify-end gap-x-2 text-right" data-body-end>
              <span class="text-[13px] text-text-2">Ended at</span><span class="t-figure-row text-text">{r.end}</span><span class="text-[13px] text-text-2">{r.unit}{r.endOn ? `, on ${dayMonthLong(r.endOn)}` : ""}</span>
              {r.word ? <span class="text-[13px] font-semibold text-good" data-word>{r.word}</span> : null}
            </span>
          ) : null}
        </li>
      ))}
    </ul>
  );
}

export function FiveHorizon({ sb, h, person, today, owner, self, userId, page, go, heart, reload, setNotice, kept, nothing, nav, onSettings, onSetAnother, email = null, waiting = false }: {
  sb: SupabaseClient; h: HorizonFull; person: PersonData | null; today: string;
  /** The reader owns the horizon; and is the person it is for, not only someone who looks after them. */ owner: boolean; self: boolean;
  userId: () => Promise<string | null>;
  /** The tab or the step in view, from the address, and the way to another. */ page: HorizonTab | HorizonStep; go: (p: HorizonTab | HorizonStep) => void;
  /** The zone 2 band in beats, from the person's own profile row (horizon/heartBand.ts): read by the page for the person the plan is for; null while it is being read, and for anyone else. */ heart: Heart | null;
  reload: () => Promise<void>; setNotice: (s: string) => void;
  /** The horizon is kept and no longer run: the one sentence that says so. */ kept: string | null;
  /** What "This week" says before anything has arrived. */ nothing: string;
  /** The person's horizons as chips, when they have more than one. */ nav?: ComponentChildren;
  onSettings?: () => void; onSetAnother?: () => void;
  /**
   * The Monday email's switch at the foot of the page, where Settings is not drawn (horizon/member.ts emailAtFoot):
   * the account's own state (null while it is read) and the way to change it. Null: no switch here.
   */
  email?: { weekly: WeeklyState | null; busy: boolean; onWeekly: (on: boolean) => void } | null;
  /** The page is still on the copy this browser kept: nothing that writes may be pressed. */ waiting?: boolean;
}) {
  const aim = aimOf(h);
  const states = stepStates({ horizon: h, aim, today, ends: endsWritten(h.targets) });
  const tab: HorizonTab = isTab(page) ? page : HORIZON_HOME;
  const [picked, setPicked] = useState<StepKey | null>(null);
  useEffect(() => { setPicked(null); }, [h.id]);
  // With the Snapshot a step is a page of its own, named by the address, and every tab is the weeks'. Without it: an address
  // that names a tab of the weeks ("-past", "-plan") opens the weeks on it; any other opens the step in play.
  const open: StepKey = HORIZON_SNAPSHOT ? (isTab(page) ? "weeks" : page) : picked ?? (tab !== "now" ? "weeks" : openStep(states));
  // A step is a page: it opens at its top, with its name read out first. A tab changes in place and nothing moves (BELOW).
  const top = useRef<HTMLDivElement>(null), pageHead = useRef<HTMLHeadingElement>(null), before = useRef(page);
  useEffect(() => {
    const was = before.current; before.current = page;
    if (was === page || (isTab(was) && isTab(page))) return;
    try {
      if ((top.current?.getBoundingClientRect().top ?? 0) < 0) top.current?.scrollIntoView({ block: "start" });
      // back on the Snapshot the press that did it is gone with the step's page: the keyboard goes to the heading, unless it is still somewhere
      if (!isTab(page) || document.activeElement === document.body || !document.activeElement) pageHead.current?.focus({ preventScroll: true });
    } catch { /* an old browser: the page stays where it is */ }
  }, [page]);

  // The four answers and the three health questions: the person's alone, read once for the horizon. Until both have
  // answered, and whenever a horizon that has them cannot be read, no activity is named (horizon/ways.ts).
  const [answers, setAnswers] = useState<Answers | null>(null);
  const [screen, setScreen] = useState<ScreenAnswers | null>(null);
  const [asked, setAsked] = useState(false);
  /** Both reads came back (horizon/fiveReady.ts loadAsked): "none on file" is then an answer, and not a read that failed. */
  const [readOk, setReadOk] = useState(false);
  useEffect(() => {
    let live = true;
    setAsked(false); setReadOk(false); setAnswers(null); setScreen(null);
    if (!owner) { setAsked(true); return; }
    void loadAsked(sb, h.id).then((got) => {
      if (!live) return;
      setAnswers(got.answers); setScreen(got.screen); setReadOk(got.read); setAsked(true);
    });
    return () => { live = false; };
  }, [h.id, owner]);
  const fitness = person ? horizonFitness(person, h.targets, today) : null;
  const outcome = screen ? screenOutcome(screen) : null;
  const lines = effortLines(screen, answers?.limits ?? null);
  // under the names of activities: what is said about effort, and not again what was left out
  const effort = effortOnly(screen, answers?.limits ?? null);
  // Nothing is named unless the answers were read. A horizon set on this page HAS both: without them in hand, nothing
  // is named. One set before it may have none, and that is an answer only when the read itself came back.
  const read = readOk && (!aim || (!!answers && !!screen));
  // Named for the horizon's owner alone: the answers that rule a name out are theirs, and nobody else is given them.
  const ways = useMemo<Ways | null>(() => (asked && owner ? waysFor({ mets: fitness?.value ?? null, limit: answers?.limits ?? null, outcome, read }) : null), [asked, owner, fitness?.value, answers?.limits, outcome, read]);
  const week = useMemo(() => (person && open === "weeks" && tab !== "snapshot" ? weekDone({ horizon: h, person, today }) : null), [person, h, today, open, tab]);
  const snap = useMemo(() => (person && open === "weeks" && tab === "snapshot" ? snapshotOf({ horizon: h, person, today, you: owner }) : null), [person, h, today, open, tab, owner]);
  // the weeks drawn (pages.ts HORIZON_WEEK_GRAPHS): this week from weekDone's own reading of it, the past ones as strips; the list of words is read only when they are not
  const graph = useMemo(() => (HORIZON_WEEK_GRAPHS && person && week ? thisWeekGraph({ person, today, week }) : null), [person, today, week]);
  const strips = useMemo(() => (HORIZON_WEEK_GRAPHS && person && open === "weeks" && tab === "past" ? pastGraph({ horizon: h, person, today }) : null), [person, h, today, open, tab]);
  const past = useMemo(() => (!HORIZON_WEEK_GRAPHS && person && open === "weeks" && tab === "past" ? pastDone({ horizon: h, person, today }) : []), [person, h, today, open, tab]);
  const weekLine = week ? pageWeekLine(week, h.starts_on) : null;
  // "Counted up to Monday 14 December. Open Verve on your phone to add the rest.": only while the phone is more than a day behind (horizon/sentDays.ts)
  const counted = useMemo(() => (person && open === "weeks" ? countedLine(person, today, today < h.ends_on ? today : h.ends_on, owner) : null), [person, h, today, open, owner]);
  const [openWeek, setOpenWeek] = useState<number | null>(null);
  const body = bodyRows(h.targets, aim);
  // the three figures as kept, for the scales: where each started, its target, and its end once written
  const kept3 = (f: "start_value" | "target_value" | "end_value") => figuresOf((k) => { const v = h.targets.find((t) => t.marker === k)?.[f]; return v == null ? null : Number(v); });
  const heightCm = heightOf(person), sex = person?.profile?.sex ?? null;

  // ── the Final step: each figure typed now, written once ──
  const [ends, setEnds] = useState<Partial<Record<BodyKey, string>>>({});
  const [busy, setBusy] = useState(false);
  const [problem, setProblem] = useState("");
  const toWrite = body.filter((r) => !r.end && r.id && typedNumber(ends[r.key]) != null);
  async function keepEnds() {
    if (busy || waiting || !toWrite.length) return;
    setBusy(true); setProblem("");
    for (const r of toWrite) {
      const err = await saveEndFigure(sb, r.id!, typedNumber(ends[r.key])!, today);
      if (err) { setBusy(false); setProblem(`${r.label} was not kept. ${err}`); await reload(); return; }
    }
    // the same figures as the person's own body rows for today; a failure costs the row, never the end
    const uid = await userId();
    const row = Object.fromEntries(toWrite.map((r) => [r.key === "weight" ? "weight_kg" : r.key === "waist" ? "waist_cm" : "hip_cm", typedNumber(ends[r.key])!])) as { weight_kg?: number; waist_cm?: number; hip_cm?: number };
    if (uid) { const e = await keepBodyDay(sb, { user_id: uid, person_id: h.person_id, measured_on: today, ...row }); if (e) setNotice("Your figures are kept with your horizon. They were not added to your page."); }
    setEnds({}); setBusy(false);
    await reload();
  }

  const closed = !!h.closed_at;
  // What each step and each tab holds. A tab's parts are cards of their own on the page with the Snapshot (`cards`), and
  // sit in the one card of "Weeks 1 to 12" without it.
  const cards: boolean = HORIZON_SNAPSHOT;
  const planBox = cards ? "rounded-[16px] border border-border bg-card p-4 sm:px-5" : "rounded-[12px] border border-border p-4";
  const steps = (
    <>
      {open === "questions" ? (
        <Panel step="questions" state={states.questions} head={HORIZON_SNAPSHOT ? (owner ? "Your answers when you started" : "The answers at the start") : undefined}>
          {!aim ? <p class={small} data-five="not-asked">{NOT_ASKED}</p>
            : !owner ? <p class={small}>These answers are the person's own. They are not shown to anyone else.</p>
            : !asked ? <div class="h-24 rounded-[12px] bg-alt" aria-busy="true" />
            : !answers ? <p class={small} data-five="unread">Your answers could not be read just now. Open the page again to try once more.</p>
            : (
              <>
                <p class={small}>{HORIZON_SNAPSHOT ? "" : "As you answered when you started. "}{WHO_READS_AFTER}</p>
                <dl class="m-0 flex flex-col gap-4" data-five="answers">
                  <div class="flex flex-col gap-1"><dt class={head3}>{QUESTIONS.health_now}</dt><dd class={ANSWER}>{answers.health_now ?? "Left empty"}</dd></div>
                  <div class="flex flex-col gap-1"><dt class={head3}>{QUESTIONS.health_wanted}</dt><dd class={ANSWER}>{answers.health_wanted ?? "Left empty"}</dd></div>
                  <div class="flex flex-col gap-1"><dt class={head3}>{QUESTIONS.obstacles}</dt>
                    <dd class={ANSWER}>{answers.obstacles.length ? <ol class="m-0 list-decimal pl-5">{answers.obstacles.map((o) => <li key={o}>{o}</li>)}</ol> : "Left empty"}</dd></div>
                  <div class="flex flex-col gap-1"><dt class={head3}>{QUESTIONS.limits}</dt><dd class={ANSWER}>{LIMITS.find((l) => l.key === answers.limits)?.label ?? ""}</dd></div>
                </dl>
                {screen ? (
                  <ul class="m-0 flex list-none flex-col divide-y divide-border border-t border-border p-0" data-five="screen">
                    {SCREEN_QUESTIONS.map((q) => (
                      <li key={q.key} class="grid grid-cols-[minmax(0,1fr)_auto] items-baseline gap-x-4 py-2.5"><span class="text-[15px] font-semibold leading-snug text-text">{q.text}</span><span class="text-[14px] text-text-2">{yesNo(screen[q.key])}</span></li>
                    ))}
                  </ul>
                ) : null}
                {lines.map((l) => <p key={l} class={small} data-five="effort-line">{l}</p>)}
              </>
            )}
        </Panel>
      ) : null}

      {open === "start" ? (
        <Panel step="start" state={states.start} head={HORIZON_SNAPSHOT ? `Where ${owner ? "you" : "they"} started, on ${dayMonthLong(h.starts_on)}` : undefined}>
          {!aim ? <p class={small} data-five="not-asked">{NOT_ASKED}</p> : (
            <>
              {HORIZON_SNAPSHOT ? null : <p class={small}>Where you started, on {dayMonthLong(h.starts_on)}.</p>}
              <ul class="m-0 flex list-none flex-col divide-y divide-border p-0" data-five="start-figures">
                {body.map((r) => (
                  <li key={r.key} class="grid grid-cols-[104px_minmax(0,1fr)] items-baseline gap-x-4 py-2.5" data-body={r.key}>
                    <span class="text-[14px] text-text-2">{r.label}</span>
                    <span class="flex items-baseline gap-1.5"><span class="t-figure-row text-text">{r.start ?? "–"}</span><span class="text-[13px] text-text-2">{r.unit}</span></span>
                  </li>
                ))}
              </ul>
              <FactRows rows={profileRows(person, fitness)} />
              <Scales list={bodyScales({ start: kept3("start_value"), heightCm, sex })} title="Where you started" first="Start" then="" noHeight={!heightCm} />
            </>
          )}
        </Panel>
      ) : null}

      {open === "target" ? (
        <Panel step="target" state={states.target} head={HORIZON_SNAPSHOT ? (owner ? "Your aim and your targets" : "The aim and the targets") : undefined}>
          {aim ? (
            <>
              <div class="flex flex-col gap-1"><span class="text-[13px] text-text-2">Your aim</span><span class="text-[17px] font-semibold text-text" data-five="aim">{AIMS.find((a) => a.key === aim)?.title}</span></div>
              <BodyTable rows={body} end={false} />
              <Scales list={bodyScales({ start: kept3("start_value"), then: kept3("target_value"), thenKind: "target", heightCm, sex })} title="Where you started and your targets" first="Start" then="Target" noHeight={!heightCm} />
              <WeekShows />
              <p class={small} data-five="locked">{lockedWords(h)}</p>
              <p class={small}>This is not medical advice.</p>
            </>
          ) : (
            <>
              {unfinishedStart(h) ? <p class="m-0 text-[13px] leading-snug text-text" data-five="unfinished">{UNFINISHED_WORDS}</p>
                : <p class={small} data-five="older-target">This horizon was set with its own targets, before Horizon aimed at weight, waist and hip. They are kept as they were set.</p>}
              <ul class="m-0 flex list-none flex-col divide-y divide-border p-0" data-five="older-targets">
                {h.targets.map((t) => (
                  <li key={t.id} class="grid grid-cols-[minmax(0,1fr)_auto] items-baseline gap-x-4 py-2.5">
                    <span class="text-[15px] font-medium text-text">{t.label}</span>
                    <span class="flex flex-wrap items-baseline justify-end gap-x-1.5 text-right"><span class="text-[13px] text-text-2">target</span><span class="t-figure-row text-text">{Number(t.target_value).toLocaleString("en-GB")}</span><span class="text-[13px] text-text-2">{t.unit ?? ""}</span></span>
                  </li>
                ))}
              </ul>
              {!h.targets.length ? <p class={small}>It has no target on file.</p> : null}
              <p class={small}>Its weeks show what was done, beside the week before.</p>
            </>
          )}
        </Panel>
      ) : null}

      {open === "final" ? (
        <Panel step="final" state={states.final} head={HORIZON_SNAPSHOT ? "Weight, waist and hip, measured again" : undefined}>
          {!aim ? <p class={small} data-five="not-asked">{NOT_ASKED}</p>
            : !finalOpen(h, today) ? <p class={small} data-five="final-waits">{finalWaits(h)}</p>
            : (
              <>
                <p class={small}>Measure again, and type each figure. Each is kept once and cannot be changed.</p>
                <BodyTable rows={body} end={true} />
                <Scales list={bodyScales({ start: kept3("start_value"), then: kept3("end_value"), thenKind: "end", heightCm, sex })} title={body.some((r) => r.end) ? "Where you started and where you ended" : "Where you started"} first="Start" then="End" noHeight={!heightCm} />
                {owner && body.some((r) => !r.end) ? (
                  <>
                    <ul class="m-0 flex list-none flex-col divide-y divide-border border-t border-border p-0" data-five="ends">
                      {body.filter((r) => !r.end).map((r) => (
                        <li key={r.key} class="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-x-4 py-3" data-five-end={r.key}>
                          <label for={`five-end-${r.key}`} class="text-[15px] font-medium text-text">{r.label} today</label>
                          <span class="flex items-baseline gap-2">
                            <input id={`five-end-${r.key}`} type="text" inputMode="decimal" autocomplete="off" disabled={busy || waiting} value={ends[r.key] ?? ""}
                              onInput={(e) => setEnds({ ...ends, [r.key]: (e.currentTarget as HTMLInputElement).value })} class={figureInput} />
                            <span class="w-6 text-[13px] text-text-2">{r.unit}</span>
                          </span>
                        </li>
                      ))}
                    </ul>
                    {toWrite.length ? (
                      <div class="flex flex-wrap items-center gap-x-4 gap-y-2">
                        <button type="button" onClick={() => void keepEnds()} disabled={busy || waiting} class={primary} data-five="keep-ends">{busy ? "Keeping…" : toWrite.length === 1 ? "Keep this figure" : "Keep these figures"}</button>
                        {waiting ? <span class="text-[13px] text-text-2">Checking your horizons…</span> : null}
                      </div>
                    ) : null}
                  </>
                ) : null}
                {problem ? <p class="m-0 text-[13px] leading-snug text-text" data-five="problem">{problem}</p> : null}
                <p class={small}>Your fitness retest is taken in the Verve app.</p>
              </>
            )}
        </Panel>
      ) : null}
    </>
  );
  const tabs = (
    <>
      {tab === "now" ? (
        <div class="flex flex-col gap-4" data-five="now">
          {week ? (
            <>
              {/* one line in the short first week, and none in a whole one (the founder, 29 November 2026): each figure says what it is beside */}
              {weekLine ? <p class={small} data-five="week-days">{weekLine}</p> : null}
              {!week.arrived ? <p class={small} data-five="nothing">{nothing}</p> : null}
              {/* "Ways to do your zone 2" is under Your plan, and no longer here (the founder, 29 November 2026) */}
              {graph ? <ThisWeekGraphs g={graph} rows={week.rows} sub={WEEK_SHOWS} cards={cards} /> : (
                <ul class={`m-0 flex list-none flex-col divide-y divide-border ${cards ? "rounded-[16px] border border-border bg-card px-3 py-1 sm:px-5" : "p-0"}`} data-five="done">
                  {week.rows.map((r) => <Done r={r} key={r.key} />)}
                </ul>
              )}
              <div class={cards ? `${HORIZON_CARD} flex flex-col gap-2` : "flex flex-col gap-2 border-t border-border pt-4"} data-five="week-sessions">
                <span class={head3}>{owner ? "Your sessions this week" : "Sessions this week"}</span>
                <Sessions rows={person ? sessionRows(person, week.from, addDay(week.to)) : []} none={NO_SESSIONS} />
              </div>
            </>
          ) : <p class={small}>This week cannot be shown yet.</p>}
        </div>
      ) : null}

      {tab === "past" ? (
        <div class="flex flex-col gap-2" data-five="past">
          {strips && person ? (
            strips.finished.length
              ? <PastWeekGraphs g={strips} horizon={h} person={person} sub={WEEK_SHOWS} owner={owner} cards={cards} sessions={(rows) => <Sessions rows={rows} none="No session was logged that week." />} />
              : <p class={cards ? `${HORIZON_CARD} text-[13px] leading-snug text-text-2 m-0` : small} data-five="no-past">No week is finished yet. Each one is drawn here once it ends, Week 1 to Week {week?.weeks ?? WEEKS}.</p>
          ) : past.length ? (
            <>
              <p class={small}>Each finished week, as {owner ? "you did it" : "it was done"}. <span class="sm:hidden">Press a week for all six figures and its sessions.</span><span class="hidden sm:inline">Press a week for its sessions.</span></p>
              <ul class="m-0 flex list-none flex-col p-0">{past.map((w) => <PastRow key={w.week} w={w} open={openWeek === w.week} onToggle={() => setOpenWeek(openWeek === w.week ? null : w.week)} />)}</ul>
            </>
          ) : <p class={small} data-five="no-past">No week is finished yet. Each one is listed here once it ends, Week 1 to Week {week?.weeks ?? WEEKS}.</p>}
        </div>
      ) : null}

      {tab === "plan" ? (
        <div class="flex flex-col gap-4" data-five="plan">
          <div class="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div class={`${planBox} flex flex-col gap-1`} data-plan="fitness">
              <span class="text-[13px] text-text-2">{self ? "Your" : "Their"} fitness</span>
              {fitness ? <span class="flex items-baseline gap-1.5"><span class="t-figure text-text">{fitness.value.toFixed(1)}</span><span class="text-[13px] text-text-2">METs</span></span> : <span class="text-[15px] font-medium text-text">No test on file</span>}
              <span class={small}>{fitness ? `From the fitness test of ${dayMonthLong(fitness.on)}. The retest is in the Verve app.` : "A fitness test is taken in the Verve app."}</span>
            </div>
            <div class={`${planBox} flex flex-col gap-1`} data-plan="aim">
              <span class="text-[13px] text-text-2">{self ? "Your" : "Their"} aim</span>
              <span class="text-[17px] font-semibold leading-snug text-text">{aim ? AIMS.find((a) => a.key === aim)?.title : h.title}</span>
              <span class={small}>{aim ? AIM_LINE[aim] : "Set before Horizon had aims."}</span>
            </div>
          </div>
          {ways && ways.state === "doctor" ? null : (
            <div class={`${planBox} flex flex-col gap-1`} data-plan="zone2">
              <span class="text-[13px] text-text-2">Zone 2, by heart rate</span>
              {!self ? <span class={small}>The range in beats is shown to the person the plan is for.</span>
                : heart?.kind === "beats" ? <span class="flex flex-wrap items-baseline gap-x-1.5"><span class="t-figure text-text">{heart.band.low} to {heart.band.high}</span><span class="text-[13px] text-text-2">beats a minute</span></span>
                : heart?.kind === "effort" ? <span class="text-[17px] font-semibold text-text">A steady effort</span>
                : heart ? <span class="text-[15px] font-medium text-text">No range in beats yet</span>
                : <span class="block h-7 w-40 rounded-[8px] bg-alt" aria-busy="true" />}
              <span class={small}>{STEADY_FEEL}</span>
              {self && heart && heartSource(heart) ? <span class={small}>{heartSource(heart)}</span> : null}
            </div>
          )}
          {ways ? <WaysBlock ways={ways} lines={effort} card={cards} /> : null}
        </div>
      ) : null}
    </>
  );
  const links = onSettings || onSetAnother ? (
    <div class="flex flex-wrap items-center gap-x-5 gap-y-1" data-five="links">
      {onSettings ? <button type="button" onClick={onSettings} class={linkClass} data-five-link="settings">Settings</button> : null}
      {onSetAnother ? <button type="button" onClick={onSetAnother} class={quietLink} data-five-link="another">Set another horizon</button> : null}
    </div>
  ) : null;

  if (HORIZON_SNAPSHOT) {
    const place = placeOf(h, today), items = stepItems(states, place.weeks), finalWaiting = owner && states.final === "current";
    return (
      <div ref={top} class="flex max-w-[760px] flex-col gap-4" data-five="horizon" data-aim={aim ?? "none"} data-page={page}>
        {open !== "weeks" ? (
          <>
            <StepTop title={stepOf(open).title} onBack={() => go(HORIZON_HOME)} headRef={pageHead} />
            <div class={BELOW} data-five="below">{steps}</div>
          </>
        ) : (
          <>
            {nav ?? null}
            <HorizonTop headRef={pageHead} title={h.title} place={place} stopped={closed && today <= h.ends_on}>
              {kept ? <p class={small} data-five="kept">{kept}</p> : null}
              {owner && unfinishedStart(h) ? <p class="m-0 text-[13px] leading-snug text-text" data-five="unfinished">{UNFINISHED_WORDS}</p> : null}
            </HorizonTop>
            <HorizonTabs tab={tab} goTab={go} />
            <div class={BELOW} data-five="below">
              {/* where the counting stops, while the phone is more than a day behind; a week with nothing in it says so itself */}
              {counted && tab !== "plan" && !(tab === "now" && week && !week.arrived) ? <p class="m-0 text-[13px] leading-snug text-text" data-five="counted">{counted}</p> : null}
              {tab === "snapshot" ? (
                <div class="flex flex-col gap-4" data-five="snapshot">
                  {snap ? <SnapshotCards s={snap} onFinal={finalWaiting ? () => go("final") : null} again={aim && states.final === "ahead" ? `Fitness, waist and hip are measured again in week ${place.weeks}.` : null} /> : <p class={small}>The figures cannot be shown yet.</p>}
                  <StartAndFinish items={items} onOpen={go} you={owner} />
                </div>
              ) : null}
              {tabs}
              {/* the Monday email's switch, the same under every tab, and not on a step's page (the founder, 29 November 2026) */}
              {email ? <EmailFoot email={email} waiting={waiting} /> : null}
              <EatingLine />
              {links}
            </div>
          </>
        )}
      </div>
    );
  }

  return (
    <div class="flex max-w-[760px] flex-col gap-4" data-five="horizon" data-aim={aim ?? "none"}>
      {nav ?? null}
      <div class="flex flex-col gap-1" data-five="head">
        <h1 class="m-0 text-[20px] font-semibold text-text">{h.title}</h1>
        <p class={small}>{headLine(h, today)}{closed ? " · stopped" : today > h.ends_on ? " · ended" : ""}</p>
        {kept ? <p class={small} data-five="kept">{kept}</p> : null}
        {owner && unfinishedStart(h) ? <p class="m-0 text-[13px] leading-snug text-text" data-five="unfinished">{UNFINISHED_WORDS}</p> : null}
      </div>
      <StepsRow states={states} open={open} onOpen={setPicked} />

      <div class={BELOW} data-five="below">
      {steps}
      {open === "weeks" ? (
        <Panel step="weeks" state={states.weeks}>
          <div class="grid w-full grid-cols-3 gap-1 rounded-[12px] border border-border bg-alt p-1" role="tablist" aria-label="Your weeks" data-five="tabs">
            {HORIZON_TABS.map(([key, label]) => (
              <button type="button" role="tab" aria-selected={tab === key} key={key} onClick={() => go(key)} data-five-tab={key}
                class={`min-h-10 rounded-[9px] px-1 text-[14px] font-semibold ${tab === key ? "bg-card text-text shadow-sm" : "text-text-2 hover:text-text"}`}>{label}</button>
            ))}
          </div>
          {tabs}
          {/* "Email me my week on Mondays" sits under the three tabs, the same whichever is open, and only here: not
              under Final (the founder, 29 November 2026: "keep email me my monday under all three tabs as static even
              if i switch between this week, past week or your plan" and "remove from final assessment") */}
          {email ? <EmailFoot email={email} waiting={waiting} /> : null}
        </Panel>
      ) : null}

      <EatingLine />
      {links}
      </div>
    </div>
  );
}

/** An answer of the finished questionnaire: smaller and lighter than its question. */
const ANSWER = "m-0 text-[14px] leading-relaxed text-text-2";

/**
 * "Email me my week on Mondays", at the foot of the page (the founder, 29 November 2026: "if thats the only thing there
 * we can bring it out from the settings to the horizon card at the bottom"). The same switch and words as Settings
 * (views/SimpleHorizon.tsx SimpleSettings), saved the same way.
 */
function EmailFoot({ email, waiting }: { email: { weekly: WeeklyState | null; busy: boolean; onWeekly: (on: boolean) => void }; waiting: boolean }) {
  const w = email.weekly;
  return (
    <label class={`flex items-center justify-between gap-4 rounded-[16px] border border-border bg-card px-3 py-3.5 sm:px-5 ${w?.state === "unavailable" ? "" : "cursor-pointer"}`} data-five="email-foot" data-state={w?.state ?? "reading"}>
      <span class="flex min-w-0 flex-col">
        <span class="text-[15px] font-medium text-text">Email me my week on Mondays</span>
        <span class="text-[12px] leading-snug text-text-2">{w?.state === "unavailable" ? "Not switched on for this account yet." : "One email a week. One click in any email turns it off."}</span>
      </span>
      {/* until the setting is read, a word and no box: an empty box read as "off" (the founder, 29 November 2026) */}
      {w?.state === "unavailable" ? null
        : !w ? <span class="shrink-0 text-[13px] text-text-2" data-five="email-checking">{WEEKLY_CHECKING}</span>
        : <input type="checkbox" checked={w.state === "on"} disabled={email.busy || waiting} onChange={(e) => email.onWeekly((e.currentTarget as HTMLInputElement).checked)} class="h-5 w-5 shrink-0 accent-accent" />}
    </label>
  );
}

const addDay = (d: string) => { const x = new Date(d + "T00:00:00"); x.setDate(x.getDate() + 1); return x.toLocaleDateString("en-CA"); };
