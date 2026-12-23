/**
 * Every Check rule's good and bad cases, run through `run(["check", "--json"], io)`.
 *
 * - `good*`: the check reports no finding of the rule.
 * - `bad*`: the check reports exactly the findings listed in the case's `expected.json`,
 *   each given by the fields that matter (`unit`, `file`, `line`, `message`, ...).
 *
 * Either way the exit code is 1 exactly when an error finding is reported.
 *
 * vitest runs test files at the same time and the cases of one file in turn, so the cases are
 * dealt out over the `rule-cases-<n>.test.ts` files. Adding a rule changes none of them.
 */
import { readdirSync } from "node:fs";
import { readFile } from "node:fs/promises";
import path from "node:path";

import { expect, it } from "vitest";

import { run } from "../../ts/cli/index.js";
import { testIo } from "../cli/io.js";
import { EXPECTED, ruleCases, stage } from "./cases.js";

interface ReportedFinding {
  rule: string;
  severity: string;
  [field: string]: unknown;
}

/** The fields of `finding` that `wanted` names. */
function pick(finding: ReportedFinding, wanted: Record<string, unknown>): Record<string, unknown> {
  return Object.fromEntries(Object.keys(wanted).map((key) => [key, finding[key]]));
}

/** The findings a `bad*` case lists in its `expected.json`. */
async function expectedFindings(folder: string): Promise<Record<string, unknown>[]> {
  const text = await readFile(path.join(folder, EXPECTED), "utf8");
  // oxlint-disable-next-line typescript/no-unsafe-type-assertion -- expected.json lists findings
  return JSON.parse(text) as Record<string, unknown>[];
}

/** The test files the cases are dealt out over, so none is left out when one is added or removed. */
const SHARDS = readdirSync(import.meta.dirname).filter((name) =>
  /^rule-cases-\d+\.test\.ts$/u.test(name),
).length;

/** Define the tests of every `SHARDS`th case, from the one at `shard` (0 for the first file) on. */
export function defineCases(shard: number): void {
  for (const { rule, name, folder } of ruleCases().filter((_, at) => at % SHARDS === shard)) {
    it(`${rule}/${name}`, async () => {
      const staged = await stage(folder);
      try {
        const io = testIo(staged.work, staged.fetcher, staged.d2);
        const code = await run(["check", ...staged.args, "--json"], io);

        expect(io.err()).toBe("");
        // oxlint-disable-next-line typescript/no-unsafe-type-assertion -- the shape of the --json report
        const report = JSON.parse(io.out()) as { findings: ReportedFinding[] };
        const found = report.findings.filter((finding) => finding.rule === rule);
        const expected = name.startsWith("good") ? [] : await expectedFindings(folder);
        // A finding beyond the expected ones shows in full.
        expect(found.map((finding, index) => pick(finding, expected[index] ?? finding))).toEqual(
          expected,
        );
        const hasError = report.findings.some((finding) => finding.severity === "error");
        expect(code).toBe(hasError ? 1 : 0);
      } finally {
        await staged.remove();
      }
    });
  }
}
