/**
 * The Snapshot: the page a horizon opens on (the founder, 16 December 2026; horizon/pages.ts HORIZON_SNAPSHOT; the
 * canvas "Verve Horizon, the Snapshot", approved with "yes, build it, website first and then the email").
 *
 *   HorizonTop     the aim, "Day 17 of 84" and the twelve weeks in blocks: the top of every tab of a horizon.
 *   HorizonTabs    Snapshot, This week, Past weeks, Your plan.
 *   SnapshotCards  what has been added up, the climb across the weeks, and how far ahead of the start that is; in the
 *                  last week the way to the final assessment stands above them.
 *   StartAndFinish the four steps of a horizon as a list, at the foot of the Snapshot where there is no sidebar.
 *
 * Nothing is worked out here: horizon/snapshot.ts has every figure and every sentence. Each card is a card of its own
 * and holds no other. Figures are the site's two figure styles (t-figure, t-figure-row); colours are the page's tokens,
 * the same for a zone here as on This week (./WeekGraphs.tsx TINT). Weight, waist and hip are never named in a headline
 * here: they are in the steps "Initial assessment", "Set target" and "Final assessment".
 *
 * WIDTH. The cards follow their own width and not the screen's (container queries): the six totals are three across and
 * two down, and on a phone steps run the full width over two and three.
 */
import type { ComponentChildren } from "preact";
import { HORIZON_TABS, type HorizonStep, type HorizonTab } from "../horizon/pages.ts";
import type { StepItem } from "../horizon/fiveSteps.ts";
import type { Ahead, AheadKey, AheadRow, LongClimb, Place, Snapshot, Sum } from "../horizon/snapshot.ts";
import { gainLabel } from "../horizon/weekGraphs.ts";

const n = (x: number) => Math.round(x).toLocaleString("en-GB");
const head3 = "m-0 text-[15px] font-semibold leading-[1.35] text-text";
const small = "m-0 text-[13px] leading-snug text-text-2";
/** A card of a horizon's page. No card holds another. */
export const HORIZON_CARD = "rounded-[16px] border border-border bg-card px-3 py-3.5 sm:px-5 sm:py-[18px]";

// ── the top of every tab ──

/** The aim, where the twelve weeks stand, and a block a week: done in the accent, the one under way part-filled, the rest in the ground's line. */
export function HorizonTop({ title, place, stopped = false, headRef, children }: { title: string; place: Place; headRef?: { current: HTMLHeadingElement | null }; /** Ended by hand before its date. */ stopped?: boolean; children?: ComponentChildren }) {
  const few = place.weeks <= 14;
  return (
    <div class="flex flex-col gap-3.5" data-five="head">
      <h1 ref={headRef} tabIndex={-1} class="m-0 text-[20px] font-semibold leading-[1.3] text-text outline-none">{title}</h1>
      <div class="flex flex-col gap-2.5" data-snapshot="place">
        <div class="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-0.5">
          {place.day != null
            ? <span class="flex items-baseline gap-1.5"><span class="text-[15px] font-semibold text-text">Day</span><span class="t-figure text-text">{place.day}</span><span class="text-[13px] text-text-2">of {place.days}</span></span>
            : <span class="text-[15px] font-semibold text-text">{place.begins}</span>}
          <span class="text-[13px] text-text-2">{stopped ? "Stopped" : place.ends}</span>
        </div>
        <div role="img" aria-label={place.week != null ? `Week ${place.week} of ${place.weeks}` : place.over ? `All ${place.weeks} weeks are over` : `${place.weeks} weeks`} class="grid gap-1" style={{ gridTemplateColumns: `repeat(${place.weeks}, minmax(0, 1fr))` }}>
          {place.fills.map((f, i) => {
            const here = place.week === i + 1;
            return (
              <span key={i} class="flex flex-col gap-[5px]" data-week-block={f >= 1 ? "done" : here ? "now" : "ahead"}>
                <span class={`block h-2.5 overflow-hidden rounded-[3px] ${here ? "bg-accent-border" : "bg-border"}`}>{f > 0 ? <span class="block h-2.5 bg-accent" style={{ width: `${(f * 100).toFixed(1)}%` }} /> : null}</span>
                <span class={`text-center text-[12px] leading-[1.2] tabular-nums ${here ? "font-semibold text-accent-text" : f >= 1 ? "text-text-2" : "text-text-3"}`}>{few || here || (i + 1) % 4 === 0 ? i + 1 : ""}</span>
              </span>
            );
          })}
        </div>
      </div>
      {children}
    </div>
  );
}

