/**
 * "This week" and "Past weeks" of the page in five steps, DRAWN (the founder, 5 December 2026: "can we make it like
 * a graph or a chart thats easy to understand at a glance ... visually picking it rather than reading it"; the second
 * mock, approved with "Yes, build it").
 *
 *   ThisWeekGraphs   the weekly dose in a box; steps and the zones, each Monday to Sunday with one bar beside the
 *                    same days of last week; the week's climb; then strength.
 *   PastWeekGraphs   the numbered weeks as six strips, the week before week 1 as a hollow first bar; one week is
 *                    chosen, its figures are beside the strips, and it opens day by day.
 *
 * Nothing is worked out here. What is drawn is horizon/weekGraphs.ts; the words beside it are horizon/weekDone.ts's
 * own rows. The climb's flags and the dose's two figures are data (src/data/weekly-ascent.ts, plan-rules.ts): no
 * figure to pass is written in this file. Figures are the site's two figure styles (t-figure, t-figure-row).
 *
 * THE BAR BESIDE LAST WEEK. Grey is last week's level; a tip in the row's colour is what was added; a dashed gap is
 * what was not. Strength is sessions, so its bar is blocks, one a session. The label says the difference.
 *
 * COLOURS. Zone 2 and zone 3–5 wear the climb's two greens (the site's z2 and z3), zone 1 a neutral grey, steps and
 * strength the accent. Every colour is a token of the page's theme, so one drawing is right in light and in dark; the
 * flags' three colours and the dose's amber are the app's own (components/WeeklyAscentChart.tsx, DoseBar.tsx).
 *
 * LEFT OUT. A strip is drawn only where its days add up to the figure beside it, and the climb only where both
 * training zones' do (weekGraphs.ts `drawn`): a drawing never says something other than its figure. What is left out
 * keeps its figure, and one small line under the rows names it.
 *
 * THE ORDER ON PAST WEEKS (the founder, 9 December 2026: "lead by the weekly dose, then the steps, zones, then the MVPA
 * ascent line and then strength"). The strips across the weeks run dose, steps, the three zones, strength (PAST_ORDER).
 * An opened week runs the same way: steps and the zones day by day, then the climb the two training zones add up to,
 * then strength. Where the climb is left out the days stay in one block.
 *
 * THIS WEEK RUNS THE SAME WAY (the same day, later: "can we reorder it as weekly dose, then steps, then zones, then
 * ascent line, then strength - this matches what we have for the past weeks tab"). The dose's bar leads in its own
 * box; steps and the zones follow day by day; then the climb; then strength.
 *
 * A DAY'S NUMBER (the same day: "If i hover the mouse over the day by day ... can i see the daily numbers there"). A
 * day of a strip shows its number over its bar: by resting a mouse on it, or with a tap. One at a time (useHot).
 *
 * EACH PART A CARD (16 December 2026, the canvas "Verve Horizon, the Snapshot"; horizon/pages.ts HORIZON_SNAPSHOT). The
 * dose, the days, the climb and strength stand on the page as cards of their own (`cards`), and no card holds another.
 * Without it they are drawn inside the one card of "Weeks 1 to 12", as they were before that day.
 *
 * FULL DAYS (16 December 2026, horizon/sentDays.ts). A bar beside last week is of the days that arrived in full, and the
 * legend names them where the figure holds more ("Last week, Mon to Tue"); the dose and the climb say it after their
 * difference ("+30 by Tue"). With no full day yet there is no bar, and one line stands where the legend does.
 *
 * WIDTH. A row is name, strip, figure across where the card is 600 px or wider; under that the name and the figure
 * share a line and the strip runs the full width below them. It follows the card and not the screen (a container
 * query), so a card beside a sidebar is laid out by the room it has.
 */
import { useEffect, useMemo, useState } from "preact/hooks";
import type { ComponentChildren } from "preact";
import { HORIZON_CARD } from "./Snapshot.tsx";
import type { HorizonLike, Person } from "../horizon/derive.ts";
import type { SessionRow } from "../horizon/simple.ts";
import { DONE_LABEL, NONE, NOTHING_YET, type DoneKey, type DoneRow } from "../horizon/weekDone.ts";
import { DAY_KEYS, gainLabel, pastWeekGraph, stripOf, type Climb, type DayKey, type DoseBar, type Gain, type PastGraph, type WeekDays, type WeekGraph } from "../horizon/weekGraphs.ts";

const n = (x: number) => Math.round(x).toLocaleString("en-GB");
const head3 = "m-0 text-[15px] font-semibold text-text";
/** In the legend's place until a day of the week is full (horizon/sentDays.ts). */
const WAITS = "Set beside last week once a full day is in.";
const small = "m-0 text-[13px] leading-snug text-text-2";

