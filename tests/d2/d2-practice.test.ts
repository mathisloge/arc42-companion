/**
 * The drawing reference teaches by its snippets, so each one it shows as good must hold what it
 * says: `shared/companion/d2-practice.md` is laid into a unit without its `# bad` parts, the
 * sequence diagrams as chapter 6 and the others as chapter 5, and run through `d2` and `check`.
 * One unit, so a key also keeps its label and its class.
 */
import { copyFile, mkdir, readFile, writeFile } from "node:fs/promises";
import path from "node:path";

import { expect, it } from "vitest";

import { cli, plainRecord, tempRoots } from "./unit.js";

const COMPANION = path.resolve(import.meta.dirname, "..", "..", "shared", "companion");
const PAGES = {
  "5": { page: "05-building-block-view.md", anchor: "section-building-block-view" },
  "6": { page: "06-runtime-view.md", anchor: "section-runtime-view" },
};
const FENCE = /^```d2\n(.*?)^```$/gmsu;

const tempRoot = tempRoots("arc42-d2-practice-");

/** The text's lines emptied, so what follows keeps its line. */
const blank = (text: string): string => text.replaceAll(/[^\n]/gu, "");

/** The reference with the good snippets of one chapter only, each at its own line. */
function goodSnippets(reference: string, chapter: string): string {
  return reference.replaceAll(FENCE, (fence, source: string) => {
    if ((chapter === "6") !== source.startsWith("layout: sequence\n")) return blank(fence);
    if (!/^# bad\b/u.test(source)) return fence;
    const lean = source.search(/^# lean\b/mu);
    if (lean === -1) return blank(fence);
    return `\`\`\`d2\n${blank(source.slice(0, lean))}${source.slice(lean)}\`\`\``;
  });
}

it("every good snippet of the drawing reference compiles without a warning and gives no style finding", async () => {
  const root = await tempRoot();
  const folder = path.join(root, "docs", "system");
  await mkdir(folder, { recursive: true });
  await copyFile(path.join(COMPANION, "diagram-style.d2"), path.join(folder, "diagram-style.d2"));
  const reference = await readFile(path.join(COMPANION, "d2-practice.md"), "utf8");
  let record = plainRecord("markdown", false);
  for (const [chapter, { page, anchor }] of Object.entries(PAGES)) {
    record = record.replace(
      `"${chapter}": absent`,
      `"${chapter}": { page: ${page}, anchor: ${anchor} }`,
    );
    const snippets = goodSnippets(reference, chapter);
    expect(snippets).toContain("```d2\n");
    await writeFile(path.join(folder, page), `<a id="${anchor}"></a>\n${snippets}`);
  }
  await writeFile(path.join(folder, "arc42.yml"), record);

  for (const { page } of Object.values(PAGES)) {
    const written = await cli(root, "d2", `docs/system/${page}`);
    expect(written.out).not.toMatch(/ d2(?: warning)?: /u);
    expect(written.code).toBe(0);
  }

  const checked = await cli(root, "check", "--offline", "--json");
  // oxlint-disable-next-line typescript/no-unsafe-type-assertion -- the shape of the --json report
  const { findings } = JSON.parse(checked.out) as {
    findings: { rule: string }[];
  };
  expect(findings.filter(({ rule }) => rule.startsWith("CR-STY-"))).toEqual([]);
});
