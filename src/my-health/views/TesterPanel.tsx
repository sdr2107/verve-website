/**
 * A panel for test accounts: something being tried on a few named accounts before anyone else sees it.
 *
 * Its words are not in this repository. They are a row in `programme_panels` (METTracker
 * supabase/migrations/20261116_horizon_programme.sql), which only an account in `programme_testers` can read. This
 * file draws whatever that row holds, and puts a horizon's own counts into its sentences (../horizon/facts.ts). An
 * account that is not on the list, a row that is not there and a table that is not there all draw nothing.
 *
 * The row's body, every part optional:
 *   eyebrow, title, aside, lead     the head
 *   share                           the part of calls and plan weeks the panel counts as kept (0 to 1)
 *   steps[]   {small, head, text, week}      a row of small cards; one whose `week` is this week is lit
 *   rows_head, rows[] {label, value, ok, show}   lines with a count in them; `ok` and `show` name a count
 *   verdicts  {targets, weeks, not_yet, none}    one sentence, chosen by where the horizon stands
 *   notes[]                         small print
 *   cards_head, cards[] {small, head, figure, lines[]}   boxes of figures, written as the row holds them
 *   foot                            the last line
 */
import { render } from "preact";
import { useEffect, useMemo, useState } from "preact/hooks";
import type { SupabaseClient } from "@supabase/supabase-js";
import type { PersonData } from "../derive/person.ts";
import { openTargets, pacesOf, toTarget, type Target } from "../horizon/derive.ts";
import { todayStr } from "../derive/format.ts";
import { accountTeam, derived, horizons, isTeam, setViewAs, settingsOpen, testerState } from "../state.ts";
import type { AdminSection } from "../account.ts";
import { VIEW_AS, VIEW_AS_NOTE } from "../horizon/preview.ts";
import { waitingWords } from "../known.ts";
import { guidePlan, isGuideStored, type GuideStored } from "../horizon/guidePlan.ts";
import { guidePlanReady, listWeekNotes, loadPanel, type HorizonFull } from "../horizon/api.ts";
import { fill, horizonFacts, type Facts } from "../horizon/facts.ts";
import type { WeekNote } from "../horizon/programme.ts";
import { listReader } from "../list/api.ts";
import { TeamAnswers } from "./TeamAnswers.tsx";
import { TheLetter } from "./TheLetter.tsx";
import { TheList } from "./TheList.tsx";

type Step = { small?: string; head?: string; text?: string; week?: number };
type Row = { label?: string; value?: string; ok?: string; show?: string };
type Box = { small?: string; head?: string; figure?: string; lines?: string[] };
export type PanelBody = {
  eyebrow?: string; title?: string; aside?: string; lead?: string; share?: number;
  steps?: Step[]; rows_head?: string; rows?: Row[]; verdicts?: Record<string, string>; notes?: string[];
  cards_head?: string; cards?: Box[]; foot?: string;
};
const list = <T,>(x: unknown): T[] => (Array.isArray(x) ? (x as T[]) : []);
const Eyebrow = ({ children }: { children: any }) => <div class="font-mono text-[11px] font-medium text-text-3">{children}</div>;
const Quiet = ({ children }: { children: any }) => <p class="m-0 text-[12px] leading-relaxed text-text-3">{children}</p>;