/** Each row's colour: the climb's two greens for the training zones, a neutral for zone 1, the accent for the rest. */
const TINT: Record<DoneKey, string> = { steps: "bg-accent", zone1: "bg-text-3", zone2: "bg-z2", zone3: "bg-z3", strength: "bg-accent", dose: "bg-accent" };
/** The rows whose second line of the name is left out where the row is two lines tall (the figure beside the name already says it). */
const PLAIN: DoneKey[] = ["steps", "strength", "dose"];
/** Past weeks, top to bottom: the weekly dose leads, then steps, the zones and strength. */
const PAST_ORDER: DoneKey[] = ["dose", "steps", "zone1", "zone2", "zone3", "strength"];
/** In an opened week these days come after the climb; the rest come before it. */
const AFTER_CLIMB: DayKey[] = ["strength"];
/** The flags of the climb and of the dose bar, in the app's own colours (WeeklyAscentChart.tsx FLAG_HEX, DoseBar.tsx). */
const FLAG_COLOURS = ["#F59E0B", "#8B5CF6", "#0EA5E9"];
const MARK_COLOURS = ["#8B5CF6", "#0EA5E9"];
const AMBER = "#C99A2E";

/** The box round the weekly dose and round the climb, inside the card of "Weeks 1 to 12". */
const BOX = "rounded-[12px] border border-border p-3 @[600px]:p-4";
/** One part of the page: a card of its own, its rows laid out by the room inside it; or, without `cards`, `boxed` or bare in the card that holds them all. */
function Part({ cards, graph, boxed = "", children }: { cards: boolean; graph: string; boxed?: string; children: ComponentChildren }) {
  if (!cards) return <div class={boxed} data-graph={graph}>{children}</div>;
  return <section class={HORIZON_CARD} data-graph={graph}><div class="@container flex flex-col gap-1.5">{children}</div></section>;
}
const ROW = "grid grid-cols-[minmax(0,1fr)_auto] gap-x-2.5 border-t border-border @[600px]:grid-cols-[156px_minmax(0,1fr)_250px] @[600px]:gap-x-4";
const ROW_BARE = "grid grid-cols-1 border-t border-border @[600px]:grid-cols-[156px_minmax(0,1fr)] @[600px]:gap-x-4";
const NAME = "col-start-1 row-start-1 flex min-w-0 flex-col self-start pb-0.5 pt-[11px] @[600px]:self-center @[600px]:py-[13px]";
const VALUE = "col-start-2 row-start-1 flex min-w-0 flex-col items-end self-start pb-0.5 pt-[11px] text-right @[600px]:col-start-3 @[600px]:self-center @[600px]:py-[13px]";
const STRIP = "col-span-2 row-start-2 @[600px]:col-span-1 @[600px]:col-start-2 @[600px]:row-start-1";
const STRIP_BARE = "row-start-2 @[600px]:col-start-2 @[600px]:row-start-1";
const SLOT = "relative block min-h-[58px] @[600px]:min-h-[66px]";
const DOT = "absolute bottom-[9px] left-1/2 h-[3px] w-[3px] -translate-x-1/2 rounded-full bg-border-strong";
const DASH = "absolute bottom-[9px] left-1/2 h-[2px] w-[14px] -translate-x-1/2 rounded-[1px] bg-border-strong";

// ── one figure beside another, drawn ──

