/**
 * Skool community: the founder's own page for the members of the community, in Admin view (17 December 2026). Its
 * door is a row of its own in the left column, apart from the letter, the list and our notes ("so we do not confuse
 * it with anything").
 *
 * He adds a member when Skool tells him of one. One press makes the member's personal link and sends the welcome
 * email; Horizon starts when the member uses the link, and not before. The page then says who is waiting, who is in
 * and who is leaving. It reads again each minute and when the window is looked at again.
 *
 * Each member is a section of their own (the founder, 1 January 2027; mock approved that day): four steps with their
 * day and time (the welcome email, the link, the horizon, the day it ends), then the weeks as a bar with the Monday
 * week 1 begins and the last day. The rules are members/members.ts memberSteps and weekBar; this file draws them.
 *
 * The database decides who may open it (list/api.ts listReader): for anyone else there is nothing to draw. It shows
 * names, addresses, days and times. It shows no health figure and no member's link.
 */
import { render } from "preact";
import { useEffect, useMemo, useRef, useState } from "preact/hooks";
import type { SupabaseClient } from "@supabase/supabase-js";
import { todayStr } from "../derive/format.ts";
import { accountTeam, isTeam, testerState } from "../state.ts";
import { waitingWords } from "../known.ts";
import { listReader } from "../list/api.ts";
import { greetingName } from "../greetingName.ts";
import { addMember, readMemberHorizons, readMembers, removeLink, sendAgain, setLastDay } from "../members/api.ts";
import { answerWords, groupsOf, kindWords, lastDayWords, memberSteps, nameOf, notReady, signsInLine, stateLine, weekBar, type MemberHorizon, type MemberKind, type MemberRow, type MemberStep, type WeekBar, type WeekBlock } from "../members/members.ts";

const Quiet = ({ children }: { children: any }) => <p class="m-0 text-[12.5px] leading-relaxed text-text-3">{children}</p>;
const primary = "inline-flex min-h-11 items-center justify-center rounded-[10px] bg-accent px-4 text-[14px] font-semibold text-canvas disabled:opacity-60";
const ghost = "inline-flex min-h-10 items-center justify-center whitespace-nowrap rounded-[10px] border border-border-strong bg-card px-3.5 text-[13px] font-semibold text-text transition-colors hover:border-accent-border disabled:opacity-60";
const plain = "inline-flex min-h-9 items-center justify-center rounded-[8px] px-2 text-[12.5px] font-semibold text-text-2 hover:text-text disabled:opacity-60";
const field = "mt-1 min-h-11 w-full rounded-[10px] border border-border-strong bg-canvas px-3 text-[15px] text-text outline-none focus:border-accent";

type Said = { text: string; good: boolean };
/** One message on the page at a time, beside what it is about: the form, or a member's row (by rowKey); a member who has just been removed has no row, so theirs is over the lists. */
type SaidAt = Said & { at: string };
const rowKey = (r: MemberRow) => r.id ?? `place:${r.place}`;
const SaidLine = ({ said }: { said: Said | null }) => <p role="status" class={`m-0 text-[13.5px] leading-relaxed ${said ? (said.good ? "text-good" : "text-caution") : "hidden"}`}>{said?.text ?? ""}</p>;

function AddMember({ sb, said, onSaid }: { sb: SupabaseClient; said: Said | null; onSaid: (said: Said | null) => void }) {
  const [name, setName] = useState(""), [email, setEmail] = useState("");
  const [kind, setKind] = useState<MemberKind>("paying");
  const [busy, setBusy] = useState(false);
  const press = async (e: Event) => {
    e.preventDefault();
    if (busy) return;
    const wrong = notReady(name, email);
    if (wrong) { onSaid({ text: wrong, good: false }); return; }
    setBusy(true); onSaid(null);
    const who = { name: greetingName(name), email: email.trim().toLowerCase() };
    const a = await addMember(sb, name, email, kind);
    setBusy(false);
    if ("why" in a) { onSaid({ text: a.why, good: false }); return; }
    if (a.word === "sent" || a.word === "not_sent") { setName(""); setEmail(""); }
    onSaid(answerWords(a.word, { ...who, until: a.until }, todayStr()));
  };
  const seg = (k: MemberKind) => (
    <button type="button" role="radio" aria-checked={kind === k} onClick={() => setKind(k)} key={k}
      class={`min-h-9 flex-1 rounded-[8px] px-4 text-[13.5px] font-semibold transition-colors ${kind === k ? "bg-accent text-canvas" : "text-text-2 hover:text-text"}`}>{kindWords(k)}</button>
  );
  return (
    <form class="flex flex-col gap-3 rounded-[16px] border border-border bg-card p-5" onSubmit={press} noValidate>
      <h2 class="m-0 text-[16px] font-semibold text-text">Add a member</h2>
      <div class="grid gap-3 sm:grid-cols-[minmax(0,1fr)_minmax(0,1.4fr)]">
        <label class="text-[12.5px] text-text-2">Name<input class={field} type="text" autocomplete="off" maxLength={80} value={name} onInput={(e) => setName(e.currentTarget.value)} /></label>
        <label class="text-[12.5px] text-text-2">Email<input class={field} type="email" inputMode="email" autocomplete="off" autocapitalize="off" spellcheck={false} maxLength={254} value={email} onInput={(e) => setEmail(e.currentTarget.value)} /></label>
      </div>
      <div class="flex flex-col gap-3 sm:flex-row sm:items-center">
        <div class="flex gap-1 rounded-[11px] border border-border-strong bg-alt p-1 sm:w-48" role="radiogroup" aria-label="Paying or free">{seg("paying")}{seg("free")}</div>
        <button type="submit" class={`${primary} sm:flex-1`} disabled={busy}>{busy ? "Sending…" : "Send the welcome email"}</button>
      </div>
      <SaidLine said={said} />
      <Quiet>Makes their personal link and sends it in the welcome email. Horizon starts when they use the link.</Quiet>
    </form>
  );
}

