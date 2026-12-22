/**
 * `arc42-views` teaches the forms of chapters 3, 5, 6 and 7 by one web shop, spread over its four
 * reference files. Together their examples are one unit, so they must agree with each other the
 * way the skill's own chapters must: `d2` accepts them and `check` finds nothing in the views.
 */
import { copyFile, mkdir, readFile, writeFile } from "node:fs/promises";
import path from "node:path";

import { expect, it } from "vitest";

import { cli, plainRecord, tempRoots } from "./unit.js";

const ROOT = path.resolve(import.meta.dirname, "..", "..");
const REFERENCES = path.join(ROOT, "skills", "arc42-views", "references");
const CHAPTERS = [
  { chapter: "3", reference: "context.md", page: "03-context-and-scope" },
  { chapter: "5", reference: "building-blocks.md", page: "05-building-block-view" },
  { chapter: "6", reference: "runtime.md", page: "06-runtime-view" },
  { chapter: "7", reference: "deployment.md", page: "07-deployment-view" },
];
const EXAMPLES = {
  markdown: { fence: /^````markdown\n(.*?)^````$/gmsu, extension: "md" },
  asciidoc: { fence: /^```asciidoc\n(.*?)^```$/gmsu, extension: "adoc" },
};

const tempRoot = tempRoots("arc42-views-examples-");

/** The unit the examples of one format make up, one page per reference file. */
async function exampleUnit(format: "markdown" | "asciidoc"): Promise<string> {
  const { fence, extension } = EXAMPLES[format];
  const root = await tempRoot();
  const folder = path.join(root, "docs", "system");
  await mkdir(folder, { recursive: true });
  await copyFile(
    path.join(ROOT, "shared", "companion", "diagram-style.d2"),
    path.join(folder, "diagram-style.d2"),
  );
  let record = plainRecord(format, false);
  for (const { chapter, reference, page } of CHAPTERS) {
    const text = await readFile(path.join(REFERENCES, reference), "utf8");
    const examples = [...text.matchAll(fence)].map(([, example]) => example);
    expect(examples).not.toEqual([]);
    await writeFile(path.join(folder, `${page}.${extension}`), examples.join("\n"));
    record = record.replace(
      `"${chapter}": absent`,
      `"${chapter}": { page: ${page}.${extension}, anchor: section-${page.slice(3)} }`,
    );
  }
  await writeFile(path.join(folder, "arc42.yml"), record);
  return root;
}

async function findings(root: string): Promise<{ rule: string }[]> {
  const { out } = await cli(root, "check", "--offline", "--json");
  // oxlint-disable-next-line typescript/no-unsafe-type-assertion -- the shape of the --json report
  return (JSON.parse(out) as { findings: { rule: string }[] }).findings;
}

it("the Markdown examples of the view references form one unit without a finding in its views", async () => {
  const root = await exampleUnit("markdown");
  for (const { page } of CHAPTERS) {
    const written = await cli(root, "d2", `docs/system/${page}.md`);
    expect(written.out).not.toMatch(/d2(?: warning)?:/u);
    expect(written.code).toBe(0);
  }

  const found = await findings(root);
  expect(found.filter(({ rule }) => /^CR-(?:VIEW|STY|SET-06)/u.test(rule))).toEqual([]);
});

it("the AsciiDoc tables of the view references are in their present form and complete", async () => {
  const found = await findings(await exampleUnit("asciidoc"));
  expect(found.filter(({ rule }) => /^CR-(?:VIEW-14|SET-06)/u.test(rule))).toEqual([]);
});
