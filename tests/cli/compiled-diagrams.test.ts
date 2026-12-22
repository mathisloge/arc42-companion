/**
 * What a run asks of D2.js: each diagram once, however many units of the run read it, and of a
 * System documentation that a Subsystem documentation only looks up, its context diagram alone.
 * Counted at the `d2` seam of `Io`, not timed.
 */
import { writeFile } from "node:fs/promises";
import path from "node:path";

import { afterEach, beforeEach, expect, it } from "vitest";

import { loadD2, run } from "../../ts/cli/index.js";
import { stage } from "../rule-cases/cases.js";
import { testIo } from "./io.js";

/** A system and its subsystem Ordering, each with a context diagram and a level-1 diagram. */
const SYSTEM_AND_SUBSYSTEM = path.resolve(
  import.meta.dirname,
  "../rules/CR-VIEW-01/good-interfaces",
);

let staged: Awaited<ReturnType<typeof stage>>;

beforeEach(async () => {
  staged = await stage(SYSTEM_AND_SUBSYSTEM);
});

afterEach(() => staged.remove());

/** The sources the check compiles when it runs in `folder` of the case. */
async function compiledIn(folder: string): Promise<string[]> {
  const compiled: string[] = [];
  const io = testIo(path.join(staged.work, folder), staged.fetcher, async () => {
    const d2 = await loadD2();
    return {
      ...d2,
      graph: (source) => {
        compiled.push(source);
        return d2.graph(source);
      },
    };
  });
  await run(["check", "--offline"], io);
  return compiled;
}

it("a diagram is compiled once in a run over the system and its subsystem", async () => {
  const compiled = await compiledIn(".");

  expect(compiled).toHaveLength(4);
  expect(new Set(compiled).size).toBe(4);
});

it("a subsystem's run compiles the context diagram of its system and no other", async () => {
  const record = path.join(staged.work, "docs/ordering/arc42.local.yml");
  await writeFile(record, "system_checkout: ../..\n");
  const compiled = await compiledIn("docs/ordering");

  // The subsystem's own two, and the system's one with the subject.
  expect(compiled).toHaveLength(3);
  expect(
    compiled.filter((source) => /^shop: .*\{\n {2}class: subject$/mu.test(source)),
  ).toHaveLength(1);
});
