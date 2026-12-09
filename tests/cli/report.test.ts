/**
 * The text report of `check`: under a warning or info finding, the ready-to-paste
 * `arc42:ignore` comment in the comment form of the file the finding sits in
 * (check-rules.md section 4). The JSON form is checked by the rule cases' `ignore` field.
 */
import path from "node:path";

import { expect, it } from "vitest";

import { run } from "../../ts/cli/index.js";
import { stage } from "../rule-cases/cases.js";
import { testIo } from "./io.js";

const RULES = path.resolve(import.meta.dirname, "..", "rules");

async function textReport(rule: string, name: string): Promise<string> {
  const staged = await stage(path.join(RULES, rule, name));
  try {
    const io = testIo(staged.work, staged.fetcher, staged.d2);
    await run(["check"], io);
    expect(io.err()).toBe("");
    return io.out();
  } finally {
    await staged.remove();
  }
}

it("prints a D2 line comment under a finding in an adopted D2 file", async () => {
  const report = await textReport("CR-STY-27", "bad-adopted-file");

  expect(report).toContain(
    "    CR-STY-27  d2/context.d2:1  26 shapes and 0 edges on one board; draw a deeper diagram reached by link, never smaller labels  → arc42-views\n      # arc42:ignore CR-STY-27\n",
  );
});

it("prints a page comment under a finding on a page", async () => {
  const report = await textReport("CR-STY-27", "bad-adopted-file");

  expect(report).toMatch(/ {4}CR-SET-01 {2}.*\n {6}\/\/ arc42:ignore CR-SET-01\n/u);
});