const gainTone = (delta: number) => (delta > 0 ? "text-good" : "text-text-3");
/** "+1,180" in green, "−45" and "same" in grey. Words of a line, not a figure: the page's own 13 px. */
function GainWord({ delta, unit = "", block = false, by = null }: { delta: number; unit?: string; block?: boolean; /** "by Tue", where the figure over it holds more days than the difference does. */ by?: string | null }) {
  return <span class={`${block ? "mt-1 block" : "min-w-[52px] text-right"} whitespace-nowrap text-[13px] font-semibold tabular-nums ${gainTone(delta)}`} data-gain-word>{gainLabel(delta, unit)}{by ? <span class="font-normal text-text-2"> {by}</span> : null}</span>;
}
/** One bar: grey up to the level before, a coloured tip for what was added, a dashed gap for what was not. Sessions are blocks. */
function GainBar({ g, tint, blocks = false, beside }: { g: Gain; tint: string; blocks?: boolean; beside: string }) {
  const scale = Math.max(g.now, g.before, 1), pct = (v: number) => `${(v / scale) * 100}%`;
  const gap = "border-[1.5px] border-dashed border-border-strong";
  let track: ComponentChildren;
  if (blocks) {
    track = Array.from({ length: Math.max(g.now, g.before) }, (_, i) => <span key={i} class={`h-2 min-w-0 max-w-5 flex-1 rounded-[2px] ${i >= g.before ? tint : i >= g.now ? gap : "bg-border-strong"}`} />);
  } else if (g.delta > 0) {
    track = <>{g.before > 0 ? <span class="block h-full rounded-l-[4px] bg-border-strong" style={{ width: pct(g.before) }} /> : null}<span class={`block h-full rounded-r-[4px] ${g.before > 0 ? "" : "rounded-l-[4px]"} ${tint}`} style={{ width: pct(g.delta) }} /></>;
  } else if (g.delta < 0) {
    track = <>{g.now > 0 ? <span class="block h-full rounded-l-[4px] bg-border-strong" style={{ width: pct(g.now) }} /> : null}<span class={`block h-full rounded-r-[4px] ${gap} ${g.now > 0 ? "border-l-0" : "rounded-l-[4px]"}`} style={{ width: pct(-g.delta) }} /></>;
  } else {
    track = <span class="block h-full w-full rounded-[4px] bg-border-strong" />;
  }
  return (
    <span class="mt-1.5 flex items-center justify-end gap-2" data-gain={g.delta > 0 ? "more" : g.delta < 0 ? "fewer" : "same"} title={`${beside}: ${n(g.before)}`}>
      <span class={`flex h-2 w-24 @[600px]:w-32 ${blocks ? "justify-end gap-1" : ""}`} aria-hidden="true">{track}</span>
      <GainWord delta={g.delta} />
    </span>
  );
}
function Legend({ base }: { base: string }) {
  const sw = "mr-1.5 inline-block h-2 w-[18px] rounded-[2px] align-baseline";
  return (
    <div class="flex flex-wrap gap-x-4 gap-y-1 text-[12px] text-text-2" data-graph="legend">
      <span><i class={`${sw} bg-border-strong`} />{base}</span>
      <span><i class={`${sw} bg-accent`} />More</span>
      <span><i class={`${sw} border-[1.5px] border-dashed border-border-strong`} />Fewer</span>
    </div>
  );
}
/** A row's figure in words, as weekDone.ts writes it: "41,000 in total · 8,200 a day". `empty` is what a row with none says. */
function Figure({ r, empty }: { r: DoneRow; empty: string }) {
  const none = !r.figure || r.figure === NONE;
  return (
    <span class="flex flex-wrap items-baseline justify-end gap-x-1.5 whitespace-nowrap">
      {none ? <span class="text-[13px] text-text-2">{empty}</span> : <span class="t-figure-row text-text">{r.figure}</span>}
      {!none && r.unit ? <span class="text-[13px] text-text-2">{r.unit}</span> : null}
      {!none && r.extra ? <span class="text-[13px] text-text-2">· {r.extra}</span> : null}
    </span>
  );
}
function Name({ k, sub }: { k: DoneKey; sub: string }) {
  return (
    <span class={NAME}>
      <span class="text-[15px] font-medium text-text">{DONE_LABEL[k]}</span>
      <span class={`text-[13px] leading-snug text-text-2 ${PLAIN.includes(k) ? "hidden @[600px]:block" : ""}`}>{sub}</span>
    </span>
  );
}

// ── the climb ──

/** The week's climb at one of two widths: the same drawing, with fewer units across where the card is narrow, so its words stay readable. */
function ClimbSvg({ c, days, today, line, narrow, label }: { c: Climb; days: WeekDays; today: number | null; line: string; narrow: boolean; label: string }) {
  const W = narrow ? 340 : 640, X0 = narrow ? 6 : 12, X1 = W - X0, YB = narrow ? 128 : 152, YT = 30;
  const x = (d: number) => X0 + (d / 7) * (X1 - X0), y = (q: number) => YB - (q / c.top) * (YB - YT);
  const points = (arr: number[]): [number, number][] => [[X0, YB], ...arr.map((q, i): [number, number] => [x(i + 1), y(q)])];
  const path = (pts: [number, number][]) => pts.map(([px, py], i) => `${i ? "L" : "M"}${px.toFixed(1)},${py.toFixed(1)}`).join(" ");
  const pts = points(c.all), mod = points(c.zone2), end = pts[pts.length - 1];
  const before = c.before ? points(c.before) : null, le = before ? before[before.length - 1] : null;
  const modBand = `${path(mod)} L${end[0].toFixed(1)},${YB} L${X0},${YB} Z`;
  const vigBand = `${path(pts)} ${[...mod].reverse().map(([px, py]) => `L${px.toFixed(1)},${py.toFixed(1)}`).join(" ")} Z`;
  // the dashed line's two words sit over its end; where a whole week ends above that line they go under it, clear of the week's last dot
  const under = !!le && c.all.length === 7 && le[1] >= end[1] && le[1] + 15 < YB - 2;
  const mono = { fontFamily: "var(--font-mono)" };
  // a word drawn over the chart wears the card's colour as an outline, so it reads over a band as over clear ground
  const halo = { paintOrder: "stroke", stroke: "var(--color-card)", strokeWidth: "3px", strokeLinejoin: "round" } as const;
  return (
    <svg viewBox={`0 0 ${W} ${YB + 34}`} role="img" aria-label={label} class={`mt-1.5 h-auto w-full ${narrow ? "block @[600px]:hidden" : "hidden @[600px]:block"}`} data-climb={narrow ? "narrow" : "wide"}>
      <line x1={X0} y1={YB} x2={X1} y2={YB} stroke="var(--color-border)" />
      <path d={modBand} fill="var(--color-z2)" fill-opacity="0.6" />
      <path d={vigBand} fill="var(--color-z3)" fill-opacity="0.9" />
      {before ? <path d={path(before)} fill="none" stroke="var(--color-text-2)" stroke-width="1.5" stroke-dasharray="5 5" data-climb-before /> : null}
      <path d={path(pts)} fill="none" stroke="var(--color-text)" stroke-width="2.5" stroke-linejoin="round" stroke-linecap="round" />
      {c.flags.map((f, i) => {
        // the pennant and its label point back the way the climb came: the line is lower there, so they stand over clear ground
        const fx = x(f.at), fy = y(f.minutes), dir = fx - X0 < 60 ? 1 : -1, colour = FLAG_COLOURS[i % FLAG_COLOURS.length];
        return (
          <g key={f.minutes} data-climb-flag={f.label}>
            <line x1={fx} y1={fy} x2={fx} y2={fy - 22} stroke={colour} stroke-width="2" />
            <path d={`M${fx.toFixed(1)},${(fy - 22).toFixed(1)} L${(fx + 14 * dir).toFixed(1)},${(fy - 17).toFixed(1)} L${fx.toFixed(1)},${(fy - 12).toFixed(1)} Z`} fill={colour} />
            <text x={fx + 18 * dir} y={fy - 13} font-size="11" font-weight="600" fill={colour} text-anchor={dir > 0 ? "start" : "end"} style={{ ...mono, ...halo }}>{f.label}</text>
          </g>
        );
      })}
      {pts.slice(1, -1).map(([px, py], i) => (c.trained[i] ? <circle key={i} cx={px} cy={py} r="3.5" fill="var(--color-card)" stroke="var(--color-text)" stroke-width="2" /> : null))}
      {c.all.length ? <><circle cx={end[0]} cy={end[1]} r="9" fill="none" stroke="var(--color-text)" opacity="0.3" /><circle cx={end[0]} cy={end[1]} r="4.5" fill="var(--color-text)" /></> : null}
      {le ? <text x={under ? le[0] - 14 : le[0]} y={under ? le[1] + 15 : le[1] - 8 > YT - 6 ? le[1] - 8 : le[1] + 16} font-size="11.5" text-anchor="end" fill="var(--color-text-2)" style={halo}>{line}</text> : null}
      {days.names.map((d, i) => (
        <text key={i} x={x(i + 0.5)} y={YB + 22} font-size="12" text-anchor="middle" font-weight={i === today ? 600 : 400} fill={i === today ? "var(--color-text)" : "var(--color-text-3)"} opacity={i >= days.shown ? 0.55 : 1}>{d}</text>
      ))}
    </svg>
  );
}

