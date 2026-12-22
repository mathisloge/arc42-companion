/**
 * The Shop's context diagram and level-1 diagram with ports, as conventions-and-diagrams.md
 * (section 5, Ports) draws them, against every style rule at once: a rule case looks at its
 * own rule only. Through `run`.
 */
import path from "node:path";

import { expect, it } from "vitest";

import { run } from "../../ts/cli/index.js";
import { testIo } from "../cli/io.js";
import { stage } from "../rule-cases/cases.js";

const SHOP = path.resolve(import.meta.dirname, "..", "rules", "CR-STY-18", "good-port");

it("the Shop's context and level-1 diagrams with ports give no style finding", async () => {
  const staged = await stage(SHOP);
  try {
    const io = testIo(staged.work, staged.fetcher);

    await run(["check", "--json"], io);

    expect(io.err()).toBe("");
    // oxlint-disable-next-line typescript/no-unsafe-type-assertion -- the shape of the --json report
    const { findings } = JSON.parse(io.out()) as { findings: { rule: string }[] };
    expect(findings.filter(({ rule }) => rule.startsWith("CR-STY-"))).toEqual([]);
  } finally {
    await staged.remove();
  }
});