export function HorizonTabs({ tab, goTab }: { tab: HorizonTab; goTab: (t: HorizonTab) => void }) {
  return (
    <div class="grid w-full gap-1 rounded-[12px] border border-border bg-alt p-1" style={{ gridTemplateColumns: `repeat(${HORIZON_TABS.length}, minmax(0, 1fr))` }} role="tablist" aria-label="This horizon" data-five="tabs">
      {HORIZON_TABS.map(([key, label]) => (
        <button type="button" role="tab" aria-selected={tab === key} key={key} onClick={() => goTab(key)} data-five-tab={key}
          class={`min-h-11 whitespace-nowrap rounded-[9px] px-0.5 text-[13px] font-semibold sm:text-[14px] ${tab === key ? "bg-card text-text shadow-sm" : "text-text-2 hover:text-text"}`}>{label}</button>
      ))}
    </div>
  );
}

// ── added up ──

const DOT: Partial<Record<Sum["key"], string>> = { zone1: "bg-text-3", zone2: "bg-z2", zone3: "bg-z3" };
/** Where each of the six sits: three across and two down where there is room; on a phone steps alone, then two, then three. */
const CELL: Record<Sum["key"], string> = {
  steps: "col-span-6 bg-alt @[560px]:col-span-2",
  dose: "col-span-3 border-t border-border-strong bg-alt @[560px]:col-span-2 @[560px]:border-l @[560px]:border-t-0",
  strength: "col-span-3 border-l border-t border-border-strong bg-alt @[560px]:col-span-2 @[560px]:border-t-0",
  zone1: "col-span-2", zone2: "col-span-2 border-l border-border", zone3: "col-span-2 border-l border-border",
};
function Total({ s, quiet }: { s: Sum; /** The first day: a nought is a beginning, so it is drawn quietly. */ quiet: boolean }) {
  const zone = DOT[s.key];
  return (
    <div class={`flex min-w-0 flex-col gap-1.5 px-2.5 py-3.5 @[560px]:px-5 ${CELL[s.key]}`} data-sum={s.key}>
      <span class="flex items-center gap-1.5 whitespace-nowrap text-[14px] font-semibold leading-[1.35] text-text">
        {zone ? <i class={`block h-2 w-2 shrink-0 rounded-[2px] ${zone}`} aria-hidden="true" /> : null}{s.label}
        {s.sub ? <span class={`text-[12px] font-normal text-text-2 ${zone ? "hidden @[560px]:inline" : ""}`}>{s.sub}</span> : null}
      </span>
      <span class="flex items-baseline gap-1 whitespace-nowrap"><span class={`t-figure ${quiet && !s.total ? "text-text-3" : "text-text"}`}>{n(s.total)}</span>{s.unit ? <span class="text-[13px] text-text-2">{s.unit}</span> : null}</span>
      {s.add ? <span class={`whitespace-nowrap text-[12px] leading-[1.35] ${s.added ? "font-semibold text-good" : "text-text-3"}`} data-sum-add>{s.add}</span> : null}
    </div>
  );
}
function AddedUp({ s }: { s: Snapshot }) {
  return (
    <section class="@container overflow-hidden rounded-[16px] border border-border bg-card" data-snapshot="sums">
      <div class="flex flex-col gap-0.5 px-3 pb-3 pt-3.5 sm:px-5">
        <h2 class={head3}>{s.title}</h2>
        {s.line ? <p class={small}>{s.line}</p> : null}
      </div>
      <div class="grid grid-cols-6">{s.sums.map((x) => <Total key={x.key} s={x} quiet={s.phase === "day-one"} />)}</div>
    </section>
  );
}