/** The climb's box: its name, where it stands, the drawing and its key. Where the climb is not drawn (`show` false) there is no box. */
function Hero({ title, c, days, today, line, keyWord, empty, show = true, cards, by = null }: { cards: boolean; by?: string | null; title: string; c: Climb; days: WeekDays; today: number | null; line: string; keyWord: string; empty: string; show?: boolean }) {
  if (!show) return null;
  const label = `Zone 2 and zone 3 to 5 minutes added up day by day: ${n(c.total)} minutes${c.before ? `, with ${line} as a dashed line` : ""}.`;
  const sw = "mr-1.5 inline-block h-2.5 w-2.5 rounded-[2px] align-[-1px]";
  return (
    <Part cards={cards} boxed={BOX} graph="hero">
      <div class="flex items-start justify-between gap-3" data-graph="climb">
        <div class="min-w-0"><p class={head3}>{title}</p><p class={`${small} mt-px`}>Zone 2 and Zone 3–5 minutes, added up day by day</p></div>
        <div class="whitespace-nowrap text-right">
          {c.total > 0 ? <><span class="t-figure text-text">{n(c.total)}</span><span class="ml-1 text-[13px] text-text-2">min</span></> : <span class="text-[13px] text-text-2">{empty}</span>}
          {c.delta != null ? <GainWord delta={c.delta} unit=" min" block by={by} /> : null}
        </div>
      </div>
      <ClimbSvg c={c} days={days} today={today} line={line} narrow={false} label={label} />
      <ClimbSvg c={c} days={days} today={today} line={line} narrow label={label} />
      <div class="mt-0.5 flex flex-wrap gap-x-4 gap-y-1 text-[12px] text-text-2">
        <span><i class={`${sw} bg-z2`} />Zone 2</span>
        <span><i class={`${sw} bg-z3`} />Zone 3–5</span>
        {c.before ? <span><i class="mr-1.5 inline-block w-4 border-t-2 border-dashed border-text-3 align-[3px]" />{keyWord}</span> : null}
      </div>
    </Part>
  );
}

