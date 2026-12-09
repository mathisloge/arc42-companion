/**
 * The build file of a plain Site's entry stylesheet (CR-STY-31) is the nearest `mkdocs.yml`
 * from the unit folder up to the repository root, also when `check` runs in a subfolder of
 * the repository. `repository-root/` is a git repository with `mkdocs.yml` at its top and
 * the unit in `docs/arc42`; the check runs in `docs`.
 */
import path from "node:path";

import { expect, it } from "vitest";

import { run } from "../../ts/cli/index.js";
import { testIo } from "../cli/io.js";
import { stage } from "../rule-cases/cases.js";

it("finds the mkdocs.yml at the repository root when the check runs in a subfolder", async () => {
  const staged = await stage(path.join(import.meta.dirname, "repository-root"));
  try {
    const io = testIo(path.join(staged.work, "docs"), staged.fetcher);
    await run(["check", "--json"], io);

    expect(io.err()).toBe("");
    // oxlint-disable-next-line typescript/no-unsafe-type-assertion -- the shape of the --json report
    const report = JSON.parse(io.out()) as { findings: { rule: string; message: string }[] };
    expect(
      report.findings.filter(({ rule }) => rule === "CR-STY-31").map(({ message }) => message),
    ).toEqual([
      "site.presentation is styled, but ../mkdocs.yml lists no arc42-entries.css in extra_css: the site shows Entries plain",
    ]);
  } finally {
    await staged.remove();
  }
});
