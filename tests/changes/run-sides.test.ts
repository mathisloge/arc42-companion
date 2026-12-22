/**
 * Each side of a field's change line quotes its own version (tool-package.md, Change summary,
 * *Fields*: "Each side carries its own context"). The case `run-context` holds adjacent runs
 * (an insert next to a replace, a deletion just before a replace) and two swapped sentences, and
 * the case `sentence-moves` sentences that move (#43);
 * `change-summary-cases.test.ts` holds their `expected.txt` to what `changes` prints, and this
 * test holds every side of every line in them to a stretch of that side's field text (#42).
 */
import { readFile } from "node:fs/promises";
import path from "node:path";

import { expect, it } from "vitest";

const CASES = path.resolve(import.meta.dirname, "cases");
const PAGE = "docs/05-building-block-view.adoc";
const CHANGE_LINE = /^ {2}- Responsibility: (?<old>.*) → (?<new>.*)$/u;

/** The Responsibility values of a version of the page. */
async function fields(name: string, side: "before" | "after"): Promise<string[]> {
  const text = await readFile(path.join(CASES, name, side, PAGE), "utf8");
  return text
    .split("\n")
    .filter((line) => line.startsWith("Responsibility:: "))
    .map((line) => line.slice("Responsibility:: ".length));
}

/** A side as quoted text: without its `…` markers; empty for `—`. */
const quoted = (side: string): string =>
  side === "—" ? "" : side.replace(/^… /u, "").replace(/ …$/u, "");

it.each(["run-context", "sentence-moves"])(
  "every side of a field's change line is a stretch of its own version in %s",
  async (name) => {
    const [before, after] = [await fields(name, "before"), await fields(name, "after")];
    const expected = await readFile(path.join(CASES, name, "expected.txt"), "utf8");
    const lines = expected.split("\n").flatMap((line): [string, string][] => {
      const groups = CHANGE_LINE.exec(line)?.groups;
      return groups === undefined ? [] : [[groups["old"] ?? "", groups["new"] ?? ""]];
    });
    const foreign = lines.flatMap(([old, now]) => [
      ...(before.some((field) => field.includes(quoted(old))) ? [] : [old]),
      ...(after.some((field) => field.includes(quoted(now))) ? [] : [now]),
    ]);

    expect(lines.length).toBeGreaterThanOrEqual(6);
    expect(foreign).toEqual([]);
  },
);