/** The weekly dose as one bar: amber up to the weekly goal and green from it, the guideline's two figures as flags once passed, the stretch before as a tick under it. */
function Dose({ d, row, than, by }: { d: DoseBar; row: DoseRow; than: string; by: string | null }) {
  const pct = (m: number) => Math.min(100, (m / d.scale) * 100);
  const done = d.done ?? 0, over = done >= d.goal;
  const p = d.before != null ? pct(d.before) : null;
  return (
    <div data-graph="dose">
      <div class="flex items-start justify-between gap-3">
        <div class="min-w-0"><p class={head3}>{DONE_LABEL.dose}</p>{!over ? <p class={`${small} mt-px`} data-dose-goal>Weekly goal {n(d.goal)}</p> : null}</div>
        <div class="whitespace-nowrap text-right">
          {row?.figure ? <><span class="t-figure text-text">{row.figure}</span><span class="ml-1 text-[13px] text-text-2">{row.unit}</span></> : <span class="text-[13px] text-text-2">{NOTHING_YET}</span>}
          {d.delta != null ? <GainWord delta={d.delta} block by={by} /> : null}
        </div>
      </div>
      <div class="relative mt-1 pt-[22px]" aria-hidden="true">
        {d.marks.map((m, i) => {
          // a flag near the bar's far end flies back over the bar, so it stays in the box
          const colour = MARK_COLOURS[i % MARK_COLOURS.length], back = pct(m) > 85;
          return (
            <span key={m} class="absolute top-0.5 h-8 w-0.5 rounded-[1px]" style={{ left: `${pct(m)}%`, background: colour, color: colour }} data-dose-mark>
              <span class={`absolute top-0 h-0 w-0 border-y-[5px] border-y-transparent ${back ? "right-0.5 border-r-[10px]" : "left-0.5 border-l-[10px]"}`} style={back ? { borderRightColor: colour } : { borderLeftColor: colour }} />
              <span class={`absolute top-[-3px] whitespace-nowrap text-[11px] font-semibold leading-none ${back ? "right-[15px]" : "left-[15px]"}`} style={{ fontFamily: "var(--font-mono)" }}>{n(m)}</span>
            </span>
          );
        })}
        <div class="h-3 overflow-hidden rounded-[6px] bg-alt">
          <div class={`h-full ${over ? "bg-good" : ""} ${pct(done) >= 100 ? "rounded-[6px]" : "rounded-l-[6px]"}`} style={{ width: `${pct(done)}%`, ...(over ? {} : { background: AMBER }) }} data-dose-fill={over ? "over" : "under"} />
        </div>
      </div>
      <div class="relative h-[22px] text-[12px] text-text-2">
        {p != null ? (
          <>
            <span class="absolute top-0.5 h-[7px] w-0.5 bg-text" style={{ left: `${p}%` }} aria-hidden="true" />
            {/* the words slide under their tick by the same share of their own width, so they never leave the box at either end */}
            <span class="absolute top-[9px] whitespace-nowrap leading-none" style={{ left: `${p}%`, transform: `translateX(-${p}%)` }} data-dose-before>{than} <span class="tabular-nums">{n(d.before!)}</span></span>
          </>
        ) : null}
      </div>
    </div>
  );
}
type DoseRow = DoneRow | undefined;

// ── a week, Monday to Sunday ──

/** The one line for what is not drawn day by day (weekGraphs.ts leftOutLine). */
function LeftOut({ line }: { line: string | null }) {
  return line ? <p class={`${small} mt-2`} data-graph="left-out">{line}</p> : null;
}

/** The day whose number is on show: one row's one day. */
type Hot = { k: DayKey; i: number } | null;
/**
 * One day's number at a time. A mouse shows it by resting on a day and puts it away by leaving; a finger shows it with
 * a tap, and a tap anywhere off the strips puts it away (a phone has no pointer to move off).
 */
function useHot(): [Hot, (h: Hot) => void] {
  const [hot, setHot] = useState<Hot>(null);
  useEffect(() => {
    if (!hot) return;
    const away = (e: Event) => { if (!(e.target as Element | null)?.closest?.("[data-day]")) setHot(null); };
    document.addEventListener("pointerdown", away);
    return () => document.removeEventListener("pointerdown", away);
  }, [hot]);
  return [hot, setHot];
}
/** A day's number over its bar: the day, the figure, its unit; "None" for a day with none. At the strip's two ends it keeps inside the strip. */
function DayTip({ day, v, unit, lift, at }: { day: string; v: number; unit: string; lift: number; at: "start" | "mid" | "end" }) {
  const side = at === "start" ? "left-0" : at === "end" ? "right-0" : "left-1/2 -translate-x-1/2";
  return (
    <span class={`pointer-events-none absolute z-10 flex items-baseline gap-1 whitespace-nowrap rounded-[8px] border border-border-strong bg-card px-2 py-1 shadow-sm ${side}`} style={{ bottom: `${lift}px` }} data-day-tip>
      <span class="text-[12px] text-text-2">{day}</span>
      {v > 0 ? <><span class="t-figure-row text-text">{n(v)}</span><span class="text-[12px] text-text-2">{unit}</span></> : <span class="text-[13px] text-text-2">{NONE}</span>}
    </span>
  );
}