// ── the climb across the weeks ──

/** The climb at one of two widths, so its words stay readable on a phone. Zone 2 and zone 3–5 under one line, the pace before as a dashed one. */
function ClimbSvg({ c, label, narrow }: { c: LongClimb; label: string; narrow: boolean }) {
  const [W, X0, YT, YB] = narrow ? [326, 4, 26, 132] : [680, 8, 26, 158], X1 = W - X0, days = c.shown.length * 7;
  const x = (d: number) => X0 + (d / days) * (X1 - X0), y = (q: number) => YB - (q / c.top) * (YB - YT);
  const points = (arr: number[]): [number, number][] => [[X0, YB], ...arr.map((q, i): [number, number] => [x(i + 1), y(q)])];
  const path = (pts: [number, number][]) => pts.map(([a, b], i) => `${i ? "L" : "M"}${a.toFixed(1)},${b.toFixed(1)}`).join(" ");
  const line = points(c.all), mod = points(c.zone2), [ex, ey] = line[line.length - 1];
  const short = c.shown.length > 4;
  return (
    <svg viewBox={`0 0 ${W} ${YB + 42}`} role="img" aria-label={label} class={`h-auto w-full overflow-visible ${narrow ? "block @[560px]:hidden" : "hidden @[560px]:block"}`} data-long-climb={narrow ? "narrow" : "wide"}>
      <line x1={X0} y1={YB} x2={X1} y2={YB} stroke="var(--color-border-strong)" />
      {c.shown.slice(1).map((w) => <line key={w.week} x1={x((w.week - 1) * 7)} y1={YT} x2={x((w.week - 1) * 7)} y2={YB} stroke="var(--color-border)" />)}
      <path d={`${path(mod)} L${ex.toFixed(1)},${YB} L${X0},${YB} Z`} fill="var(--color-z2)" fill-opacity="0.6" />
      <path d={`${path(line)} ${[...mod].reverse().map(([a, b]) => `L${a.toFixed(1)},${b.toFixed(1)}`).join(" ")} Z`} fill="var(--color-z3)" fill-opacity="0.9" />
      {c.pace != null ? <path d={`M${X0},${YB} L${X1},${y(c.pace * days).toFixed(1)}`} fill="none" stroke="var(--color-text-2)" stroke-width="1.5" stroke-dasharray="5 5" data-climb-pace /> : null}
      <path d={path(line)} fill="none" stroke="var(--color-text)" stroke-width="2.5" stroke-linejoin="round" stroke-linecap="round" />
      {c.shown.map((w) => (w.week * 7 < line.length - 1 ? <circle key={w.week} cx={line[w.week * 7][0]} cy={line[w.week * 7][1]} r="3.5" fill="var(--color-card)" stroke="var(--color-text)" stroke-width="2" /> : null))}
      <circle cx={ex} cy={ey} r="9" fill="none" stroke="var(--color-text)" opacity="0.3" /><circle cx={ex} cy={ey} r="4.5" fill="var(--color-text)" />
      {c.shown.map((w) => {
        const cx = x(w.week * 7 - 3.5), done = w.minutes != null, weight = w.now ? 600 : 400;
        return (
          <g key={w.week} font-size="12" text-anchor="middle" font-weight={weight}>
            <text x={cx} y={YB + 19} fill={done ? "var(--color-text)" : "var(--color-text-3)"}>{short ? w.week : `Week ${w.week}`}</text>
            {done ? <text x={cx} y={YB + 35} fill={w.now ? "var(--color-text)" : "var(--color-text-2)"}>{n(w.minutes!)}{short ? "" : " min"}</text> : null}
          </g>
        );
      })}
    </svg>
  );
}
function Climb({ c, title }: { c: LongClimb; title: string }) {
  const label = `Zone 2 and zone 3 to 5 minutes added up since day 1: ${n(c.total)} minutes${c.pace != null ? `, beside a dashed line: ${c.paceWord.charAt(0).toLowerCase()}${c.paceWord.slice(1)}` : ""}.`;
  const sw = "mr-1.5 inline-block h-2.5 w-2.5 rounded-[2px] align-[-1px]";
  return (
    <section class={HORIZON_CARD} data-snapshot="climb">
      <div class="@container flex flex-col gap-2">
        <div class="flex items-start justify-between gap-3">
          <div class="min-w-0"><h2 class={head3}>{title}</h2><p class={`${small} mt-px`}>Zone 2 and Zone 3–5 minutes</p></div>
          <div class="whitespace-nowrap text-right">
            <span class={`t-figure ${c.total > 0 ? "text-text" : "text-text-3"}`}>{n(c.total)}</span><span class="ml-1 text-[13px] text-text-2">min</span>
            {c.delta != null ? <span class={`mt-1 block text-[13px] font-semibold tabular-nums ${c.delta > 0 ? "text-good" : "text-text-3"}`} data-climb-gap>{gainLabel(c.delta, " min")}{c.by ? <span class="font-normal text-text-2"> {c.by}</span> : null}</span> : null}
          </div>
        </div>
        <ClimbSvg c={c} label={label} narrow={false} />
        <ClimbSvg c={c} label={label} narrow />
        <div class="flex flex-wrap gap-x-4 gap-y-1 text-[12px] leading-[1.4] text-text-2">
          <span><i class={`${sw} bg-z2`} />Zone 2</span>
          <span><i class={`${sw} bg-z3`} />Zone 3–5</span>
          {c.pace != null ? <span><i class="mr-1.5 inline-block w-4 border-t-2 border-dashed border-text-3 align-[3px]" />{c.paceWord}</span> : null}
        </div>
      </div>
    </section>
  );
}

