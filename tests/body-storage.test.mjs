// Where the page in five steps keeps things (28 November 2026): the four answers, the aim, the figure at the end,
// a hip. The database client is a stand-in: nothing here reaches a server. Every figure is invented. `npm test`.
import { test } from "node:test";
import assert from "node:assert/strict";
import { derivePerson } from "../src/my-health/derive/person.ts";
import { HIP_KEY, LABELS, CHART_MARKERS } from "../src/my-health/derive/markers.ts";
import { MARKERS, MARKER_BY_KEY, TARGET_MARKERS, OLDER_PICKERS_LEAVE_OUT, isTargetable, openTargets, latestOf, historyOf } from "../src/my-health/horizon/derive.ts";
import { addChoices } from "../src/my-health/horizon/watch.ts";
import { doorsFor } from "../src/my-health/horizon/doors.ts";
import { cleanAnswers } from "../src/my-health/horizon/questionnaire.ts";
import { saveAnswers, loadAnswers, setAim, saveEndFigure, keepBodyDay, refusedAsStarted, STARTED_WORDS } from "../src/my-health/horizon/api.ts";

/** A client that answers what it is told to and writes down what it was asked. A query is awaited like the real one. */
function standIn(answers = {}) {
  const asked = [];
  const sb = {
    from(table) {
      const q = { table, steps: [] };
      asked.push(q);
      const answer = () => Promise.resolve(typeof answers[table] === "function" ? answers[table](q) : answers[table] ?? { data: null, error: null });
      const b = {};
      for (const m of ["insert", "upsert", "update", "delete", "select", "eq", "is", "limit", "order"]) b[m] = (...args) => { q.steps.push([m, ...args]); return b; };
      b.maybeSingle = () => { q.steps.push(["maybeSingle"]); return answer(); };
      b.then = (res, rej) => answer().then(res, rej);
      return b;
    },
  };
  return { sb, asked };
}
const step = (q, name) => q.steps.find((s) => s[0] === name);
const did = (q) => q.steps.map((s) => s[0]);

const ANSWERS = cleanAnswers({ health_now: "Tired by mid-afternoon", health_wanted: "Four floors without stopping", obstacles: ["Long days", "No routine", "Knee pain"], limits: "pain" });

test("the four answers are inserted, never written over", async () => {
  const { sb, asked } = standIn();
  assert.equal(await saveAnswers(sb, "h1", "u1", ANSWERS), null);
  assert.equal(asked.length, 1);
  assert.equal(asked[0].table, "horizon_answers");
  assert.deepEqual(did(asked[0]), ["insert"], "an insert and nothing else: no upsert, no update");
  assert.deepEqual(step(asked[0], "insert")[1], { horizon_id: "h1", user_id: "u1", health_now: "Tired by mid-afternoon", health_wanted: "Four floors without stopping", obstacle_1: "Long days", obstacle_2: "No routine", obstacle_3: "Knee pain", limits: "pain" });
});

test("a second set of answers is the database's to refuse, and its words come back", async () => {
  const { sb } = standIn({ horizon_answers: { data: null, error: { message: "duplicate key value violates unique constraint \"horizon_answers_pkey\"" } } });
  assert.match(await saveAnswers(sb, "h1", "u1", ANSWERS), /duplicate key/);
});

test("the answers are read back for their owner, and are nothing for anyone else", async () => {
  const row = { horizon_id: "h1", health_now: "Tired by mid-afternoon", health_wanted: null, obstacle_1: "Long days", obstacle_2: null, obstacle_3: null, limits: "limit", answered_at: "2026-12-01T06:00:00Z" };
  const { sb, asked } = standIn({ horizon_answers: { data: row, error: null } });
  assert.deepEqual(await loadAnswers(sb, "h1"), { health_now: "Tired by mid-afternoon", health_wanted: null, obstacles: ["Long days"], limits: "limit", answered_at: "2026-12-01T06:00:00Z" });
  assert.deepEqual(step(asked[0], "eq"), ["eq", "horizon_id", "h1"]);
  assert.equal((await loadAnswers(standIn().sb, "h1")), null, "no row: a horizon that was never asked, or somebody else's");
  assert.equal((await loadAnswers(standIn({ horizon_answers: { data: null, error: { code: "42P01", message: "relation does not exist" } } }).sb, "h1")), null, "the SQL has not been run");
  assert.equal((await loadAnswers({ from() { throw new Error("offline"); } }, "h1")), null);
});