/** One of the five across a week's seven days: a bar a day, a short dash for a day with none, a dot for a day still to come. A day that has come shows its number (useHot). */
function DayStrip({ k, days, today, wide, last, hot, onHot }: { k: DayKey; days: WeekDays; today: number | null; wide: boolean; last: boolean; hot: Hot; onHot: (h: Hot) => void }) {
  const values = days.values[k], max = Math.max(1, ...values), unit = k === "steps" ? "steps" : "min", end = days.names.length - 1;
  return (
    <span class={`grid grid-cols-7 ${wide ? STRIP_BARE : STRIP}`} role="img" aria-label={`${DONE_LABEL[k]}, day by day: ${days.names.slice(0, days.shown).map((d, i) => `${d} ${n(values[i])}`).join(", ")}`}>
      {days.names.map((d, i) => {
        const v = i < days.shown ? values[i] : null, tall = v != null && v > 0 ? Math.max(4, Math.round((v / max) * 44)) : 2;
        const on = hot?.k === k && hot.i === i;
        return (
          <span key={i} class={`${SLOT} ${i === today ? `bg-accent-fill ${last ? "rounded-b-[6px]" : ""}` : ""}`} data-day={v == null ? "ahead" : v > 0 ? "some" : "none"}
            onPointerEnter={v == null ? undefined : (e) => { if (e.pointerType === "mouse") onHot({ k, i }); }}
            onPointerLeave={v == null ? undefined : (e) => { if (e.pointerType === "mouse") onHot(null); }}
            onPointerDown={v == null ? undefined : (e) => { if (e.pointerType !== "mouse") onHot(on ? null : { k, i }); }}>
            {v == null ? <span class={DOT} /> : v > 0 ? <span class={`absolute bottom-[9px] left-1/2 -translate-x-1/2 rounded-t-[3px] ${wide ? "w-[26px]" : "w-[18px]"} ${TINT[k]}`} style={{ height: `${tall}px` }} /> : <span class={DASH} />}
            {on && v != null ? <DayTip day={d} v={v} unit={unit} lift={9 + tall + 5} at={i === 0 ? "start" : i === end ? "end" : "mid"} /> : null}
          </span>
        );
      })}
    </span>
  );
}
/** The days' names over the strips; today's is marked, and a day still to come is quieter. */
function DayAxis({ days, today, wide }: { days: WeekDays; today: number | null; wide: boolean }) {
  return (
    <div class={`${wide ? ROW_BARE : ROW} border-t-0`}>
      <span class={`grid grid-cols-7 ${wide ? "@[600px]:col-start-2" : "col-span-2 @[600px]:col-span-1 @[600px]:col-start-2"}`} aria-hidden="true">
        {days.names.map((d, i) => <span key={i} class={`h-[22px] text-center text-[12px] leading-[22px] ${i === today ? "rounded-t-[6px] bg-accent-fill font-semibold text-accent-text" : "text-text-3"} ${i >= days.shown ? "opacity-55" : ""}`}>{d}</span>)}
      </span>
    </div>
  );
}

/**
 * "This week", in the order of Past weeks: the weekly dose, steps and the zones day by day, the climb the two training
 * zones add up to, then strength. `rows` are weekDone's six; the dose is the bar in its box and not a sixth row (the
 * founder: "Weekly dose can be removed from below the strength line as its duplicated"). Where the climb is not drawn
 * the five rows stay in one block.
 */
export function ThisWeekGraphs({ g, rows, sub, cards = false }: { g: WeekGraph; rows: DoneRow[]; sub: Record<DoneKey, string>; cards?: boolean }) {
  const rowOf = (k: DoneKey) => rows.find((r) => r.key === k);
  const [hot, setHot] = useHot();
  // the rows that come after the climb, and those before it; with no climb drawn they stay together
  const after = g.drawn.climb ? DAY_KEYS.filter((k) => AFTER_CLIMB.includes(k)) : [];
  const lead = DAY_KEYS.filter((k) => !after.includes(k));
  // a block of rows under its own line of days; today's column ends at the block's last strip
  const block = (keys: DayKey[]) => {
    const strips = keys.filter((k) => g.drawn.strips[k]);
    return (
      <div>
        {strips.length ? <DayAxis days={g.days} today={g.today} wide={false} /> : null}
        {keys.map((k) => {
          const r = rowOf(k), gain = g.gains[k];
          return (
            <div key={k} class={ROW} data-done={k}>
              <Name k={k} sub={sub[k]} />
              {/* a row whose days are not drawn keeps its figure; the gap under it stands in for the strip where the row is two lines tall */}
              {g.drawn.strips[k] ? <DayStrip k={k} days={g.days} today={g.today} wide={false} last={k === strips[strips.length - 1]} hot={hot} onHot={setHot} /> : <span class="col-span-2 row-start-2 h-2.5 @[600px]:hidden" />}
              <span class={VALUE}>
                {r ? <Figure r={r} empty={NOTHING_YET} /> : null}
                {gain ? <GainBar g={gain} tint={TINT[k]} blocks={k === "strength"} beside={g.beside} /> : null}
              </span>
            </div>
          );
        })}
      </div>
    );
  };
  return (
    <div class={cards ? "flex flex-col gap-4" : "@container flex flex-col gap-5"} data-five="week-graphs">
      <Part cards={cards} boxed={BOX} graph="dose-box">
        <Dose d={g.dose} row={rowOf("dose")} than={g.than} by={g.by} />
      </Part>
      <Part cards={cards} boxed="flex flex-col gap-1.5" graph="days">
        <span class={head3}>Day by day</span>
        {/* with no full day yet there is no bar to explain: one line says when there will be */}
        {g.waits ? <p class={small} data-graph="waits">{WAITS}</p> : <Legend base={g.beside} />}
        {block(lead)}
        {after.length ? null : <LeftOut line={g.drawn.line} />}
      </Part>
      <Hero cards={cards} title="This week's climb" c={g.climb} days={g.days} today={g.today} line={g.line} keyWord="Last week" empty={NOTHING_YET} show={g.drawn.climb} by={g.by} />
      {after.length ? (
        <Part cards={cards} graph="days-after">
          {block(after)}
          <LeftOut line={g.drawn.line} />
        </Part>
      ) : null}
    </div>
  );
}