/** The panel, drawn from a body and the counts that fill it. */
export function Panel({ body, facts, id }: { body: PanelBody; facts: Facts; id?: string }) {
  const say = (s: string | undefined) => fill(s ?? "", facts);
  const steps = list<Step>(body.steps), rows = list<Row>(body.rows).filter((r) => !r.show || facts[r.show] != null), boxes = list<Box>(body.cards), notes = list<string>(body.notes);
  const verdict = body.verdicts?.[String(facts.standing ?? "")];
  const mark = (name: string | undefined) => { const v = name ? facts[name] : undefined; return v === true ? "Yes" : v === false ? "Not yet" : name ? "·" : ""; };
  return (
    <section id={id} class="flex flex-col gap-4 rounded-[16px] border border-dashed border-accent-border bg-card p-5">
      <div class="flex flex-wrap items-baseline justify-between gap-3">
        <div class="flex flex-col gap-1">{body.eyebrow ? <Eyebrow>{say(body.eyebrow)}</Eyebrow> : null}{body.title ? <h2 class="m-0 text-[18px] font-semibold text-text">{say(body.title)}</h2> : null}</div>
        {body.aside ? <span class="font-mono text-[12px] font-medium text-text-2">{say(body.aside)}</span> : null}
      </div>
      {body.lead ? <p class="m-0 text-[14px] leading-relaxed text-text-2">{say(body.lead)}</p> : null}
      {steps.length > 0 && (
        <div class="grid grid-cols-1 gap-2 md:grid-cols-5">
          {steps.map((s, i) => (
            <div class={`flex flex-col gap-1 rounded-[12px] border p-3 ${s.week != null && s.week === facts.week ? "border-accent-border bg-accent-fill" : "border-border bg-alt"}`} key={i}>
              <span class="font-mono text-[10px] text-text-3">{say(s.small)}</span><span class="text-[14px] font-semibold text-text">{say(s.head)}</span><span class="text-[12px] leading-relaxed text-text-2">{say(s.text)}</span>
            </div>
          ))}
        </div>
      )}
      {rows.length > 0 && (
        <>
          {body.rows_head ? <Eyebrow>{say(body.rows_head)}</Eyebrow> : null}
          <div class="flex flex-col">
            {rows.map((r, i) => (
              <div class="grid grid-cols-[minmax(0,1.5fr)_minmax(0,1.5fr)_auto] items-baseline gap-3 border-t border-border py-2.5 first:border-t-0" key={i}>
                <span class="text-[14px] text-text">{say(r.label)}</span><span class="font-mono text-[12px] text-text-2">{say(r.value)}</span>
                <span class={`text-[13px] font-semibold ${r.ok && facts[r.ok] === false ? "text-caution" : "text-text-2"}`}>{mark(r.ok)}</span>
              </div>
            ))}
          </div>
        </>
      )}
      {verdict ? <p class="m-0 rounded-[12px] border border-border-strong bg-alt px-4 py-3 text-[14px] leading-relaxed text-text">{say(verdict)}</p> : null}
      {notes.map((n, i) => <Quiet key={i}>{say(n)}</Quiet>)}
      {boxes.length > 0 && (
        <>
          {body.cards_head ? <Eyebrow>{say(body.cards_head)}</Eyebrow> : null}
          <div class={`grid grid-cols-1 gap-3 ${boxes.length >= 3 ? "md:grid-cols-3" : "md:grid-cols-2"}`}>
            {boxes.map((b, i) => (
              <div class="flex flex-col gap-1.5 rounded-[12px] border border-border bg-alt p-4" key={i}>
                {b.small ? <span class="font-mono text-[10px] text-text-3">{say(b.small)}</span> : null}
                <span class="text-[14px] font-semibold text-text">{say(b.head)}</span>
                {b.figure ? <span class="t-figure-row font-semibold text-text">{say(b.figure)}</span> : null}
                {list<string>(b.lines).map((l, j) => <span class="text-[12px] leading-relaxed text-text-2" key={j}>{say(l)}</span>)}
              </div>
            ))}
          </div>
        </>
      )}
      {body.foot ? <Quiet>{say(body.foot)}</Quiet> : null}
    </section>
  );
}

/** A panel by its key, with no counts: for a page that is not a horizon. Draws nothing until, and unless, the row is readable. */
function Keyed({ sb, panel, facts }: { sb: SupabaseClient; panel: string; facts?: Facts }) {
  const [body, setBody] = useState<PanelBody | null>(null);
  useEffect(() => { let on = true; void loadPanel(sb, panel).then((b) => { if (on) setBody(b as PanelBody | null); }); return () => { on = false; }; }, [panel]);
  return body ? <Panel body={body} facts={facts ?? {}} id={`panel-${panel}`} /> : null;
}
export function mountTesterPanel(root: HTMLElement, deps: { supabase: SupabaseClient; panel: string }): void {
  render(<Keyed sb={deps.supabase} panel={deps.panel} />, root);
}

/**
 * A horizon's counts, as a panel's sentences are filled with them: the page's own arithmetic (../horizon/facts.ts),
 * with the week's notes read once. `share` is the part a row counts as kept; `on` is false until there is a row to fill.
 */
export function useHorizonFacts(sb: SupabaseClient, a: { h: HorizonFull | null; targets: Target[]; person: PersonData | null; today: string; guideOn: boolean; share: number | undefined; on: boolean }): Facts {
  const { h, targets, person, today, guideOn, share, on } = a;
  const [notes, setNotes] = useState<WeekNote[]>([]);
  useEffect(() => {
    let live = true;
    setNotes([]);
    if (h) void listWeekNotes(sb, h.id).then((n) => { if (live) setNotes(n); });
    return () => { live = false; };
  }, [h?.id]);
  return useMemo(() => {
    if (!on || !h || !person) return {};
    const stored: GuideStored | null = guideOn && h.plan?.author === "guide" && isGuideStored(h.plan?.guide) ? (h.plan!.guide as GuideStored) : null;
    let planWeeks: { kept: number; of: number } | null = null;
    try { if (stored) { const past = guidePlan({ horizon: h, targets, person, today, stored }).climb.filter((r) => r.state === "past" && r.done); planWeeks = { kept: past.filter((r) => !r.short.length).length, of: past.length }; } } catch { planWeeks = null; }
    return horizonFacts({ h, paces: pacesOf(targets, h, person, today), targets, notes, today, planWeeks, share });
  }, [on, share, notes, targets, person, today, h?.id, guideOn]);
}