// ── ahead of where it began ──

const BAR: Record<AheadKey, string> = { dose: "bg-accent", steps: "bg-accent", zone1: "bg-text-3", zone2: "bg-z2", zone3: "bg-z3", strength: "bg-accent", rhr: "bg-accent", hrv: "bg-accent", sleep: "bg-accent" };
/** Grey up to the level before, the row's colour for what was added; for a figure that came down, the gap it left. Whole sessions are blocks. */
function AheadBar({ r }: { r: AheadRow }) {
  if (r.key === "strength" && Number.isInteger(r.now) && Number.isInteger(r.before)) {
    return <span aria-hidden="true" class="flex h-2.5 gap-1">{Array.from({ length: r.now }, (_, i) => <span key={i} class={`block flex-1 rounded-[3px] ${i < r.before ? "bg-border-strong" : BAR.strength}`} />)}</span>;
  }
  const top = Math.max(r.now, r.before, 1), low = (Math.min(r.now, r.before) / top) * 100, down = r.now < r.before;
  return (
    <span aria-hidden="true" class="flex h-2.5">
      {low > 0 ? <span class="block rounded-l-[5px] bg-border-strong" style={{ width: `${low.toFixed(2)}%` }} /> : null}
      <span class={`block rounded-r-[5px] ${low > 0 ? "" : "rounded-l-[5px]"} ${down ? `border-[1.5px] border-l-0 border-border-strong ${low < 85 ? "border-dashed" : ""}` : BAR[r.key]}`} style={{ width: `${(100 - low).toFixed(2)}%` }} />
    </span>
  );
}
function AheadCard({ a, again }: { a: Ahead; /** "Fitness, waist and hip are measured again in week 12." Null once they can be, and on a horizon that never measured them. */ again: string | null }) {
  if (a.kind === "begin") {
    return (
      <section class={HORIZON_CARD} data-snapshot="begin">
        <div class="@container flex flex-col gap-2.5">
          <div><h2 class={head3}>{a.title}</h2><p class={`${small} mt-0.5`}>{a.line}</p></div>
          {a.begin.length ? (
            <ul class="m-0 -mb-2 grid list-none grid-cols-1 gap-x-8 p-0 @[560px]:grid-cols-2">
              {a.begin.map((r) => (
                <li key={r.key} class="flex items-baseline justify-between gap-3 border-t border-border py-2.5" data-begin={r.key}>
                  <span class="text-[15px] font-medium text-text">{r.label}</span>
                  <span class="whitespace-nowrap"><span class="t-figure-row text-text">{r.figure}</span> <span class="text-[13px] text-text-2">{r.unit}</span></span>
                </li>
              ))}
            </ul>
          ) : null}
        </div>
      </section>
    );
  }
  const sw = "mr-1.5 inline-block h-2 w-[18px] rounded-[2px] align-baseline";
  return (
    <section class={HORIZON_CARD} data-snapshot="ahead">
      <div class="@container flex flex-col gap-2.5">
        <div><h2 class={head3}>{a.title}</h2><p class={`${small} mt-0.5`}>{a.line}</p></div>
        {a.rows.length ? (
          <>
            <div class="flex flex-wrap gap-x-4 gap-y-1 text-[12px] leading-[1.4] text-text-2">
              <span><i class={`${sw} bg-border-strong`} />Before</span>
              <span><i class={`${sw} bg-accent`} />More</span>
              {a.rows.some((r) => r.now < r.before) ? <span><i class={`${sw} border-[1.5px] border-dashed border-border-strong`} />Lower</span> : null}
            </div>
            <ul class="m-0 list-none border-b border-border p-0">
              {a.rows.map((r) => (
                <li key={r.key} data-ahead={r.key} class="grid grid-cols-[minmax(0,1fr)_auto_52px] items-baseline gap-2 border-t border-border pb-3 pt-[11px] @[560px]:min-h-11 @[560px]:grid-cols-[160px_minmax(0,1fr)_150px_56px] @[560px]:items-center @[560px]:gap-4 @[560px]:py-0">
                  <span class="text-[15px] font-medium leading-tight text-text">{r.label}</span>
                  <span class="order-last col-span-3 @[560px]:order-none @[560px]:col-span-1"><AheadBar r={r} /></span>
                  <span class="whitespace-nowrap text-right"><span class="t-figure-row text-text">{r.figure}</span> <span class="text-[13px] text-text-2">{r.unit}</span></span>
                  <span class="whitespace-nowrap text-right text-[13px] font-semibold tabular-nums text-good">{r.gap}</span>
                </li>
              ))}
            </ul>
          </>
        ) : null}
        {a.notYet || again ? (
          <div class="flex flex-col gap-0.5">
            {a.notYet ? <p class={small} data-snapshot="not-yet">{a.notYet}</p> : null}
            {again ? <p class={small} data-snapshot="again">{again}</p> : null}
          </div>
        ) : null}
      </div>
    </section>
  );
}