// ── past weeks ──

/** One of the six across the numbered weeks: a hollow bar for the week before week 1, a bar a finished week, a dot for one not over. */
function WeekStrip({ k, g, chosen, onChoose }: { k: DoneKey; g: PastGraph; chosen: number; onChoose: (week: number) => void }) {
  const s = stripOf(g, k), blocks = k === "strength";
  const pitch = Math.min(10, 48 / s.max), tall = Math.max(2, pitch - 2);
  const mark = (v: number | null, look: "before" | "on" | "off") => {
    if (v == null || !(v > 0)) return <span class={DOT} />;
    const paint = look === "before" ? "border-[1.5px] border-dashed border-border-strong" : `${TINT[k]} ${look === "off" ? "opacity-45" : ""}`;
    if (blocks) return <>{Array.from({ length: Math.round(v) }, (_, j) => <span key={j} class={`absolute left-1/2 w-3 max-w-[70%] -translate-x-1/2 rounded-[2px] ${paint}`} style={{ bottom: `${9 + j * pitch}px`, height: `${tall}px` }} />)}</>;
    return <span class={`absolute bottom-[9px] left-1/2 w-3 max-w-[70%] -translate-x-1/2 rounded-t-[2px] ${paint} ${look === "before" ? "border-b-0" : ""}`} style={{ height: `${Math.max(3, Math.round((v / s.max) * 44))}px` }} />;
  };
  return (
    <span class={`grid ${STRIP}`} style={{ gridTemplateColumns: `repeat(${g.weeks.length + 1}, minmax(0, 1fr))` }}>
      <span class={SLOT} title={s.before != null ? `The week before week 1: ${n(s.before)}` : "The week before week 1"} data-week-slot="before">{mark(s.before, "before")}</span>
      {g.weeks.map((w, i) => {
        const v = s.weeks[i], on = w.week === chosen;
        return w.finished
          ? <span key={w.week} class={`${SLOT} cursor-pointer hover:bg-accent/5 ${on ? "bg-accent-fill" : ""}`} onClick={() => onChoose(w.week)} title={`Week ${w.week}: ${v == null ? "none" : n(v)}`} data-week-slot={w.week}>{mark(v, on ? "on" : "off")}</span>
          : <span key={w.week} class={SLOT} title={`Week ${w.week}`} data-week-slot={w.week}><span class={DOT} /></span>;
      })}
    </span>
  );
}
/** The weeks' numbers over the strips: a finished week's is a button that chooses it. */
function WeekAxis({ g, chosen, onChoose }: { g: PastGraph; chosen: number; onChoose: (week: number) => void }) {
  const few = g.weeks.length <= 14;
  return (
    <div class={`${ROW} border-t-0`}>
      <span class="col-span-2 grid @[600px]:col-span-1 @[600px]:col-start-2" style={{ gridTemplateColumns: `repeat(${g.weeks.length + 1}, minmax(0, 1fr))` }} role="group" aria-label="Choose a week">
        <span />
        {g.weeks.map((w) => {
          const on = w.week === chosen, face = `h-[26px] text-center text-[11px] leading-[26px] tabular-nums ${on ? "rounded-t-[6px] bg-accent-fill font-semibold text-accent-text" : "text-text-3"}`;
          const word = few || on || w.week % 2 === 0 ? w.week : "";
          return w.finished
            ? <button type="button" key={w.week} class={`${face} cursor-pointer p-0 hover:text-text`} aria-pressed={on} aria-label={`Week ${w.week}`} onClick={() => onChoose(w.week)} data-week-pick={w.week}>{word}</button>
            : <span key={w.week} class={`${face} opacity-55`}>{word}</span>;
        })}
      </span>
    </div>
  );
}

/**
 * "Past weeks": six strips across the numbered weeks, one week chosen. `sessions` draws a week's sessions the way the
 * page draws this week's. Nothing is drawn until a week has finished: the page says so in its place.
 */
