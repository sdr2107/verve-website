// The name a person is greeted by (1 January 2027): an account named with a title was greeted by the title ("You are
// in, Dr."). A title is passed over, as the welcome email has always done. Every name is invented. `npm test`.
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { greetingName } from "../src/my-health/greetingName.ts";
import { youAreIn } from "../src/my-health/join.ts";

const read = (p) => readFileSync(new URL(p, import.meta.url), "utf8");

test("a title is passed over: Dr. Asha Rao is greeted as Asha", () => {
  for (const [name, want] of [
    ["Asha Rao", "Asha"], ["Dr. Asha Rao", "Asha"], ["Dr Asha Rao", "Asha"], ["dr. asha", "asha"], ["DR ASHA RAO", "ASHA"],
    ["Prof. Asha Rao", "Asha"], ["Mrs Asha Rao", "Asha"], ["Ms. Asha", "Asha"], ["Miss Asha Rao", "Asha"], ["Mr. Dev Mehta", "Dev"],
    ["Dr.Asha Rao", "Asha"], ["  Asha   Rao ", "Asha"], ["Asha", "Asha"],
  ]) assert.equal(greetingName(name), want, name);
});

test("a title with no name after it is all there is, and is kept; nothing is greeted as nothing", () => {
  assert.equal(greetingName("Dr"), "Dr");
  assert.equal(greetingName("Dr."), "Dr.");
  for (const none of ["", "   ", null, undefined]) assert.equal(greetingName(none), "");
  // a name that only begins like a title is a name
  for (const name of ["Drew Barry", "Missy Rao", "Profulla Sen", "Mrinal Das"]) assert.equal(greetingName(name), name.split(" ")[0], name);
});

test("the heading after the link is used says the name, not the title", () => {
  assert.equal(youAreIn(greetingName("Dr. Asha Rao")), "You are in, Asha.");
  assert.equal(youAreIn(greetingName("")), "You are in.");
});

test("the page takes a first name in one way only", () => {
  const page = read("../src/pages/my-health.astro"), skool = read("../src/my-health/views/SkoolCommunity.tsx");
  for (const [file, src] of [["my-health.astro", page], ["SkoolCommunity.tsx", skool]]) {
    assert.doesNotMatch(src, /split\(\/\\s\+\/\)\[0\]/, file + " takes the first word whole");
    assert.match(src, /import \{ greetingName \} from "[^"]*greetingName\.ts";/, file);
  }
  assert.equal(page.split("greetingName(").length - 1, 3, "the account's name, the profile's name, and a name just typed");
});