// ── the page ──

/** The last week: the one thing to do, above everything that has been done. */
function FinalCard({ onStart }: { onStart: () => void }) {
  return (
    <section class="flex flex-wrap items-center justify-between gap-x-5 gap-y-3.5 rounded-[16px] border border-accent-border bg-accent-fill px-4 py-[18px] sm:px-5" data-snapshot="final">
      <div class="flex min-w-0 flex-[1_1_300px] flex-col gap-1">
        <h2 class="m-0 text-[18px] font-semibold leading-[1.3] text-text">Your final assessment is open</h2>
        <p class={small}>Weight, waist and hip here, and the fitness test in the Verve app.</p>
      </div>
      <button type="button" onClick={onStart} class="inline-flex min-h-11 items-center justify-center rounded-[10px] bg-accent px-[18px] text-[14px] font-semibold text-canvas">Start it</button>
    </section>
  );
}
export function SnapshotCards({ s, onFinal, again }: { s: Snapshot; /** The way to the final assessment, while it waits to be done; null otherwise. */ onFinal: (() => void) | null; again: string | null }) {
  return (
    <>
      {onFinal ? <FinalCard onStart={onFinal} /> : null}
      <AddedUp s={s} />
      {s.climb ? <Climb c={s.climb} title={s.climbTitle} /> : null}
      <AheadCard a={s.ahead} again={again} />
    </>
  );
}