export function PastWeekGraphs({ g, horizon, person, sub, owner, sessions, cards = false }: {
  cards?: boolean; g: PastGraph; horizon: HorizonLike; person: Person; sub: Record<DoneKey, string>; owner: boolean; sessions: (rows: SessionRow[]) => ComponentChildren;
}) {
  const latest = g.finished[g.finished.length - 1];
  const [picked, setPicked] = useState<number | null>(null);
  const [open, setOpen] = useState(false);
  const [hot, setHot] = useHot();
  const chosen = picked != null && g.finished.includes(picked) ? picked : latest;
  const week = g.weeks.find((w) => w.week === chosen);
  const v = useMemo(() => (week ? pastWeekGraph({ horizon, person, week }) : null), [horizon, person, week?.week, week?.from]);
  if (!week || !v) return null;
  const at = g.finished.indexOf(chosen), earlier = g.finished[at - 1], later = g.finished[at + 1];
  const rowOf = (k: DoneKey) => v.rows.find((r) => r.key === k);
  const strips = DAY_KEYS.filter((k) => v.drawn.strips[k]);
  // an opened week: the days that come after the climb, and those before it; with no climb drawn they stay together
  const after = v.drawn.climb ? strips.filter((k) => AFTER_CLIMB.includes(k)) : [];
  const lead = strips.filter((k) => !after.includes(k));
  const dayRow = (k: DayKey) => (
    <div key={k} class={ROW_BARE} data-done={k}>
      <Name k={k} sub={sub[k]} />
      <DayStrip k={k} days={v.days} today={null} wide last={false} hot={hot} onHot={setHot} />
    </div>
  );
  const step = "inline-flex min-h-10 min-w-10 items-center justify-center rounded-[8px] border border-border-strong bg-card px-3 text-[14px] text-text disabled:opacity-40";
  return (
    <div class={cards ? "flex flex-col gap-4" : "@container flex flex-col gap-4"} data-five="past-graphs">
      <Part cards={cards} boxed="flex flex-col gap-1.5" graph="weeks">
        <span class={head3}>Week by week</span>
        <p class={small}>Press a week. The figures on the right are that week's.</p>
        <Legend base={v.beside} />
        <div>
          <WeekAxis g={g} chosen={chosen} onChoose={setPicked} />
          {PAST_ORDER.map((k) => {
            const r = rowOf(k), gain = v.gains[k];
            return (
              <div key={k} class={ROW} data-done={k}>
                <Name k={k} sub={sub[k]} />
                <WeekStrip k={k} g={g} chosen={chosen} onChoose={setPicked} />
                <span class={VALUE}>
                  {r ? <Figure r={r} empty={NONE} /> : null}
                  {gain ? <GainBar g={gain} tint={TINT[k]} blocks={k === "strength"} beside={v.beside} /> : null}
                </span>
              </div>
            );
          })}
        </div>
      </Part>
      <div class={cards ? "@container rounded-[16px] border border-border bg-card p-3 sm:pl-5" : "rounded-[12px] border border-border bg-alt px-3.5 py-3"}>
      <div class="flex flex-wrap items-center justify-between gap-2.5" data-graph="chosen" data-week={week.week}>
        <span class="min-w-0 flex-1 text-[15px] text-text"><b class="font-semibold">Week {week.week}</b> · {week.dates}</span>
        <span class="flex gap-1.5">
          <button type="button" class={step} disabled={earlier == null} aria-label="The week before" onClick={() => earlier != null && setPicked(earlier)}>‹</button>
          <button type="button" class={step} disabled={later == null} aria-label="The week after" onClick={() => later != null && setPicked(later)}>›</button>
        </span>
        {/* on its own line where the card is narrow, so its words stay on one */}
        <button type="button" class={`${step} w-full whitespace-nowrap font-medium @[600px]:w-auto`} aria-expanded={open} onClick={() => setOpen(!open)} data-graph="open-week">{open ? "Close the week" : "Open the week, day by day"}</button>
      </div>
      </div>
      {open ? (
        <div class={`flex flex-col ${cards ? "gap-4" : "gap-5"}`} data-graph="week-open">
          <Part cards={cards} boxed="flex flex-col gap-1.5" graph="days">
            <span class={head3}>Day by day</span>
            {lead.length ? (
              <div>
                <DayAxis days={v.days} today={null} wide />
                {lead.map(dayRow)}
              </div>
            ) : null}
            {after.length ? null : <LeftOut line={v.drawn.line} />}
          </Part>
          <Hero cards={cards} title="The week's climb" c={v.climb} days={v.days} today={null} line="the week before" keyWord="The week before" empty={NONE} show={v.drawn.climb} by={v.by} />
          {after.length ? (
            <Part cards={cards} graph="days-after">
              <DayAxis days={v.days} today={null} wide />
              {after.map(dayRow)}
              <LeftOut line={v.drawn.line} />
            </Part>
          ) : null}
          <Part cards={cards} boxed="flex flex-col gap-2 border-t border-border pt-4" graph="week-sessions">
            <span class={head3}>{owner ? "Your sessions that week" : "Sessions that week"}</span>
            {sessions(v.sessions)}
          </Part>
        </div>
      ) : null}
    </div>
  );
}
