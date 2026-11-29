// Start, fast (29 November 2026): three waits, the aim alone and last, the Weeks step drawn at once. Stand-in writes
// only; every figure here is invented. `npm test`.
import { test } from "node:test";
import assert from "node:assert/strict";
import { runStart, startedHorizon, stopWords, withStarted, PENDING_TARGET } from "../src/my-health/horizon/startNow.ts";

const STEP = 25;                                   // ms a stand-in write takes
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

/** Stand-in writes that keep a log of when each began and ended, and fail where told to. */
function standIn(fail = {}, step = STEP) {
  const log = [];
  const t0 = Date.now();
  const call = (name, value) => async () => {
    const at = Date.now() - t0;
    await sleep(step);
    log.push({ name, at, end: Date.now() - t0 });
    return value(name);
  };
  const err = (name) => (fail[name] ? fail[name] : null);
  return {
    log,
    writes: {
      start: call("start", (n) => (fail[n] ? { ok: false, error: "network", status: 0, detail: "" } : { ok: true, data: { id: "h-1" } })),
      answers: (id) => call("answers", err)(id),
      screen: (id) => call("screen", err)(id),
      aim: (id) => call("aim", err)(id),
      afterwards: [call("body", err), call("email", err)],
    },
  };
}
const began = (log, n) => log.find((x) => x.name === n)?.at;
const ended = (log, n) => log.find((x) => x.name === n)?.end;

test("the start, then the answers and the health answers together, then the aim alone and last", async () => {
  const s = standIn();
  const out = await runStart({ startedId: null, answersKept: false, writes: s.writes });
  assert.equal(out.ok, true);
  assert.equal(out.id, "h-1");
  const L = s.log;
  assert.ok(began(L, "answers") >= ended(L, "start"), "the answers wait for the horizon");
  assert.ok(Math.abs(began(L, "answers") - began(L, "screen")) < STEP, "the answers and the health answers go together");
  assert.ok(began(L, "aim") >= Math.max(ended(L, "answers"), ended(L, "screen")), "the aim waits for both");
  // the two writes that may cost a line go after the aim, and Start does not wait for them
  assert.equal(L.some((x) => x.name === "body" || x.name === "email"), false, "not yet answered when Start returns");
  assert.deepEqual(await out.notes, []);
  assert.ok(began(L, "body") >= ended(L, "aim") && began(L, "email") >= ended(L, "aim"));
});

test("nothing is locked unless the answers and the health answers are both kept", async () => {
  for (const where of ["answers", "screen"]) {
    const s = standIn({ [where]: "refused" });
    const out = await runStart({ startedId: null, answersKept: false, writes: s.writes });
    assert.equal(out.ok, false);
    assert.equal(out.stop.stage, where);
    assert.equal(out.id, "h-1", "pressing Start again picks up this horizon");
    assert.equal(s.log.some((x) => x.name === "aim"), false, `no aim after a refused ${where}`);
    assert.equal(s.log.some((x) => x.name === "body" || x.name === "email"), false);
  }
  const s = standIn({ start: true });
  const out = await runStart({ startedId: null, answersKept: false, writes: s.writes });
  assert.equal(out.ok, false); assert.equal(out.stop.stage, "start"); assert.equal(out.id, null);
  assert.deepEqual(s.log.map((x) => x.name), ["start"]);
});

test("a second press writes nothing twice: the horizon and kept answers are not sent again", async () => {
  const first = standIn({ aim: "the network went" });
  const out1 = await runStart({ startedId: null, answersKept: false, writes: first.writes });
  assert.equal(out1.ok, false); assert.equal(out1.stop.stage, "aim"); assert.equal(out1.answersKept, true);
  const again = standIn();
  const out2 = await runStart({ startedId: out1.id, answersKept: out1.answersKept, writes: again.writes });
  assert.equal(out2.ok, true);
  assert.deepEqual(again.log.map((x) => x.name).sort(), ["aim", "screen"], "no second start, no second answers row");
  // answers refused only because the row is already there count as kept
  const dup = standIn({ answers: 'duplicate key value violates unique constraint "horizon_answers_pkey"' });
  const out3 = await runStart({ startedId: "h-1", answersKept: false, writes: dup.writes });
  assert.equal(out3.ok, true);
});

