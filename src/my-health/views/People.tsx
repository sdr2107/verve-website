/**
 * The People control as a view: one button with whose page this is, and
 * under it the menu of everyone, the group, and the ways to add someone or
 * give access; under the greeting, one line that says whose page this is
 * and who else sees it (a sentence, never a stamp on the person). Reads the people, the person, the tab and the first name from
 * ../state; every action is asked of the page, which owns the forms.
 */
import { render } from "preact";
import { useEffect, useState } from "preact/hooks";
import { people, person, activeTab, firstName, actions, space, isClient, doc, myRole, peopleOn, sharingOpen, type PersonLite } from "../state.ts";
import { scopeList } from "../derive/scopes.ts";
import { ownerLine, viewerLine, careLine, roleChip } from "../derive/pageline.ts";
import { HORIZON_SHARE_LINE } from "../horizon/pages.ts";

const PeopleIcon = () => (
  <span class="flex h-[26px] w-[26px] shrink-0 items-center justify-center rounded-full bg-ink/8 text-text-secondary"><svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="9" cy="8" r="3.5" /><path d="M2.5 20a6.5 6.5 0 0 1 13 0" /><circle cx="17" cy="9" r="2.5" /><path d="M15.5 14.5a5 5 0 0 1 6 5" /></svg></span>
);