/** The panel on a horizon: the row keyed "horizon", filled with this horizon's counts. */
export function HorizonPanel({ sb, h, targets, person, today, guideOn }: { sb: SupabaseClient; h: HorizonFull; targets: Target[]; person: PersonData; today: string; guideOn: boolean }) {
  const [body, setBody] = useState<PanelBody | null>(null);
  useEffect(() => { let on = true; void loadPanel(sb, "horizon").then((b) => { if (on) setBody(b as PanelBody | null); }); return () => { on = false; }; }, [h.id]);
  const facts = useHorizonFacts(sb, { h, targets, person, today, guideOn, share: typeof body?.share === "number" ? body.share : undefined, on: !!body });
  return body ? <Panel body={body} facts={facts} id="horizon-panel" /> : null;
}

/**
 * Admin view's pages but for the Skool community's (views/SkoolCommunity.tsx): members' answers, the letter, the list,
 * our own notes, and Testing. Until 17 December 2026 they were one page with tabs, Settings › For the team, and the
 * answers stood at the foot of the Horizon tab; the founder: "i want the admin view page to be simple to do only admin
 * related tasks". Each is a row of Admin view's left column and is drawn only while it is open, so none reads its rows
 * before it is asked for. The letter and the list are for the account the database names as the list's reader.
 */
export type AdminPart = Exclude<AdminSection, "skool">;

/** Testing: the pages as somebody else sees them, and the team's own pages with the test features on (../horizon/preview.ts). */
function Testing() {
  return (
    <div class="flex flex-col" data-see-as>
      <ul class="m-0 flex list-none flex-col p-0">
        {VIEW_AS.map((v, i) => (
          <li key={v.key} class={`flex flex-wrap items-center justify-between gap-x-4 gap-y-2 py-3 ${i ? "border-t border-border" : "pt-0"}`}>
            <div class="flex min-w-0 max-w-[46ch] flex-col gap-0.5"><span class="text-[15px] font-semibold text-text">{v.label}</span><span class="text-[13px] leading-snug text-text-2">{v.note}</span></div>
            <button type="button" onClick={() => setViewAs(v.key)} aria-label={`Open: ${v.label}`} class="inline-flex min-h-10 items-center rounded-[10px] border border-border-strong bg-alt px-4 text-[13.5px] font-semibold text-text transition-colors hover:border-accent-border">Open</button>
          </li>
        ))}
      </ul>
      <div class="border-t border-border pt-3"><Quiet>{VIEW_AS_NOTE}</Quiet></div>
    </div>
  );
}

/** Our own notes: rows in the database, for the team's accounts alone; an open horizon fills the first with its own counts. */
function Notes({ sb }: { sb: SupabaseClient }) {
  const hs = horizons.value, person = derived.value;
  const [guideOn, setGuideOn] = useState(false);
  useEffect(() => { let on = true; void guidePlanReady(sb).then((g) => { if (on) setGuideOn(g); }); return () => { on = false; }; }, []);
  const h = (hs ?? []).find((x) => !x.closed_at && x.programme) ?? null;
  return (
    <div class="flex flex-col gap-4">
      <Quiet>Our own notes, on test accounts only. Nobody else is shown this page, and nothing on it is offered to anyone. The words are rows in the database, not in the website's code.</Quiet>
      {h && person ? <HorizonPanel sb={sb} h={h} targets={openTargets(h.targets).map(toTarget)} person={person} today={todayStr()} guideOn={guideOn} /> : <Keyed sb={sb} panel="horizon" />}
      <Keyed sb={sb} panel="plans" />
      {!h ? <Quiet>With an open horizon of your own, the first panel is filled with its counts. Open Horizon once in Member view, then come back.</Quiet> : null}
    </div>
  );
}

/** The letter or the list, once the database has said this account reads it. */
function ForReader({ sb, children }: { sb: SupabaseClient; children: any }) {
  const [reader, setReader] = useState<boolean | null>(null);
  useEffect(() => { let on = true; void listReader(sb).then((r) => { if (on) setReader(r); }); return () => { on = false; }; }, []);
  if (reader === null) return <Quiet>{waitingWords("asking", "")}</Quiet>;
  return reader ? children : <Quiet>There is nothing on this page for this account.</Quiet>;
}

function AdminPage({ sb, part }: { sb: SupabaseClient; part: AdminPart }) {
  if (settingsOpen.value !== part) return null;
  if (!isTeam.value) return <Quiet>{accountTeam.value ? "This page is in the Admin view. Switch to it at the top of the left column." : waitingWords(testerState.value, "There is nothing on this page for this account.")}</Quiet>;
  if (part === "answers") return <TeamAnswers sb={sb} />;
  if (part === "letter") return <ForReader sb={sb}><TheLetter sb={sb} /></ForReader>;
  if (part === "list") return <ForReader sb={sb}><TheList sb={sb} /></ForReader>;
  return part === "notes" ? <Notes sb={sb} /> : <Testing />;
}
export function mountAdminPage(root: HTMLElement, part: AdminPart, deps: { supabase: SupabaseClient }): void {
  render(<AdminPage sb={deps.supabase} part={part} />, root);
}