test("what was not kept after the aim is said in one line, and costs nothing else", async () => {
  const s = standIn({ body: "the figures you typed were not added to your page." });
  const out = await runStart({ startedId: null, answersKept: false, writes: s.writes });
  assert.equal(out.ok, true);
  assert.deepEqual(await out.notes, ["the figures you typed were not added to your page."]);
});

test("the words for a stop, by where it stopped", () => {
  assert.match(stopWords({ stage: "answers", message: "x" }, () => ""), /^Your answers could not be kept, so the horizon has not started\. Press Start again\./);
  assert.match(stopWords({ stage: "screen", message: "x" }, () => ""), /^Your health answers could not be kept/);
  assert.match(stopWords({ stage: "aim", message: "x" }, () => ""), /^The horizon could not be started\. Press Start again\./);
  assert.equal(stopWords({ stage: "start", error: "network", detail: "" }, (e) => `words for ${e}`), "words for network");
});

test("the horizon drawn at once is the one asked for, with its aim, and the read behind it takes its place", () => {
  const payload = {
    person_id: "p-1", title: "Lose weight", kind: "date", months: null, starts_on: "2026-12-02", ends_on: "2027-02-28",
    targets: [
      { marker: "weight", label: "Weight", unit: "kg", start_value: 72, start_on: "2026-12-02", target_value: 69, cadence: "when-measured" },
      { marker: "waist", label: "Waist", unit: "cm", start_value: 88, start_on: "2026-12-02", target_value: 84, cadence: "when-measured" },
      { marker: "hip", label: "Hip", unit: "cm", start_value: 104, start_on: "2026-12-02", target_value: 102, cadence: "when-measured" },
    ],
    plan: { rows: [], author: null }, checkin_monday: false, checkin_month: false, send_to_coach: false, email_checkin: false, timezone: "Asia/Kolkata",
  };
  const h = startedHorizon({ id: "h-1", userId: "u-1", payload, aim: "lose", now: new Date("2026-12-02T08:00:00Z") });
  assert.equal(h.aim, "lose");
  assert.equal(h.closed_at, null);
  assert.equal(h.checkins.length, 0);
  assert.deepEqual(h.targets.map((t) => [t.marker, t.start_value, t.target_value, t.end_value]), [["weight", 72, 69, null], ["waist", 88, 84, null], ["hip", 104, 102, null]]);
  assert.ok(h.targets.every((t) => t.id.startsWith(PENDING_TARGET) && t.horizon_id === "h-1"));
  const older = { ...h, id: "h-0", ends_on: "2026-12-20", aim: null };
  const list = withStarted([older], h);
  assert.deepEqual(list.map((x) => x.id), ["h-0", "h-1"], "in the read's own order, by date");
  assert.deepEqual(withStarted(list, { ...h, title: "the server's" }).filter((x) => x.id === "h-1").map((x) => x.title), ["the server's"], "one copy, the newest");
});

// ── how long Start takes: the old order against the new one, every write the same length ──

/** The order Start used until 29 November 2026: six writes one after another, then the horizons read again before drawing. */
async function oldStart(w, read) {
  const r = await w.start(); const id = r.data.id;
  await w.answers(id); await w.screen(id); await w.aim(id);
  for (const a of w.afterwards) await a();
  await read();
}
test("Start draws after three waits where it took seven", async () => {
  const before = standIn(); const t0 = Date.now();
  await oldStart(before.writes, async () => sleep(STEP));
  const oldMs = Date.now() - t0;
  const after = standIn(); const t1 = Date.now();
  const out = await runStart({ startedId: null, answersKept: false, writes: after.writes });
  const newMs = Date.now() - t1;
  assert.equal(out.ok, true);
  assert.ok(oldMs >= 7 * STEP, `old order: ${oldMs} ms`);
  assert.ok(newMs < 4 * STEP, `new order: ${newMs} ms`);
  await out.notes;
});