// ── a member's section: the four steps, then the weeks ──

const DOT: Record<MemberStep["tone"], string> = { done: "border-good bg-good text-card", todo: "border-border-strong bg-card text-transparent", late: "border-caution bg-caution/15 text-transparent" };
/**
 * The steps: in a row on a wide page, one under another on a phone. The thread between two steps is green once both
 * are done. A day or a moment is drawn in the figures' face; "Not yet" is words.
 */
function Steps({ steps }: { steps: MemberStep[] }) {
  return (
    <ol class="m-0 grid list-none gap-0 p-0 sm:grid-cols-4" data-member-steps>
      {steps.map((st, i) => {
        const next = steps[i + 1], joined = st.tone === "done" && next?.tone === "done";
        return (
          <li key={st.key} class="relative grid grid-cols-[22px_minmax(0,1fr)] gap-x-3 pb-3.5 last:pb-0 sm:block sm:pb-0 sm:pr-3" data-step={st.key} data-tone={st.tone}>
            {next ? <span aria-hidden="true" class={`absolute left-[10px] top-[22px] bottom-0 w-[2px] sm:bottom-auto sm:left-[22px] sm:right-0 sm:top-[10px] sm:h-[2px] sm:w-auto ${joined ? "bg-good" : "bg-border"}`} /> : null}
            <span aria-hidden="true" class={`relative flex h-[22px] w-[22px] items-center justify-center rounded-full border-2 text-[12px] font-bold leading-none ${DOT[st.tone]}`}>✓</span>
            <div class="min-w-0 sm:mt-1.5">
              <div class={`text-[13.5px] font-semibold ${st.tone === "todo" ? "text-text-2" : "text-text"}`}>{st.head}</div>
              <div class={`text-[13px] ${st.figure ? "font-mono" : ""} ${st.tone === "late" ? "font-semibold text-caution" : st.tone === "todo" && !st.figure ? "text-text-3" : "text-text"}`}>
                <span class="sr-only">{st.tone === "done" ? "Done: " : st.tone === "late" ? "Worth a look: " : ""}</span>{st.when}
              </div>
            </div>
          </li>
        );
      })}
    </ol>
  );
}
const BLOCK: Record<WeekBlock, string> = { done: "bg-accent", now: "bg-accent/45", todo: "bg-alt", cut: "border border-dashed border-border-strong" };
/** The weeks as a bar, one block a week, with the Monday week 1 begins and the last day under its two ends. */
function Weeks({ bar }: { bar: WeekBar }) {
  return (
    <div class="flex flex-col gap-1.5 border-t border-border pt-3" data-member-weeks>
      <div class="flex flex-wrap items-baseline justify-between gap-x-3 gap-y-0.5">
        <span class="text-[13.5px] font-semibold text-text">{bar.head}</span>
        <span class="text-[12.5px] text-text-2">{bar.note}</span>
      </div>
      <div class="grid gap-1" style={{ gridTemplateColumns: `repeat(${bar.blocks.length}, minmax(0, 1fr))` }} aria-hidden="true">
        {bar.blocks.map((b, i) => <span key={i} class={`h-[9px] rounded-[3px] ${BLOCK[b]}`} data-week={b} />)}
      </div>
      <div class="flex flex-wrap items-baseline justify-between gap-x-3 gap-y-0.5 text-[12.5px]">
        <span><span class="text-text-3">{bar.from.label}</span> <span class="font-mono text-text">{bar.from.day}</span></span>
        <span><span class="text-text-3">{bar.to.label}</span> <span class="font-mono text-text">{bar.to.day}</span></span>
      </div>
    </div>
  );
}

