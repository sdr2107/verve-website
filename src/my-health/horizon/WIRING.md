# Horizon: wiring it into the My health page

Three new files carry the feature; the page needs a pane, a mount, a tab and its sub-links.

| File | What it is |
|---|---|
| `src/my-health/horizon/derive.ts` | The arithmetic: the marker catalogue, the latest reading of each, pace, the implied pace note, adherence, the Guide's draft plan, the road, the check-in's inputs. Pure; `tests/horizon.test.mjs`. |
| `src/my-health/horizon/api.ts` | The rows (`horizons`, `horizon_targets`, `horizon_plans`, `horizon_checkins`) and the edge function `horizon` (start, check-in) with the error mapping. |
| `src/my-health/views/Horizon.tsx` | The Preact view: board 14 (the horizon in view) and board 15 (the set-up), one mount. |

## The Guide's plan (13 November 2026)

| File | What it is |
|---|---|
| `src/data/plan-rules.ts` | Every rule the plan is worked out from, with its source and how well it was checked. |
| `src/my-health/horizon/guidePlan.ts` | The plan's arithmetic and its fixed sentences: the three questions, the climb, where a person is on it, the changes on offer, the chat's inputs. Pure; `tests/guide-plan.test.mjs`. The horizon function copies it. |
| `src/my-health/horizon/access.ts` | What the account may do: Pro, or the one free week. Pure. |
| `src/my-health/views/GuidePlan.tsx` | The offer (three questions, then the draft), the plan in use, the chat. Mounted inside Horizon's plan card. |

