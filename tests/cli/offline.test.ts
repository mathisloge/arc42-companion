/**
 * `--offline` fetches nothing: no `git clone`. The built `bin` runs with a `git` on its PATH that
 * records every call and fails: without `--offline` the check clones with it, with `--offline` it
 * never does (reading the files git tracks is no fetch), and the target only a fetch could
 * reach is reported unverified instead.
 * (`pnpm build` first; `pnpm test` does.)
 */
import { spawnSync } from "node:child_process";
import { existsSync } from "node:fs";
import { chmod, mkdtemp, readFile, rm, writeFile } from "node:fs/promises";
import os from "node:os";
import path from "node:path";

import { expect, it } from "vitest";

import manifest from "../../package.json" with { type: "json" };
import { stage } from "../rule-cases/cases.js";

const REPOSITORY = path.resolve(import.meta.dirname, "..", "..");
/** A case whose System documentation is only reachable by a fetch. */
const NEEDS_A_FETCH = path.join(REPOSITORY, "tests", "rules", "CR-LNK-08", "bad-offline");

interface Report {
  findings: { rule: string; message: string }[];
}

/** Run the built `bin` in the staged case with a recording `git` first on its PATH. */
async function check(...args: string[]): Promise<{ report: Report; clones: boolean }> {
  const staged = await stage(NEEDS_A_FETCH);
  const spy = await mkdtemp(path.join(os.tmpdir(), "arc42-spy-"));
  try {
    const calls = path.join(spy, "calls");
    await writeFile(path.join(spy, "git"), `#!/bin/sh\necho "$@" >> '${calls}'\nexit 1\n`);
    await chmod(path.join(spy, "git"), 0o755);
    const bin = path.join(REPOSITORY, manifest.bin["arc42-companion"]);
    const result = spawnSync(process.execPath, [bin, "check", "--json", ...args], {
      cwd: staged.work,
      encoding: "utf8",
      env: { ...process.env, PATH: `${spy}${path.delimiter}${process.env["PATH"]}` },
    });
    // oxlint-disable-next-line typescript/no-unsafe-type-assertion -- the shape of the --json report
    const report = JSON.parse(result.stdout) as Report;
    const called = existsSync(calls) ? await readFile(calls, "utf8") : "";
    return { report, clones: called.split("\n").some((call) => call.split(" ").includes("clone")) };
  } finally {
    await staged.remove();
    await rm(spy, { recursive: true, force: true });
  }
}

it("without --offline the check clones the System documentation with git", async () => {
  const { report, clones } = await check();

  expect(clones).toBe(true);
  expect(report.findings.find((finding) => finding.rule === "CR-LNK-08")?.message).toBe(
    "unverified: https://github.com/example/shop-system (not reachable)",
  );
});

it("--offline clones nothing and leaves the target unverified", async () => {
  const { report, clones } = await check("--offline");

  expect(clones).toBe(false);
  expect(report.findings.find((finding) => finding.rule === "CR-LNK-08")?.message).toBe(
    "unverified: https://github.com/example/shop-system (not reachable, --offline)",
  );
});