/** One member, as a section. The button opens what it needs under it: a day to choose, or one question before a link is taken away. */
function Row({ sb, r, today, horizons, said, onDone }: { sb: SupabaseClient; r: MemberRow; today: string; /** Each member's newest horizon by their link's id; null until read. */ horizons: Record<string, MemberHorizon> | null; said: Said | null; onDone: (said: Said) => void }) {
  const [open, setOpen] = useState<"day" | "remove" | null>(null);
  const [day, setDay] = useState(r.until && r.until >= today ? r.until : "");
  const [busy, setBusy] = useState(false);
  const name = nameOf(r), first = greetingName(name), other = signsInLine(r);
  // a member with a link has the four steps; one put on the list by hand has no link, and their one line instead
  const steps = memberSteps(r, horizons, today), bar = weekBar(r, horizons, today), line = steps ? null : stateLine(r, today);
  const again = async () => {
    if (!r.id || busy) return;
    setBusy(true);
    const a = await sendAgain(sb, r.id);
    setBusy(false);
    onDone("why" in a ? { text: a.why, good: false } : answerWords(a.word, { name: first, email: r.email ?? "", again: true }, today));
  };
  const last = async (to: string | null) => {
    if (!r.place || busy) return;
    setBusy(true);
    const word = await setLastDay(sb, r.place, to);
    setBusy(false);
    if (word === "set" || word === "off") setOpen(null);
    onDone({ text: lastDayWords(word, first, to, today), good: word === "set" || word === "off" });
  };
  const remove = async () => {
    if (!r.id || busy) return;
    setBusy(true);
    const word = await removeLink(sb, r.id);
    setBusy(false); setOpen(null);
    onDone(word === "removed" ? { text: `${name} is off the page. Their link no longer works.`, good: true }
      : word === "used" ? { text: `${first} has used the link already. Set a last day instead.`, good: false }
      : { text: "That did not go through. Nothing was changed. Try again in a minute.", good: false });
  };
  return (
    <li class="flex flex-col gap-3.5 rounded-[14px] border border-border bg-card px-4 py-4 sm:px-5" data-member={r.state}>
      <div class="flex flex-wrap items-start justify-between gap-x-3 gap-y-2">
        <div class="min-w-0 flex-1 basis-[200px]">
          <div class="flex flex-wrap items-center gap-x-2 gap-y-1">
            <span class="truncate text-[16px] font-semibold text-text">{name}</span>
            {r.kind ? <span class="rounded-full border border-border-strong bg-canvas px-2 text-[11.5px] font-semibold leading-5 text-text-2">{kindWords(r.kind)}</span> : null}
          </div>
          {r.email && r.email !== name ? <div class="truncate text-[12.5px] text-text-2">{r.email}</div> : null}
          {other ? <div class="truncate text-[12.5px] text-text-3">{other}</div> : null}
          {line ? <div class={`text-[12.5px] ${line.late ? "font-semibold text-caution" : "text-text-2"}`}>{line.text}</div> : null}
        </div>
        <div class="flex flex-wrap items-center justify-end gap-1.5">
          {r.state === "waiting" ? <button type="button" class={plain} disabled={busy} aria-expanded={open === "remove"} onClick={() => setOpen(open === "remove" ? null : "remove")}>Remove</button> : null}
          {r.state === "waiting" && r.email ? <button type="button" class={ghost} disabled={busy} onClick={() => void again()}>{busy && !open ? "Sending…" : "Send again"}</button> : null}
          {r.state !== "waiting" && r.place ? <button type="button" class={ghost} disabled={busy} aria-expanded={open === "day"} onClick={() => setOpen(open === "day" ? null : "day")}>{r.state === "active" ? "Set last day" : "Change"}</button> : null}
        </div>
      </div>
      {steps ? <Steps steps={steps} /> : null}
      {bar ? <Weeks bar={bar} /> : null}
      <SaidLine said={said} />
      {open === "day" ? (
        <div class="flex flex-col gap-2.5 rounded-[12px] border border-border bg-alt p-3.5">
          <label class="text-[12.5px] text-text-2">{r.kind === "free" ? "Their last day" : "The last day they have paid for"}{" "}<br /><input type="date" class={`${field} max-w-[220px]`} min={today} value={day} onInput={(e) => setDay(e.currentTarget.value)} /></label>
          <div class="flex flex-wrap items-center gap-2">
            <button type="button" class={ghost} disabled={busy || !day} onClick={() => void last(day)}>Save the day</button>
            {r.state !== "active" ? <button type="button" class={ghost} disabled={busy} onClick={() => void last(null)}>{r.state === "left" ? "Bring them back" : "They are staying"}</button> : null}
            <button type="button" class={plain} disabled={busy} onClick={() => setOpen(null)}>Cancel</button>
          </div>
          <Quiet>Verve tells them in their last 7 days. After the day, Horizon stops by itself.</Quiet>
        </div>
      ) : null}
      {open === "remove" ? (
        <div class="flex flex-wrap items-center gap-2 rounded-[12px] border border-border bg-alt p-3.5">
          <span class="min-w-[180px] flex-1 text-[13.5px] text-text">Take {name} off the page? Their link stops working at once.</span>
          <button type="button" class={ghost} disabled={busy} onClick={() => void remove()}>Remove</button>
          <button type="button" class={plain} disabled={busy} onClick={() => setOpen(null)}>Keep</button>
        </div>
      ) : null}
    </li>
  );
}