The plan is kept in `horizon_plans.guide`, the answers in `horizon_screens` (the person's alone), the chat in `horizon_asks`
(METTracker `supabase/migrations/20261114_horizon_guide_plan.sql`). Until that file is run the page shows the plan card as it
was: `guidePlanReady()` asks once whether the column is there. The chat is the function's `ask` action. No model writes the
plan; the model speaks only in the chat, from the figures `askInputs()` gives it.

## A finished week, a week won back, a number that can be changed (14 November 2026)

Boards 09 and 10 of the canvas "Verve, the Guide's plan". All of it is arithmetic and fixed words in `guidePlan.ts`; nothing
new is stored except two optional fields in `horizon_plans.guide`, so no migration is needed.

| What | Where |
|---|---|
| The week just finished, line by line, with where a zone 2 gap went and what it does to the plan | `guidePlan().review`; the "Last week" tab |
| Every week of the plan, done over asked | `guidePlan().climb[i].done` and `.short`; the table on "The climb" (or "The weeks" when nothing climbs) |
| A week won back | `progressOf()`: behind its first line, a week that also covers the next step is not asked that step twice. Zone 2 only, never past the first line |
| What the plan does for each target | `guidePlan().answers` |
| Changing the zone 2 number, or any target | `Changer` in `GuidePlan.tsx`; "Change" on a row of the targets table; `api.ts updateTarget` |
| A change never rewrites a week behind the person | `freezeOf()` writes `guide.past` (what each finished week asked) and, for a number the plan follows (`PLAN_MARKERS`), `guide.leg` (the week it was changed in keeps its figures and the climb goes on from it) |
| One typical week for the set-up, the table and the plan | `derive.ts typicalWeek()`; `baseOf()` reads it |
| Fitness is one marker | `derive.ts openTargets()` reads a VO₂max target as Fitness; `TARGET_MARKERS` no longer offers VO₂max |

The horizon function copies `derive.ts`, `guidePlan.ts` and `plan-rules.ts`: after a change here, run
`tools/sync-horizon-web.sh <this commit>` in METTracker and deploy `horizon`, or the check-in's lines and the chat's figures
lag the page.

## The pane

In `src/pages/my-health.astro`, beside the other panes, present from the first byte:

```html
<section id="tab-horizon" hidden>
  <div id="horizonroot"></div>
</section>
```

`setTab("horizon")` shows it like the others (the key is `horizon`; hashes `#horizon`, `#horizon-<id>`, `#horizon-new`).

## The mount

Where the other views are mounted (the end of the page script):

```ts
import { mountHorizon } from "../my-health/views/Horizon.tsx";

const horizonView = mountHorizon($("horizonroot"), {
  supabase: supabase as any,
  personId: () => person?.id ?? null,            // the person whose page is open
  userId: () => session?.user?.id ?? null,       // optional; the view falls back to the session
  derived: () => derived.value,                  // the PersonData signal from ../my-health/state.ts
  isOwner: () => !!person && (person.self || person.mine), // the owner writes; a coach reads and writes the plan
  goTab: (t) => setTab(t),
  onHorizons: (list) => drawHorizonSubLinks(list), // the sidebar's sub-links, below
});
```

Call `horizonView.refresh()` after the document is refreshed (the end of `refresh()`), after a person switch, and after `setTab("horizon")`. Call `horizonView.open(location.hash)` from the hash handling when the hash starts with `#horizon` (and once at boot).

## The tab and its sub-links

The Horizon tab sits after In depth, with the `Pro` badge, in the static markup. Its sub-links are the open horizons and "Set another":

```ts
function drawHorizonSubLinks(list: { id: string; title: string; ends_on: string }[]) {
  const el = $("horizonsubs");                   // a <div data-sub="horizon"> under the tab, present from the first byte
  el.innerHTML = [
    ...list.map((h) => `<a class="sub" href="#horizon-${h.id}">${esc(h.title.split(",")[0].split(" ").slice(0, 2).join(" "))} · ${dayMonth(h.ends_on)}</a>`),
    `<a class="sub" href="#horizon-new">${list.length ? "Set another" : "Set a horizon"}</a>`,
  ].join("");
}
```

The sub-links follow the active tab like Overview's and In depth's (`data-active-tab` on the nav); nothing here is added by a loader except the names, and the slot has a fixed height until they arrive. Inside the pane the sections carry `#horizon-targets`, `#horizon-plan` and `#horizon-checkin` for "Boston · 18 April", "The plan" and "Check-ins" if those three sub-links are wanted as on the canvas.

## Pro

No client flag decides it. The function answers `402 pro_required` to `start` and `checkin`; the view then shows the Pro card (the board's words, a link to `/plans`, "Not now" back to Overview) in place of the pane. A person with an open horizon is Pro by that fact and sees it read-only even after a lapse (the rows are theirs under RLS). A coach never meets the gate: they only read, and write the plan.

`412 consent_required` shows the consent box (the same `ai_consent.summary_at` row the Guide's read sets) and retries. `429` says today's allowance is used up. `409 horizon_closed` and `503` ("The Guide is not available right now") are lines, not cards.

## Messages

When `send_to_coach` is on, the function posts a Messages row (`sender_role` system, `sender_label` Verve, `kind` read, payload `{horizon_id, checkin_id, kind, for_date, on, title, lead}`); the existing Messages view renders it from `on/title/lead`. A later step can link that row to `#horizon-<horizon_id>`.

## Theme names

The view uses the redesign's Tailwind theme colours only: `canvas card alt border border-strong text text-2 text-3 text-4 accent accent-text accent-fill accent-border good caution concern z2 z3 z3-text`, Inter for words and `font-mono` for figures, radii 16 / 10 / full. It renders unstyled on `main` until `global.css` defines them.

## A horizon's weeks (15 November 2026)

A horizon reads from the day it was set. `horizonSpans(h)` in `derive.ts` is the one list of its weeks: the first runs from the start date to that Sunday, the ones after it from Monday to Sunday, the last from the Monday to the end date. A week short at either end has no number (`Span.week` is null): the count starts on the first Monday, so `weekOf` and a plan's weeks carry the same count.

- **A weekly target** (`pacesOf`): the figure in the table is the week in progress (`Pace.week`, from `weekSoFar`), counted from the horizon's own days. The pace word is read from the full weeks that have ended (`fullWeeksSoFar`); before the first one ends it is "No full week yet". A week from before the horizon is never read. The start column keeps the stored start value, which is the week before the horizon.
- **A short week's figures** (`spanFigures`): the app's week row holds the whole calendar week, so a short week is counted from its own days: the dose, the sessions and the strength sessions from the sessions, the zone minutes from the app's own days (`daily_signals.zone2_min`, `zone3_min`, which add up to its week row).
- **A rolling average** (steps, resting heart rate and the other daily markers) keeps its window and names its days (`Pace.window`): it is a level, not a week's total.
- **The check-in's week** (`checkinInputs().week`): the horizon week that has just ended, with `from`, `to`, `days` and `short`. A hand-written plan's weekly counts are read against a full week only.

The function vendors `derive.ts`: re-sync it after this lands (`tools/sync-horizon-web.sh` in METTracker).

## Horizon as a programme (16 November 2026)

Canvas "Verve, Horizon as a programme", boards 04 to 08. Built on the founder's word for **test accounts only**: the set-up is offered to an account in `programme_testers` and to nobody else, and its cards are drawn only on a horizon that carries `horizons.programme`. For everyone else the page is as it was. The offer, its credit and any price are not in this repository.

| File | What it is |
|---|---|
| `src/data/programme.ts` | The four goals and the markers each ticks; what studies report beside each number, each with its paper and how it was read (`checked`); the fitness doors and how far off each can be; the figures a weight number is read against. |
| `src/my-health/horizon/programme.ts` | The arithmetic: what the page already reads, the pace a weight number implies, three signs for fat or muscle, the calls kept. Pure; `tests/programme.test.mjs`. |
| `src/my-health/views/Programme.tsx` | The set-up (`ProgrammeSetup`), the goal and the person's words above the numbers, the weight card, the call sheet. Mounted by `Horizon.tsx`. |

Four rules it keeps: the person sets every number (a goal ticks markers and fills no field); measured before asked; one fitness method from start to end; reached is worked out by the page.

What `derive.ts` gained, and the horizon function must copy (`tools/sync-horizon-web.sh`, which now also needs `data/programme.ts`):

- **A number that is held** (`Target.mode`): `floor` (at least), `ceiling` (at most), `band` (between `low_value` and the number). A weekly marker set as a floor is read like the dose, by the full weeks that reached it (`isStanding`). Any other held number has no line to the date: it is "Held", "Inside your band", or under or over by the gap (`isHeld`, `paceOf`). A move from the start smaller than two readings of one person differ by is not a change (`noChangeOf`: 5 kg for grip, 5% for a fitness test).
- **Fitness by its door** (`Target.method`, `doorOfMethod`, `fitnessBy`): a fitness target kept to a method is read, paced, moved and judged on the date by that method's readings alone. A newer reading by another method rides on the row as `Pace.other`: shown, never compared. A test at its number is "At your number", not "Reached", while the move is inside 5% of the start.

Stored (METTracker `supabase/migrations/20261116_horizon_programme.sql`): `horizons.programme` (jsonb), `horizon_targets.mode`, `.low_value`, `.method`, the table `horizon_weeks` (one row a week: the person's answer when a week fell short, the call and the three lines kept after it; both sides read and write. Its `away` column is no longer written or read: see the pause, below) and `programme_testers`. The function's `start` does not take the new fields: the page writes them after the horizon is set, under the owner's row-level security.

Two more pieces ride with it. `src/pages/horizon.astro` is the way in (board 03): five questions that end in "Set a three-month horizon". It is linked from nowhere and marked `noindex` while it is tried; its answers stay in the browser (`localStorage["verve-way-in"]`) until the set-up reads them. And the group page mounts `mountMondayList` (board 11): for a coach, one row for each client who shares a programme horizon, read from `horizons`, `horizon_weeks` and the latest Monday check-in under row-level security. It draws nothing when no client has one.

**A panel for test accounts.** `views/TesterPanel.tsx` draws a row of `programme_panels`, a table only an account in `programme_testers` can read. The row's words are not in this repository: the file draws whatever the row holds and puts a horizon's own counts into its sentences (`horizon/facts.ts`: targets that read reached today, calls kept, plan weeks kept). It is mounted on a programme horizon for its owner (key `horizon`) and on `/plans` for a signed-in account (key `plans`). With no row, or for anyone not on the list, it draws nothing.

Not built here: the person adding a waist or a grip reading on the website (they come from the app), a distance marker for the marathon goal, and the Guide's rules for a marathon (a coach writes that plan).

## A pause, and deleting (17 November 2026)

Canvas "Verve, Horizon as a programme", board 13. The founder's rule: a horizon can be paused for one week, for illness, travel or anything else. Nothing in the paused week is asked or judged, the date moves seven days later, and the person is not behind for it. The plan they pay for runs on. Three additions he agreed the next day: the pause can reach back to the week that has just ended, until the following Sunday; a horizon has one pause for every three months it was set for (one, two, four), and at most two side by side; on the marathon goal the date stays and the plan closes up by a week.

| File | What it is |
|---|---|
| `src/my-health/horizon/pause.ts` | THE ONE RULE: how many pauses a horizon has, which weeks can be set aside today, and what a pause writes. Pure; `tests/pause.test.mjs`. The page asks it what to offer; the horizon function asks it before it writes. |
| `src/my-health/horizon/derive.ts` | How a paused week is read. `HorizonLike.pauses` is the Mondays set aside; `horizonSpans` lists such a week with `paused` set and `full` not, and no number. Every reader that judges a week already asks `full`, so none of them needed to learn about a pause. |

What follows from the one list, with nothing else changed: the week count stays what it was (the weeks after a pause keep their numbers); a weekly target is read from the weeks that are judged; the calls are counted over the weeks that are judged; the Guide's plan (`horizonMondays`) does not hold the paused week, so the week after it asks what the paused one would have asked.

What was added by hand:

- **The line to the date stands still** (`activeDays`, `elapsedShare`): a paused week's days are in neither count, so a number to reach is exactly as far along on the Monday after a pause as it was on the Monday the pause began.
- **The page says "Paused this week"** in each pace word's place while today is in a paused week (`Pace.paused`, `PAUSED_WORD`). The word itself is kept: the Monday check-in written that morning reads the week before, as usual.
- **The Monday after**, the check-in is two fixed lines written by no model (`pausedCheckinLines`: "The week", "The date"), and the Guide is shown no figure of the paused week (`guideView`).
- **The Guide's plan in a paused week** is shown as it will stand on the Monday it picks up again (`guidePlan`, `GuidePlanView.paused`): the week before the pause is finished and judged, nothing is asked, and "so far" is empty.
- **"A week away" is gone.** Travel or illness used to mark a week away, with no limit and the date unmoved. `WAYS` is now a note for the call and nothing more; `AWAY_WAYS` and `isAwayWay` are removed. The pause is the only way a week is set aside.

Stored (METTracker `supabase/migrations/20261117_horizon_pause.sql`): `horizons.pauses` (the Mondays) and `horizons.ends_on_set` (the date as first set, once a pause has moved it). The page never writes either: the database refuses both to a signed-in person, and the function's `pause` action is their only writer, after `pause.ts` has agreed. So "once" is kept by the server. Both columns are read with the row; before that file is run they are absent, which reads as never paused.

**Offered to test accounts only**, like the rest of the programme: the page shows "Pause for a week" to an owner in `programme_testers`, and the function checks the same list. What the pause must say about payment is with the lawyers.

**"Stop this horizon" became "Delete this horizon"**, for every account. Stopping only set `closed_at`: the horizon left the page and every row stayed where nobody saw it again. Deleting removes the horizon's row, and with it its targets, plan, check-ins, questions, week notes and three health answers (each of those tables is tied to the horizon and goes with it). The person's readings are not the horizon's and are not touched. A horizon read to its date can be deleted the same way. The one free week of a Free account is kept apart from the horizon it began on (the function's `horizon_first`), so deleting a horizon does not hand the week back.

Not changed: the date and the starting numbers of a horizon can still be written by its owner under row-level security. Before anything is earned on a horizon's outcome they need the same lock the pause has.

## A day, a midweek note, a typed fitness test, a diet chart (17 November 2026)

Canvas "Verve, Horizon as a programme", boards 14 to 17. Built for test accounts (`programme_testers`), like the rest of
the programme. Tables and the one new column: METTracker `supabase/migrations/20261118_horizon_days_midweek_chart.sql`.

- **A day to be ready for** (`../../data/programme.ts` DAYS, `programme.ts` dayCount / dayKindOf). The set-up's first
  question. A day sets the horizon's date and says which goals are offered first; it may add markers to the goal's own
  (`goalDraft(goal, canFollow, adds)`). It fills no field. The horizon's `title` is the KIND of day ("A wedding"), which
  a coach and the Guide may read. A name the person gives the day is kept in `horizon_days`, which only its owner
  reads, and never on the horizon's row. A day cannot move, so `pause.ts pauseMovesDate` is false for it: a paused week
  is set aside and the plan closes up. Under `DAY_FEWEST_FULL_WEEKS` full weeks the draft offers only `WEEK_COUNTED`.
- **The midweek note** (`midweek.ts midweekOf`). Thursday's four lines, read to Wednesday night, counted from the days
  (`derive.ts countedFigures`, never the app's week row, which may hold Thursday). No model. Null before Thursday and
  in a week that is not judged. What the week asks is `askedOf`: the plan's lines when there are any, else the weekly
  numbers the person set. Drawn on the horizon's page (`views/Beside.tsx MidweekCard`) and first in The Guide
  (`views/Reads.ts midweekBlock`), from the same function. The switch is `horizons.checkin_midweek` (absent reads as on).
- **A fitness test, typed or read** (`fitnessEntry.ts`, `views/FitnessEntry.tsx`). The set-up asks how fitness will be
  measured: `FITNESS_TESTS`, the surest first. A result is typed into one card, or read from a report by the page
  (`state.ts actions.readFile`, the `report-parser` function's `exercise_test`). THE EQUATIONS ARE THE APP'S:
  `src/vendor/app/crfEquations.ts` is copied word for word by `tools/sync-app-equations.mjs`, with the app's table of
  worked examples, and both repositories test against that table. Nothing in `src/vendor/app` is edited by hand. The
  reading is one row in the app's own table (`crf_entries`), so Overview, the horizon and the phone read one list. A
  watch's estimate can be typed; it is kept as the device's estimate. The one-mile walk has no door of its own (it
  borrows no other test's error) and is its own family: the set-up lists it beside the six-minute walk.
- **A diet chart** (`chart.ts`, `views/Beside.tsx ChartCard`). Kept in `horizon_charts` as it was read (its own words,
  its own script), with one answer a day in `horizon_chart_days`. Both are the owner's alone. The count is said in
  one sentence (`chartCountWords`) and joined to nothing. `chart.ts` is copied into the horizon function, which adds
  the same sentence to Monday's check-in under the head `CHECKIN_HEADS.chart`, after the model has written, so the
  model never sees it. Nothing is worked out from a chart, and the Guide's chat still stops at food.
- **The page's first paint** (`views/Horizon.tsx load`, `api.ts rememberedAccess`). The test list and the Guide's plan
  are asked beside the horizons and set with them, so the page is drawn once. The function's answer about access is
  kept for the tab and asked again behind it. The set-up's writes after `start` are sent together.
- **Sharing a chart** (`chart.ts` CHART_SCOPE / chartSharedWith, `../derive/scopes.ts` TEST_SCOPES / offeredScopes;
  17 November 2026). The chart has its own tick where access is given, "Diet chart": the share's scope `chart`. It is
  offered to test accounts only, is in no preset, and starts unticked. The database lets a person with that tick AND
  the horizon's own tick (`activity`) read `horizon_charts` and `horizon_chart_days`, and write neither (METTracker
  `20261119_horizon_chart_share.sql`). So the page never decides who sees a chart: a viewer's page asks for the rows
  and draws `ChartCard readOnly` when the database hands them over, with the count said as "by their own count", and
  the same count for last week on the call sheet. The file the chart was read from is not shared by this tick, and
  the day's name is never shared. Monday's check-in goes to a coach with the chart's line only on a share that
  carries the tick (the function's `lines.ts checkinFor`).

## The set-up as cards, added markers, watched markers (18 November 2026)

Canvas "Verve, Horizon as a programme", boards 18 and 19. Built on the founder's word of 18 November 2026, for test
accounts only, like the rest of the programme's set-up.

- **One card at a time** (`setupCards.ts`, `views/Programme.tsx ProgrammeSetup`). Seven cards: the day, what for, who
  writes, what the page reads, the three things, beside it, and the numbers, which get the whole page. `cardNeeds`
  holds the one answer each card needs before Next lights. `reachOf` says how far a person may open, so no card is
  reached by its address alone and a card already seen opens again from the rail. Each card has an address
  (`#horizon-new-4`; `cardOfRoute`, `routeOfCard`), so the browser's own Back is one card back. The card's own Back
  opens the card before as a new step and never asks the browser to step back, so it cannot leave the set-up.
  Horizon's pane puts a
  `#horizon…` address on itself on `popstate` (`views/Horizon.tsx`), because the page leaves a bare `#horizon` alone.
  The answers are kept for the tab (`loadSetup`, `saveSetup`: sessionStorage `verve-horizon-setup`) and cleared when
  the horizon is kept or the set-up is left. NOTHING IS ON THE ACCOUNT BEFORE "KEEP THIS HORIZON", with one exception
  the card says aloud: a diet chart's file is filed with the reports when it is read, as every upload is.
- **Beside it: the sixth card.** A coach's email and ticks, and a diet chart. The ticks are Settings' own for a coach
  plus "Diet chart", unticked (`../derive/scopes.ts`). The invitation is sent on the last press, after the horizon is
  kept, by the page's one road for an invitation (`state.ts actions.invite`; `my-health.astro inviteTo`, which the
  access sheet's form also calls). The chart is read and checked on the card (`views/Beside.tsx readChartFile`,
  `ChartCheck`, shared with the horizon's page) and joins the horizon on the last press. The card is optional until a
  coach was chosen to write or edit the week and nobody shares the page far enough to see a horizon: then it asks for
  the email, or for "invite them later".
- **Add a marker** (`watch.ts addChoices`, `views/Watched.tsx AddMarkerPanel`). The draft lists the goal's markers,
  and the person can add any other: eight often added first, then the rest by group. How one is held is the three
  ways a programme horizon already has: reach, hold (at least, at most, between two), watch. The picker opens on the
  way that suits the marker (`opensOn`) and fills no field in. On a day under four full weeks away, a marker a week
  cannot count takes no number and can only be watched (`waysFor`). An added marker with a number is an ordinary
  target (`horizon_targets`), read by everything that reads targets.
- **Watched markers** (`watch.ts`, `views/Watched.tsx WatchedCard`, `api.ts listWatched / keepWatched`). A watched row
  has no number. It is kept in `horizon_watched` (METTracker `20261120_horizon_watched.sql`), which only its owner
  reads: there is no policy for a coach, and the horizon function's role holds no privilege on it, so a watched marker
  cannot reach a check-in, the midweek note, the plan, the chat, a call sheet or the offer's count. That is by the
  table, not by a filter someone could forget. A goal's own watched row (resting heart rate on "Build fitness") is
  now kept there too; before, it was not kept at all. `watchedLine` says the value, the day and what it was, and
  nothing else. Until the table is there (`api.ts watchedReady`) nothing is offered to watch.
- **Blood, to watch only.** A blood marker can be added to watch and in no other way: `waysFor` gives it one way, the
  draft never makes a target of one, and `derive.ts BLOOD_TARGETS_OPEN` is still false. Its watched row also says
  where a move sits against the marker's usual swing, in In depth's own words (`derive.ts swingRead`). It names no
  cause, gives no date for another test and joins the marker to no other number. This is its own question for the
  lawyers (BodyScale-Tracker `legal/horizon-programme-brief.md`, question 68) before anyone but a test account sees it.

None of this changes a file the horizon function copies (`derive.ts`, `guidePlan.ts`, `pause.ts`, `chart.ts`,
`data/programme.ts`), so the function needs no new copy and no deploy.

## Four more markers (18 November 2026)

Added on the founder's word: `sessions_week`, `vigorous_week`, `gait_speed`, `balance` (`derive.ts MARKERS`). Each reads
what the page already shows, by the page's own rule: the Overview's "Workouts" and "Vigorous" by the week
(`WeekFigures.sessions`, and `vigorous`, counted as `derive/activity.ts actsByDay` counts it), and Body's "Walk speed"
and "Single-leg balance" under those names. Vigorous minutes are the minutes of the sessions graded vigorous. They
are not the plan's "harder minutes", which are minutes in the heart-rate zone above zone 2, and the Guide's plan does
not follow them (`guidePlan.ts PLAN_MARKERS` is unchanged). The two weekly counts join `WEEK_COUNTED`.

`derive.ts` and `data/programme.ts` are copied into the horizon function, and the function refuses a marker it does
not know. So the function takes its new copy and is deployed BEFORE this reaches the site: until then a horizon
kept with one of the four is refused with "unknown marker".

## A reading that is not there (18 November 2026)

Canvas "Verve, Horizon as a programme", board 21. For test accounts, in three places, each beside the reading it is
about: card 4 of the set-up, a row of the draft and the picker's chips, and a target on the horizon's page.

- **The doors** (`doors.ts doorsFor`, `views/Doors.tsx`). For each marker: the phone's health store, the app, this
  page, or Settings › Devices. Only the doors that exist for the person are named. The store is the one the app's
  own list names (`derive/arrivals.ts ArrivalList.store`); with no list the page names both and says which holds
  what. WEIGHT AND WAIST NAME THE HEALTH STORE FIRST AND THE WEBSITE TAKES NEITHER (the founder, 18 November 2026: a
  reading added there flows everywhere). Health Connect has no waist and no recovery reading, and the app asks it
  for no fitness estimate: what each store carries was read from the app's code that day, and changes there.
- **How a reading stands** (`stateOf`, `ageWords`). On file, from a while ago (a reading a person takes now and then,
  past 90 days), not on file, or not sent. An age is stated and nothing else: no "test again", no reminder, no red
  mark. A blood marker is never called old, and its doors are named only once the person has added it.
- **The phone's last sync** (`syncNote`). Named on card 4 past three days, from the newest week row the app wrote
  (`web_weeks.synced_at`, written on every sync for any signed-in account). Under that the page says nothing.
- **Nothing is filled in and Next is never held back.** One rule stands as it was: a fitness number needs a test on
  file. Monday's check-in is not changed: a target with no reading already has its own "Waiting" line there.

## A horizon in small pages, and the set-up tightened (18 November 2026)

Canvas "Verve, Horizon as a programme", boards 22, 23 and 24. Built after the founder set a real horizon and sent a
recording of it: the page after "Keep this horizon" was eleven blocks and about nine screens.

- **Four small pages** (`pages.ts`, `views/Horizon.tsx View`). Glance, Targets, This week, The science, and "Notes and
  settings" apart. Each has an address (`#horizon-<id>-week`; `horizonRoute`, `routeOfPage`), so the browser's Back
  works. FOR ITS OWNER ON A TEST ACCOUNT FIRST (`paged`): anyone else, a coach among them, is shown the one page as
  before, from the same blocks. `on(page)` decides which blocks a page draws; no block was rewritten for it.
- **The glance** is three tiles and the latest check-in. The tiles read what the page already works out (`pacesOf`,
  the plan's `soFar`): nothing new is computed for them.
- **Targets** is one line a target; the lines that sat under every row open when the row is pressed.
- **This week** and **The science** are the Guide's plan card drawn in two parts (`views/GuidePlan.tsx PlanPart`): the
  week and its climb, then the six FITT-VP letters as six small cards, why they apply, and the rules with their
  sources. The plan's arithmetic and words are untouched.
- **What left the horizon.** The panel of our own notes (the offer) is Admin view › Our notes, and members' answers are
  Admin view › Members' answers, for the team's accounts only (`views/TesterPanel.tsx AdminPage`). The week with a coach is drawn only where a coach
  writes or edits the plan.
- **The set-up** (`views/Programme.tsx`). The first card has no Back. Every card has one least height and stays where
  it is (the page moves only when the set-up's top is out of sight). The page's greeting steps aside while a horizon
  is being set (`state.ts actions.quietHead`). "Your numbers" is one column: the fitness test is one line with
  "Change the test" (`views/FitnessEntry.tsx`), every row with a number carries its one sentence in quiet type, and
  the picker and the studies are sheets over the page (`views/Sheet.tsx`), closed by a cross. Markers nothing is
  sending fold into one line of the picker. "Keep this horizon" says each step as it is done; the invitation's email
  is sent behind the page and the horizon says in one line whether it went. A coach's email is named beside Keep,
  with "Do not send it".
- **Nothing is drawn until the page knows which set-up is the person's** (`HorizonApp load`, `loadedFor`). The list
  stood empty while it was being read, and the old set-up showed for some seconds before the cards replaced it.

No file the horizon function copies is changed.

## What goes with a horizon, shown to its owner (board 25, 18 November 2026)

For **test accounts only**, and **a display only**. The founder's direction: said briefly when a horizon is set, then
kept under Settings, with one press on the date; and, the same day, build the display with that press switched off
until there is a till.

| File | What it holds |
|---|---|
| `src/my-health/horizon/offer.ts` | THE ARITHMETIC: full weeks behind (`fullWeeksDone`), whether the row's week is due (`weekDue`), whether the date has come (`onTheDate`), which of the date's two blocks the counts call for (`verdictOf`), and the dates a sentence may name (`offerDates`). Pure; `tests/offer.test.mjs`. |
| `src/my-health/views/Offer.tsx` | The three places: `OfferAtSetup` (above "Keep this horizon"), `OfferPage` (Settings), `OfferOnHorizon` (a sheet shown once, and one line on the date). |
| `src/my-health/views/TesterPanel.tsx` | `useHorizonFacts`: the horizon's counts, one hook for the team's panel and this page. |

- **No word of it is in this repository.** Every sentence, amount and button name is the row keyed `offer` in
  `programme_panels` (`offer.ts OfferBody` says what the row may hold), read only by an account in
  `programme_testers`. With no row the lines at the set-up, the door under Settings, the sheet and the line on the
  date are all absent. The only words here are the door's name. `tests/offer.test.mjs` fails if an amount or one of
  the row's words is written into either file.
- **Nothing can be pressed into effect.** There is no till. A button the row names is drawn switched off with the
  row's sentence under it. Nothing in these files writes to the database.
- **The counts are the page's own** (`facts.ts horizonFacts`), read today: every judged target reads reached at a
  steady weight pace, or the plan's weeks were kept at the row's `share`. A coach's calls count only where a coach
  writes the plan (`plan.author === "coach"`).
- **No running count.** Before the date the page says the terms and two dates. It does not say how the horizon
  stands. The verdict is drawn on the date and not before.
- **The week's sheet** is due when the row's `week.after` full weeks are behind (a short first week and a paused week
  are not full weeks) and the date has not come. It is shown once on a browser (`localStorage`, one key a horizon),
  then stays under Settings.

**Not built, and the page must not be read as if it were:**
- a lock on the numbers and the date from the day a horizon is kept (the counts read the horizon as it stands today);
- which readings count: the row says a typed figure does not, and the arithmetic does not yet tell a typed reading
  from a device's or a report's;
- the line in the Monday email of the week after the sheet (the `horizon` function);
- any payment, balance or record that something was taken up. The sheet's "seen" lives in the browser only.

No file the horizon function copies is changed.

## The page in five steps: what is kept where (28 November 2026)

Steps 2 and 3 of the plan the founder agreed on 28 November 2026 (a horizon aims at weight, waist and hip; nothing
in a week is a number to reach). This section is storage and rules only. **No page calls any of it yet**: the
page is step 4.

**SQL, his to paste:** METTracker `supabase/migrations/20261128_horizon_body_targets.sql`. Until it is run,
`bodyTargetsReady()` answers false and every read below answers empty. Nothing else on the site depends on it.

| Thing | Where | Who reads it |
|---|---|---|
| The aim: `lose`, `build`, `maintain` | `horizons.aim` | owner, a coach with the grant, the function |
| The three targets: start figure, its day, the number | `horizon_targets` rows on `weight`, `waist`, `hip` (`start_value`, `start_on`, `target_value`), as every target is kept | the same |
| The figure at the end, and its day | `horizon_targets.end_value`, `end_on` | the same |
| The four answers | `horizon_answers`, one row a horizon | **the owner only**: no policy for a coach, no privilege for the function's role |
| A hip typed on the website | `web_body.hip_cm`, beside the waist of that day | as the person's other body rows |
| A hip typed in the app | `lab_readings.hip_cm`, which `my_health_document` already hands over inside `app_labs` | the same |

**Starting a horizon, in this order.** Writing the aim is what "Start" means, so it goes last:

1. `startHorizon` (the function) with the weight and waist targets. The hip target goes with them once the function
   has been given this site's catalogue again and deployed; until then the page adds it itself with `addTarget`.
2. `saveAnswers` (an insert: written once) and `saveScreen`.
3. `setAim`. From this moment the database refuses a signed-in person any change to the aim, the two dates, the
   kind, the months, or any target (`horizons_start_guard`, `horizon_targets_start_guard`). A step that failed
   before it can simply be tried again; nothing is locked until the aim is in.

Since 29 November 2026 the writes go through `startNow.ts runStart`: step 2's two writes are sent together, the aim
waits for both, and the figures typed today and the Monday email are sent after the aim without being waited for.
The page then draws the Weeks step at once from `startedHorizon` (what was asked for, with the aim) and reads the
horizons again behind it with `listHorizons(…, again)`, which never joins a read that left before Start; until that
read lands the page is not written on (the same `waiting` as the kept copy). Three waits where there were seven.

**After Start a person can still:** change the check-in switches, the email switch, the title and the time zone;
delete the horizon (its targets and answers go with it); and, in the last week, write each target's figure at the
end once (`saveEndFigure`). The function can still move the date (a pause).

**A horizon set before this page has no aim, and nothing above touches it.** Its targets can be changed as they
always could, the new fitness test card still moves its fitness target, and it has no answers row: the page shows
its first two steps as not asked.

**The rules (`bodyTargets.ts`, figures in `data/plan-rules.ts` `bodyTargets`):**
- the lowest weight Verve will set is the start less 0.68 kg for each week of the horizon, and never under a
  body-mass index of 18.5; with no height on file no lower weight is set at all;
- an aim asks one thing of each figure: `lose` needs a lower weight and leaves waist and hip to the person; `build`
  leaves all three to the person; `maintain` holds all three where they started;
- the word at the end is Closer, Reached or Past your target; Held for a figure that was to stay within 3% of its
  start; and no word at all for a figure that ended further from its target than it began.

**Known before the page is built:**
- The horizon function refuses a marker its own copy of the catalogue does not hold. `hip` is in this site's
  catalogue from today and in the function's copy only after the next `tools/sync-horizon-web.sh` and a deploy.
  A horizon with a hip target must not exist before that deploy: the function's Monday round reads every target
  through its own copy.
- `web_body.weight_kg` is written by imports and is not read as a weight anywhere on the site (weight comes from
  the app's `weights`). A weight typed in the Assessment step is the target's `start_value`; whether it also
  becomes a body reading is the page's to decide.
- The three screening answers (`horizon_screens`) can still be changed after Start. They were not part of the lock.

## The page in five steps: the page itself (28 November 2026)

Built on the storage and rules above. The founder: "will the horizon dashboard cards be horizontal and on click open
in the page with the completed cards getting highlighted as green with a tick"; "no magic number to reach"; "Yes, no
numbers anywhere"; of the phone layout, "Yes, use it".

**One switch.** `pages.ts` `HORIZON_FIVE_STEPS`. On: a horizon opens on `views/FiveSteps.tsx`. Off: the three tabs of
27 November (`views/SimpleHorizon.tsx`) and the one-screen set-up (`views/QuickSetup.tsx`), exactly as they were.
Nothing was removed; `views/Horizon.tsx` reads the switch in two places and nowhere else.

| What | Where |
|------|-------|
| the five steps, where each stands, what Start needs, what Start asks the function for | `fiveSteps.ts` |
| a week as what was done, beside the person's own last week | `weekDone.ts` |
| "Ways to do your zone 2": which activities are named | `ways.ts`, table and sources in `data/zone2-ways.ts` |
| the one sentence about eating and its one link | `data/community.ts` |
| whether a horizon can be started on the page yet | `fiveReady.ts` |
| the row of steps, the set-up, a horizon | `views/FiveSteps.tsx` |

**When the new set-up is offered (`fiveReady.ts`).** Only when the database keeps the answers and the aim
(`bodyTargetsReady`) AND the horizon function's `plan` answer says `body_targets: true`. The function says that
from the deploy that knows a hip target and leaves a horizon with an aim out of its check-ins, its pause and
Monday's horizon lines (METTracker `supabase/functions/horizon/five.ts`). Until both are true the one-screen set-up
is drawn, so Start works on every day in between. A horizon that already exists opens on the five steps at once:
that needs nothing from the function.

**Start, in order (`views/FiveSteps.tsx` `start`).** As the section above says, with what the page adds:
1. `startHorizon` with `startPayload`: a dated horizon of twelve whole weeks (`twelveWeeksFrom`: from today, its
   weeks Monday to Sunday from the first Monday on or after, so never longer than a founding member's three months),
   the three targets weight, waist and hip, no plan rows, and `checkin_monday` and `checkin_month` false.
2. `saveAnswers` (once; a repeat that the database refuses as a duplicate is read as already kept), `saveScreen`.
3. `setAim`, last.
4. Then, and never able to stop a start: `keepBodyDay` for the start figures typed today, and the Monday email's
   switch when its line was left ticked.

A write that fails stops before the aim and says so; pressing Start again picks up the same horizon and makes no
second one. A person who leaves in between meets a horizon with three body targets and no aim: the page tells
them what it is and to delete it (`unfinishedStart`).

**What is required before Start (`missingOf`):** an answer to the first two questions, at least one obstacle, the
fourth question, the three health questions, a weight, a waist and a hip, an aim, and a target for each figure the
aim leaves to the person. A lower weight needs the height on the app's profile. Age, gender, height and the
fitness test are shown and not typed: the website keeps none of them.

**The three health questions keep their rule (`guidePlan.ts` `screenOutcome`), and with no weekly amounts they
decide only this (`fiveSteps.ts` `SCREEN_LINE`, `ways.ts`):**

| Outcome | What the page does |
|---------|--------------------|
| full | names activities; says nothing more |
| easy4 | names activities; "For your first four weeks, keep to zone 1 and zone 2" |
| easy, or the fourth answer "limits how hard I exercise" | names activities; "Harder effort waits for a doctor's word" |
| none | Start is still offered, for the three body targets; NO activity is named on the horizon, and no heart-rate band |
| the fourth answer "pain" | no activity in which the person runs or jumps is named |

Nothing is named to anyone but the horizon's owner, nor while a horizon that has answers cannot be read.

**A week (`weekDone.ts`).** Five figures: steps a day, zone 1, zone 2, strength sessions and their minutes, the
weekly dose. A whole week is the plan's own reader (`guidePlan.ts` `doneOf`), plus zone 1 and the strength minutes
from the app's own week row. Under each figure, one line beside the same days of last week, both counted the same
way. No target is read; nothing is "of", "short" or "reached".

**A horizon set before this page** opens on the same five steps: Questionnaire, Initial assessment and Final
assessment say they were not asked; Target lists its own targets, read only; its weeks are drawn the new way. One
the Guide has already read to its date keeps the page it had (`FinalView`).

**After Start:** nothing is typed over. Settings keeps the Monday email's switch and Delete; a horizon with an aim
is offered no pause (its dates are locked), by the page and by the function.

**Not built here:** Monday's email for such a horizon (the build plan's step 6). Until then its owner's email is
"Your week" alone. The eating link is empty (`data/community.ts`): the sentence is drawn without one.

## The Snapshot, and the steps in the sidebar (16 December 2026)

The founder's canvas "Verve, Horizon Snapshot", approved with "yes, build it, website first and then the email".

- A horizon that has started opens on the **Snapshot** (`#horizon`, `#horizon-<id>`), then This week (`-week`), Past weeks
  (`-past`) and Your plan (`-plan`). `pages.ts` holds the addresses. An email's `-week` link opens This week, as it did.
- `snapshot.ts` (pure) works the page out from the person's record: nothing is stored, and a week of it is the same
  week the other tabs draw (`weekDone.ts`, `weekGraphs.ts`). It also makes the first lines of Monday's email (`leadOf`),
  so the function takes the file with the others (METTracker `tools/sync-horizon-web.sh`).
- The steps are pages: `-questionnaire`, `-initial`, `-target`, `-final`. `views/Horizon.tsx` hands them to the page
  (`onSteps`), which lists them under Horizon in the sidebar; under 1024 px they are at the foot of the Snapshot.
- While a horizon is being set up the row of five is on the page as before, and the sidebar lists no steps.
- Steps lead with the total: "58,520 in total · 8,360 a day".
- `HORIZON_SNAPSHOT = false` in `pages.ts` brings back the row of five with its three tabs.

## Admin view holds the admin pages and nothing else (17 December 2026)

The founder: "i want the admin view page to be simple to do only admin related tasks - no horizons overview in depth etc
should be here - can we separate that out and keep the admin page simple".

- **Two views, one switch** (`preview.ts adminSwitch`, `state.ts adminOnly`). Admin view ("team"): the left column is the
  six pages of `account.ts ADMIN_SECTIONS` and nothing else. Member view ("founding"): the health pages, as a member reads them.
- **The pages**: Skool community, Members' answers, The letter, The list, Our notes, Testing. Each is a section of
  Settings underneath (so `#settings-letter` is an address), drawn by `views/SkoolCommunity.tsx` or
  `views/TesterPanel.tsx AdminPage`, and reads nothing until it is open (`state.ts settingsOpen`). The three that hold
  people's addresses are for the account the database names (`list/api.ts listReader`). `#settings-team` opens the list.
- **The test features** (the Guide's tab, Messages, Sharing, Your offer, six and twelve months, delete) were what Admin
  view showed until that day. They are the view "own": Admin view › Testing › My pages, with test features.
- **The page follows the view** (`pages/my-health.astro followView`). A health page named in an address opens in Member
  view even when Admin view was left on; an admin page named in one opens Admin view; with nothing named, Admin view opens
  on its first page. `tests/admin-view.test.mjs`.
