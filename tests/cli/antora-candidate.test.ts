/**
 * An Antora candidate (check-rules.md section 2, No Setup record): a detected unit under an
 * `antora.yml` is reported at its component root, with site `antora`, and nothing but
 * CR-SET-01 runs on it until `arc42-setup` records it.
 */
import path from "node:path";

import { expect, it } from "vitest";

import { run } from "../../ts/cli/index.js";
import { stage } from "../rule-cases/cases.js";
import { testIo } from "./io.js";

const RULES = path.resolve(import.meta.dirname, "..", "rules");

/** The parts of `check --json` these tests read. */
interface JsonReport {
  units: unknown[];
  findings: { rule: string; unit: string }[];
}

async function jsonReport(rule: string, name: string): Promise<JsonReport> {
  const staged = await stage(path.join(RULES, rule, name));
  try {
    const io = testIo(staged.work, staged.fetcher, staged.d2);
    await run(["check", "--offline", "--json"], io);
    expect(io.err()).toBe("");
    // oxlint-disable-next-line typescript/no-unsafe-type-assertion -- the report's JSON form
    return JSON.parse(io.out()) as JsonReport;
  } finally {
    await staged.remove();
  }
}

it("lists an Antora candidate at its component root and reports only CR-SET-01 for it", async () => {
  const report = await jsonReport("CR-SET-01", "bad-antora-candidate");

  expect(report.units).toEqual([
    { folder: ".", mode: "single-repo", site: "antora", detected: true },
  ]);
  expect(report.findings.map((finding) => finding.rule)).toEqual(["CR-SET-01"]);
});

it("keeps checking a detected unit with no antora.yml above it on the assumed values", async () => {
  const report = await jsonReport("CR-SET-01", "bad");

  expect(report.units).toEqual([
    { folder: "docs/system", mode: "single-repo", site: "plain", detected: true },
  ]);
  // CR-SET-01 and the content findings on the assumed values, as before setup.
  expect(new Set(report.findings.map((finding) => finding.rule))).toEqual(
    new Set(["CR-SET-01", "CR-SET-06"]),
  );
});