export function PersonMenu() {
  const [open, setOpen] = useState(false);
  const list = people.value, cur = person.value, tab = activeTab.value, first = firstName.value;
  useEffect(() => {
    if (!open) return;
    const close = (e: Event) => { if (!(e.target as Element).closest("[data-personmenu]")) setOpen(false); };
    const esc = (e: KeyboardEvent) => { if (e.key === "Escape") setOpen(false); };
    document.addEventListener("click", close); document.addEventListener("keydown", esc);
    return () => { document.removeEventListener("click", close); document.removeEventListener("keydown", esc); };
  }, [open]);
  // not for a founding member, nor in the Member view (../horizon/member.ts PEOPLE_FOR_FOUNDING)
  if (!peopleOn.value) return null;
  if (!list.some((p) => !!p.id) || !cur) return null;
  const inClients = space.value === "clients";
  const shown = list.filter((x) => (inClients ? isClient(x) : !isClient(x)));
  const others = shown.filter((x) => x.id && !x.self);
  const onGroup = tab === "group";
  const w = !!cur.mine;
  const initialOf = (p: PersonLite) => (p.self ? (first || "You") : (p.name || "?")).trim().charAt(0).toUpperCase();
  const nameOf = (p: PersonLite) => p.self ? (first || "You") : (p.name || "Unnamed");
  const hintOf = (p: PersonLite) => p.self ? "your own page" : `${p.mine ? "in your care" : `shares ${scopeList(p.scopes).toLowerCase() || "nothing yet"} with you`}${p.born_year ? ` · ${p.born_year}` : ""}`;
  const pick = (fn: () => void) => () => { setOpen(false); fn(); };
  const itemClass = (on: boolean) => `flex w-full items-center gap-2.5 rounded-xl px-2.5 py-2 text-left text-[13.5px] transition-colors ${on ? "bg-accent/15 text-text-primary" : "text-text-primary hover:bg-ink/[0.06]"}`;
  const plain = (text: string, fn: () => void, id?: string) => (
    <button type="button" role="menuitem" id={id} onClick={pick(fn)} class={itemClass(false)}><span class="w-[26px] shrink-0"></span><span class="min-w-0 flex-1 truncate font-semibold text-text-secondary">{text}</span></button>
  );
  return (
    <div class="relative" data-personmenu>
      <button type="button" id="personmenubtn" aria-expanded={open ? "true" : "false"} aria-haspopup="menu" aria-controls="personmenu" onClick={() => setOpen(!open)}
        class="flex min-h-10 max-w-full items-center gap-2.5 rounded-full border border-ink/14 bg-ink/[0.04] py-1.5 pl-2 pr-3.5 text-[13px] font-semibold text-text-primary transition-colors hover:border-ink/30 lg:w-full lg:rounded-[12px]">
        {onGroup ? <PeopleIcon /> : <span class="flex h-[26px] w-[26px] shrink-0 items-center justify-center rounded-full bg-accent/25 text-[11px] font-bold text-accent-light">{initialOf(cur)}</span>}
        <span class="min-w-0 flex-1 truncate text-left">{onGroup ? (inClients ? "All clients" : "Everyone") : nameOf(cur)}</span>
        <svg class="shrink-0 text-text-tertiary" width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><path d="M6 9l6 6 6-6" /></svg>
      </button>
      <div id="personmenu" role="menu" class={`absolute left-0 top-full z-30 mt-2 ${open ? "flex" : "hidden"} w-72 max-w-[calc(100vw-3rem)] flex-col gap-0.5 rounded-2xl border border-ink/12 bg-card p-1.5 shadow-2xl shadow-shade`}>
        {shown.map((p) => { const on = p.id === cur.id && !onGroup; return (
          <button key={p.id || "self"} type="button" role="menuitem" aria-current={on ? "true" : "false"} onClick={pick(() => actions.person("switch", p.id))} class={itemClass(on)}>
            <span class={`flex h-[26px] w-[26px] shrink-0 items-center justify-center rounded-full text-[11px] font-bold ${p.self ? "bg-accent/25 text-accent-light" : "bg-ink/8 text-text-secondary"}`}>{initialOf(p)}</span>
            <span class="min-w-0 flex-1"><span class="block truncate font-semibold">{nameOf(p)}</span><span class="block truncate text-[11.5px] text-text-tertiary">{hintOf(p)}</span></span>
            {p.self && roleChip(myRole.value) ? <span class="inline-flex h-5 shrink-0 items-center rounded-full border border-accent-border bg-accent-fill px-2 font-mono text-[10px] font-semibold tracking-[0.04em] text-accent-text">{roleChip(myRole.value)}</span> : null}
            {on ? <svg class="shrink-0" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="var(--color-good)" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M5 12l5 5L20 7" /></svg> : null}
          </button>); })}
        <span class="mx-2 my-1 h-px bg-ink/[0.08]" aria-hidden="true"></span>
        {others.length ? <button type="button" role="menuitem" id="everyone" aria-current={onGroup ? "true" : "false"} onClick={pick(() => actions.person("everyone"))} class={itemClass(onGroup)}><PeopleIcon /><span class="min-w-0 flex-1 truncate font-semibold">{inClients ? "All clients, ranked by movement" : "Everyone, ranked by movement"}</span><span class="font-mono text-[10.5px] text-text-tertiary">{others.length}</span></button> : null}
        {inClients ? null : plain("Add a person", () => actions.person("add"), "personadd")}
        {/* the two ways into sharing: for the team, and for an account that already holds a share (../horizon/member.ts SHARING_FOR_EVERYONE) */}
        {sharingOpen.value ? plain("Ask someone to share with you", () => actions.person("ask"), "personask") : null}
        {sharingOpen.value && w && cur.id ? plain("Who can see this page", () => actions.person("access"), "personaccess") : null}
      </div>
    </div>
  );
}

/** The two places: your own health, and your clients. Shown only when someone shares a page with you. */
export function SpaceSwitch() {
  const n = people.value.filter(isClient).length;
  if (!n || !peopleOn.value) return null;
  const cur = space.value;
  const cls = (on: boolean) => `flex-1 rounded-[10px] px-3 py-1.5 text-center text-[13px] font-semibold transition-colors ${on ? "bg-accent/20 text-text-primary" : "text-text-tertiary hover:text-text-primary"}`;
  return (
    <div class="flex gap-1 rounded-xl border border-ink/12 bg-ink/[0.03] p-1" role="tablist" aria-label="Your health or your clients">
      <button type="button" role="tab" aria-selected={cur === "health" ? "true" : "false"} class={cls(cur === "health")} onClick={() => actions.person("health")}>My health</button>
      <button type="button" role="tab" aria-selected={cur === "clients" ? "true" : "false"} class={cls(cur === "clients")} onClick={() => actions.person("clients")}>Clients <span class="font-mono text-[11px] text-text-tertiary">{n}</span></button>
    </div>
  );
}

/**
 * The line under the greeting (board 08): whose page this is and who else sees it. On your own page, who it is
 * shared with and the way to Access; on a page shared with you, whose it is, since when and what the share covers;
 * on a page you keep for someone, that you look after it. A sentence in the label face, at the size of every
 * other label on the page (11 px; it was 12 with its own letter spacing until 12 Nov 2026), never a stamp beside the name.
 */
export function PersonHead() {
  const p = person.value, d = doc.value;
  if (!p) return null;
  const line = "t-eyebrow";
  if (p.self) {
    // not while the Horizon tab is open: no sharing on the Horizon page (../horizon/pages.ts HORIZON_SHARE_LINE)
    if (!HORIZON_SHARE_LINE && activeTab.value === "horizon") return null;
    // nor, on any tab, for a founding member or in the Member view: who the page is shared with (../horizon/member.ts PEOPLE_FOR_FOUNDING)
    if (!peopleOn.value) return null;
    // the document in hand has to be this person's before its shares are read
    const own = d && (d.person?.id ?? "") === p.id ? ownerLine(d.sharing ?? [], d.sharing_pros ?? []) : null;
    if (!own) return null;
    return <span class={line}>{own.lead} <span class="text-text-2">{own.who}</span> · <button type="button" onClick={() => actions.person("access")} class="font-mono text-accent-text hover:text-text">Access</button></span>;
  }
  const words = p.mine ? careLine(p.name, p.born_year) : viewerLine(p.name, p.since, p.scopes);
  return (
    <>
      {isClient(p) ? <button type="button" onClick={() => actions.person("everyone")} class="text-[13px] font-semibold text-accent-light hover:text-text-primary">← All clients</button> : null}
      <span class={line}><span class="text-text-2">{words.whose}</span> · {words.rest}</span>
      {p.mine ? <span class="flex items-center gap-3 text-[13px] font-medium">
        <button type="button" onClick={() => actions.person("edit")} class="text-accent-light hover:text-text-primary">Edit details</button>
        <button type="button" onClick={() => actions.person("remove")} class="text-text-tertiary hover:text-danger">Remove person</button>
      </span> : null}
    </>
  );
}

export function TabHead() {
  const p = person.value;
  return <>{!p || p.self ? "Your page" : `${p.name || "Their"}’s page`}</>;
}

export function mountPeople(els: { menu: HTMLElement; head: HTMLElement; tabhead: HTMLElement; space?: HTMLElement }) {
  if (els.space) render(<SpaceSwitch />, els.space);
  render(<PersonMenu />, els.menu);
  render(<PersonHead />, els.head);
  render(<TabHead />, els.tabhead);
}