test("the aim is written once: only a horizon with no aim takes one", async () => {
  const { sb, asked } = standIn({ horizons: { data: [{ id: "h1" }], error: null } });
  assert.equal(await setAim(sb, "h1", "lose"), null);
  assert.equal(asked[0].table, "horizons");
  assert.deepEqual(step(asked[0], "update")[1], { aim: "lose" }, "the aim and nothing else");
  assert.deepEqual(step(asked[0], "eq"), ["eq", "id", "h1"]);
  assert.deepEqual(step(asked[0], "is"), ["is", "aim", null]);
  // nothing came back: it already has an aim, or it is not this person's
  assert.equal(await setAim(standIn({ horizons: { data: [], error: null } }).sb, "h1", "build"), "This horizon has already started. Its aim stays as it is.");
  assert.match(await setAim(standIn({ horizons: { data: null, error: { message: "A horizon that has started keeps its aim and its dates" } } }).sb, "h1", "build"), /keeps its aim/);
});

test("the figure at the end is written once, with its day", async () => {
  const { sb, asked } = standIn({ horizon_targets: { data: [{ id: "t1" }], error: null } });
  assert.equal(await saveEndFigure(sb, "t1", 69.6, "2027-02-20"), null);
  assert.deepEqual(step(asked[0], "update")[1], { end_value: 69.6, end_on: "2027-02-20" }, "the end figure and its day: never the start or the number");
  assert.deepEqual(step(asked[0], "eq"), ["eq", "id", "t1"]);
  assert.deepEqual(step(asked[0], "is"), ["is", "end_value", null]);
  assert.equal(await saveEndFigure(standIn({ horizon_targets: { data: [], error: null } }).sb, "t1", 68, "2027-02-21"), "This figure has already been written. It stays as it is.");
  // a figure with no day, or no figure, never leaves the page
  for (const [v, d] of [[NaN, "2027-02-20"], [0, "2027-02-20"], [69.6, ""], [69.6, "20 February"]]) {
    const s = standIn();
    assert.equal(await saveEndFigure(s.sb, "t1", v, d), "A figure and its day are both needed.");
    assert.equal(s.asked.length, 0);
  }
});

test("a figure typed on the website is kept as that day's own body row, and only what was given is written", async () => {
  const { sb, asked } = standIn();
  assert.equal(await keepBodyDay(sb, { user_id: "u1", person_id: "p1", measured_on: "2026-12-01", waist_cm: 88, hip_cm: 104 }), null);
  assert.equal(asked[0].table, "web_body");
  assert.deepEqual(step(asked[0], "upsert").slice(1), [{ user_id: "u1", person_id: "p1", measured_on: "2026-12-01", source: "typed", waist_cm: 88, hip_cm: 104 }, { onConflict: "person_id,measured_on" }]);
  const hipOnly = standIn();
  await keepBodyDay(hipOnly.sb, { user_id: "u1", person_id: "p1", measured_on: "2026-12-01", hip_cm: 104, waist_cm: null });
  assert.equal("waist_cm" in step(hipOnly.asked[0], "upsert")[1], false, "a waist already on that day is left alone");
  const none = standIn();
  assert.equal(await keepBodyDay(none.sb, { user_id: "u1", person_id: "p1", measured_on: "2026-12-01", hip_cm: 0 }), "No figure to keep.");
  assert.equal(none.asked.length, 0);
});

test("the database's refusals after Start are told as one line", () => {
  for (const m of [
    "A horizon that has started keeps its aim and its dates",
    "A horizon that has started keeps the targets it started with",
    "The figure at the end is written once",
    "The figure at the end is written in the horizon's last week",
  ]) assert.equal(refusedAsStarted(m), true, m);
  for (const m of ["permission denied for table horizons", "", null, undefined, "duplicate key value"]) assert.equal(refusedAsStarted(m), false);
  assert.equal(STARTED_WORDS, "This horizon has started. Its aim, its dates and its targets stay as they were set.");
});

test("the page can ask whether its tables are there, and a failed ask is not an answer", async () => {
  // each ask of a fresh copy of the module: the answer is kept once it is one
  const fresh = (tag) => import("../src/my-health/horizon/api.ts?" + tag);
  const there = await fresh("there");
  assert.equal(await there.bodyTargetsReady(standIn({ horizon_answers: { data: [], error: null } }).sb), true);
  const absent = await fresh("absent");
  assert.equal(await absent.bodyTargetsReady(standIn({ horizon_answers: { data: null, error: { code: "42P01", message: "relation \"public.horizon_answers\" does not exist" } } }).sb), false);
  assert.equal(await absent.bodyTargetsReady(standIn({ horizon_answers: { data: [], error: null } }).sb), false, "kept: the page does not ask again in the same visit");
  const flaky = await fresh("flaky");
  assert.equal(await flaky.bodyTargetsReady(standIn({ horizon_answers: { data: null, error: { message: "Failed to fetch" } } }).sb), false);
  assert.equal(await flaky.bodyTargetsReady(standIn({ horizon_answers: { data: [], error: null } }).sb), true, "a network failure was not an answer");
});