function Members({ sb }: { sb: SupabaseClient }) {
  const [rows, setRows] = useState<MemberRow[] | null>(null);
  const [failed, setFailed] = useState(false);
  const [said, setSaid] = useState<SaidAt | null>(null);
  const [today, setToday] = useState(todayStr());
  const on = useRef(true);
  const [horizons, setHorizons] = useState<Record<string, MemberHorizon> | null>(null);
  const load = async () => {
    const [got, started] = await Promise.all([readMembers(sb), readMemberHorizons(sb)]);
    if (!on.current) return;
    setToday(todayStr()); setFailed(!got);
    if (got) setRows(got);
    // a read that fails leaves the last one on the page; before the database has the function there is none, and no line is drawn
    if (started) setHorizons(started);
  };
  useEffect(() => {
    on.current = true; void load();
    const each = setInterval(() => void load(), 60_000);
    const look = () => { if (document.visibilityState === "visible") void load(); };
    document.addEventListener("visibilitychange", look);
    return () => { on.current = false; clearInterval(each); document.removeEventListener("visibilitychange", look); };
  }, []);
  const at = (where: string): Said | null => (said?.at === where ? said : null);
  const groups = useMemo(() => groupsOf(rows ?? []), [rows]);
  return (
    <div class="flex flex-col gap-5" id="skool-community">
      <AddMember sb={sb} said={at("form")} onSaid={(s) => { setSaid(s && { ...s, at: "form" }); if (s) void load(); }} />
      {failed ? <Quiet>{rows ? "The members could not be read just now. What is shown is the last reading." : "The members could not be read just now."} It is tried again each minute.</Quiet> : null}
      {!rows && !failed ? <Quiet>Reading the members…</Quiet> : null}
      {said && said.at !== "form" && !(rows ?? []).some((r) => rowKey(r) === said.at) ? <SaidLine said={said} /> : null}
      {rows ? groups.map((g) => (
        <section key={g.key} aria-labelledby={`members-${g.key}`} data-members={g.key}>
          <div class="mb-2 flex flex-wrap items-baseline gap-x-2.5 gap-y-0.5">
            <h2 id={`members-${g.key}`} class="m-0 text-[16px] font-semibold text-text">{g.head}</h2>
            <span class="rounded-full border border-accent-border bg-accent-fill px-2 font-mono text-[12.5px] font-medium text-accent-text">{g.rows.length}</span>
            <span class="text-[12.5px] text-text-3">{g.note}</span>
          </div>
          {g.rows.length ? (
            <ul class="m-0 flex list-none flex-col gap-2.5 p-0">
              {g.rows.map((r) => <Row key={rowKey(r)} sb={sb} r={r} today={today} horizons={horizons} said={at(rowKey(r))} onDone={(s) => { setSaid({ ...s, at: rowKey(r) }); void load(); }} />)}
            </ul>
          ) : <p class="m-0 rounded-[14px] border border-border bg-card px-4 py-3 text-[13.5px] text-text-2">Nobody.</p>}
        </section>
      )) : null}
    </div>
  );
}

function SkoolPage({ sb }: { sb: SupabaseClient }) {
  const team = isTeam.value;
  const [reader, setReader] = useState<boolean | null>(null);
  useEffect(() => { let on = true; setReader(null); if (team) void listReader(sb).then((r) => { if (on) setReader(r); }); return () => { on = false; }; }, [team]);
  if (!team) return <Quiet>{accountTeam.value ? "This page is in the Admin view. Switch to it at the top of the left column." : waitingWords(testerState.value, "There is nothing on this page for this account.")}</Quiet>;
  if (reader === null) return <Quiet>{waitingWords("asking", "")}</Quiet>;
  return reader ? <Members sb={sb} /> : <Quiet>There is nothing on this page for this account.</Quiet>;
}
export function mountSkoolPage(root: HTMLElement, deps: { supabase: SupabaseClient }): void {
  render(<SkoolPage sb={deps.supabase} />, root);
}