/** A step's mark: a tick, or a circle for the one still to come (in the accent while it is open). */
function StepMark({ i }: { i: StepItem }) {
  if (i.state === "done") return <svg aria-hidden="true" width="16" height="16" viewBox="0 0 14 14" class="shrink-0 text-good"><path d="M3 7.5 L6 10.2 L11 4.4" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" /></svg>;
  return <span aria-hidden="true" class={`mx-[1.5px] block h-[13px] w-[13px] shrink-0 rounded-full border-[1.5px] ${i.state === "open" ? "border-accent" : "border-border-strong"}`} />;
}
/** The four steps at the foot of the Snapshot, where the sidebar that holds them on a wide screen is not there (below 1024 px). */
export function StartAndFinish({ items, onOpen, you }: { items: StepItem[]; onOpen: (s: HorizonStep) => void; you: boolean }) {
  if (!items.length) return null;
  return (
    <section class="rounded-[16px] border border-border bg-card px-3 pb-1 pt-3.5 sm:px-5 lg:hidden" data-snapshot="steps">
      <h2 class={`${head3} pb-2.5`}>{you ? "Your start and your finish" : "The start and the finish"}</h2>
      <ul class="m-0 list-none p-0">
        {items.map((i) => (
          <li key={i.key} class="border-t border-border">
            <button type="button" onClick={() => onOpen(i.key)} class="flex min-h-11 w-full items-center gap-2.5 text-left text-[14px] font-medium text-text" data-snapshot-step={i.key}>
              <StepMark i={i} /><span class={`flex-1 ${i.state === "ahead" ? "text-text-2" : ""}`}>{i.title}</span>
              {i.note ? <span class={`text-[12px] ${i.state === "open" ? "font-semibold text-accent-text" : "text-text-3"}`}>{i.note}</span> : null}
              <svg aria-hidden="true" width="8" height="12" viewBox="0 0 8 12" class="shrink-0 text-text-3"><path d="M1.5 1.5 L6.5 6 L1.5 10.5" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" /></svg>
            </button>
          </li>
        ))}
      </ul>
    </section>
  );
}

/** A step opened from the sidebar, or from the foot of the Snapshot: the way back, and its name. */
export function StepTop({ title, onBack, headRef }: { title: string; onBack: () => void; headRef?: { current: HTMLHeadingElement | null } }) {
  return (
    <div class="flex flex-col gap-1.5" data-five="step-head">
      <button type="button" onClick={onBack} class="flex min-h-8 items-center gap-1.5 self-start text-[13px] font-semibold text-accent-text hover:text-text" data-five="back">
        <svg aria-hidden="true" width="8" height="12" viewBox="0 0 8 12"><path d="M6.5 1.5 L1.5 6 L6.5 10.5" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" /></svg>{HORIZON_TABS[0][1]}
      </button>
      <h1 ref={headRef} tabIndex={-1} class="m-0 text-[20px] font-semibold leading-[1.3] text-text outline-none">{title}</h1>
    </div>
  );
}

/** The Snapshot's shape with nothing in it, while a horizon this browser knows of is being read. */
export function SnapshotCalm() {
  return (
    <div class="flex max-w-[760px] flex-col gap-4" aria-busy="true" data-horizon="calm-snapshot">
      <div class="flex flex-col gap-3.5" aria-hidden="true">
        <span class="block h-[26px] w-64 max-w-[80%] rounded-[8px] bg-alt" />
        <span class="block h-[26px] w-28 rounded-[8px] bg-alt" />
        <span class="block h-[30px]"><span class="block h-2.5 rounded-[3px] bg-border" /></span>
      </div>
      <div class="h-[54px] rounded-[12px] border border-border bg-alt" aria-hidden="true" />
      <div class="h-[270px] rounded-[16px] border border-border bg-card" aria-hidden="true" />
      <div class="h-[300px] rounded-[16px] border border-border bg-card" aria-hidden="true" />
    </div>
  );
}