// ── a hip, read ──

/** Asha, with the app: a waist and a hip typed there on one day, and a row of her own on the website. */
function doc({ app_labs = [], web_body = [], waist = [] } = {}) {
  return {
    generated_at: "2026-12-03", me: { id: "u1", email: "asha@example.com", profile: null, role: null }, people: [], grants_to_me: [],
    person: { id: "p1", owner_id: "u1", account_id: "u1", name: "Asha", born_year: 1985 },
    labs: [], imaging: [], reports: [], files: [], weeks: [], web_crf: [], web_body, app_labs, activities: [], app_crf: [], waist,
    profile: { weekly_met_hours_goal: 16.67, height_cm: 162, sex: "female", age: 41 }, signals: [], weights: [],
    note: null, sharing: [], sharing_pros: [], invites: [], asked: [], requests: [], ai: { summary: null, consent: null },
  };
}

test("a hip typed in the app is read from the row its waist is on", () => {
  const p = derivePerson(doc({ app_labs: [{ measured_at: "2026-11-20T08:00:00", waist_cm: 88, hip_cm: 104 }, { measured_at: "2026-10-02T08:00:00", hip_cm: 105 }] }));
  assert.deepEqual(p.by.get(HIP_KEY).map((x) => [x.d, x.v]), [["2026-10-02", 105], ["2026-11-20", 104]]);
  assert.deepEqual(latestOf("hip", p, "2026-12-03"), { value: 104, on: "2026-11-20", unit: "cm", writer: null });
  assert.deepEqual(historyOf("hip", p, "2026-12-03"), [{ d: "2026-10-02", v: 105 }, { d: "2026-11-20", v: 104 }]);
  assert.equal(latestOf("waist", p, "2026-12-03").value, 88);
});

test("a hip typed on the website is read from that day's own body row", () => {
  const p = derivePerson(doc({ web_body: [{ measured_on: "2026-12-01", waist_cm: 88, hip_cm: 104, weight_kg: null, import_tag: null }] }));
  assert.deepEqual(latestOf("hip", p, "2026-12-03"), { value: 104, on: "2026-12-01", unit: "cm", writer: null });
});

test("the app's waist winning a day does not lose the website's hip of that day", () => {
  const p = derivePerson(doc({ waist: [{ measured_at: "2026-12-01T07:00:00", waist_cm: 87 }], web_body: [{ measured_on: "2026-12-01", waist_cm: 88, hip_cm: 104 }] }));
  assert.equal(latestOf("waist", p, "2026-12-03").value, 87, "the app's own waist still wins the day");
  assert.equal(latestOf("hip", p, "2026-12-03").value, 104);
});

test("nobody has a hip until one is typed, and nothing else on the page changes for it", () => {
  const p = derivePerson(doc({ app_labs: [{ measured_at: "2026-11-20T08:00:00", waist_cm: 88, hip_cm: null }], web_body: [{ measured_on: "2026-12-01", waist_cm: 88 }] }));
  assert.equal(p.by.has(HIP_KEY), false);
  assert.equal(latestOf("hip", p, "2026-12-03"), null);
  assert.equal(HIP_KEY in LABELS, false, "not one of the page's 22 markers");
  assert.equal(CHART_MARKERS.some((m) => m.key === HIP_KEY), false, "and it has no chart");
});

test("a hip is in the catalogue, a target on it is read, and the older pickers do not offer it", () => {
  const hip = MARKER_BY_KEY.hip;
  assert.deepEqual({ label: hip.label, unit: hip.unit, decimals: hip.decimals, group: hip.group, cadence: hip.cadence }, { label: "Hip", unit: "cm", decimals: 0, group: "body", cadence: "when-measured" });
  assert.equal(MARKERS.indexOf(hip), MARKERS.findIndex((m) => m.key === "waist") + 1, "beside the waist");
  assert.equal(isTargetable("hip"), true);
  assert.deepEqual(openTargets([{ marker: "hip" }, { marker: "weight" }]).map((t) => t.marker), ["hip", "weight"]);
  assert.ok(OLDER_PICKERS_LEAVE_OUT.has("hip"));
  assert.equal(TARGET_MARKERS.some((m) => m.key === "hip"), false);
  const offered = addChoices({ taken: [], canWatch: true });
  const keys = [...offered.often, ...offered.groups.flatMap((g) => g.items)].map((c) => c.def.key);
  assert.equal(keys.includes("hip"), false, "nor is it offered to watch");
  assert.ok(keys.includes("waist"));
  assert.ok(doorsFor("hip", { store: "apple", synced: true }).length > 0, "and the page can say where a hip is typed");
});
