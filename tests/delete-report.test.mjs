// Deleting a report deletes what was read from it (the founder, 21 December 2026, for the privacy review): the
// PDF, its values on Labs, its imaging findings, the record of the document and its note. Removing a duplicate
// copy takes the file and its own record and note only; its values were filed once, against the original.
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

const page = readFileSync(new URL("../src/pages/my-health.astro", import.meta.url), "utf8");
const del = page.slice(page.indexOf('if (kind === "del") {'), page.indexOf('if (kind === "rmimport")'));

test("the question names what goes", () => {
  assert.ok(del.includes("The PDF and everything read from it are deleted: its values on your Labs tab, its findings and its note. Values you sent to the app stay in the app."));
  assert.ok(!page.includes("its values stay on your Labs tab"));
});

test("a report: the file, its record, its note, its values and its findings", () => {
  for (const call of [
    'supabase.storage.from("reports").remove([path])',
    'supabase.from("web_reports").delete().eq("owner_id", userId).eq("path", path)',
    'supabase.from("report_notes").delete().eq("owner_id", userId).eq("path", path)',
    'supabase.from("web_labs").delete().eq("user_id", userId).eq("report_path", path)',
    'supabase.from("imaging_reports").delete().eq("user_id", userId).eq("report_path", path)',
  ]) assert.ok(del.includes(call), call);
});

test("a copy keeps the values filed against the original", () => {
  assert.match(del, /\.\.\.\(copy \? \[\] : \[\n\s+supabase\.from\("web_labs"\)/);
  // the app's own readings are never touched from here
  assert.ok(!del.includes('from("lab_readings")'));
});
