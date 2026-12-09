/**
 * CI check `scripts/check-skill-text.mjs` (AC-CHAT-11): every Refinement order in a skill's
 * `SKILL.md` or reference files has one question line per stage, and no skill or shared
 * reference says "show the full diff". Runs on a sandbox of `skills/` and `shared/`.
 */
import { expect, it } from "vitest";

import { edit, runSandboxed, runScript, sandbox, write } from "./support.js";

const SCRIPT = "check-skill-text.mjs";

async function copy(): Promise<string> {
  return sandbox([`scripts/${SCRIPT}`, "skills", "shared"]);
}

/** A minimal skill that refines Entries, with the given Refinement order section. */
const skill = (order: string): string =>
  [
    "---",
    "name: arc42-sample",
    "---",
    "",
    "## The Entry and its Refinement order",
    "",
    "One sample is one **Entry**. Its stages, one per message:",
    "",
    order,
    "",
    "## 1. Refine",
    "",
    'Follow "Refine one Entry at a time" in `skill-behaviour.md`.',
    "",
  ].join("\n");

it("passes on the repository", () => {
  const result = runScript(SCRIPT, []);

  expect(result.out).toMatch(
    /^skill text: \d+ Refinement orders with \d+ stages in \d+ skills checked\n$/u,
  );
  expect(result.code).toBe(0);
});

it("fails on a skill or shared reference that says show the full diff", async () => {
  const root = await copy();
  await edit(root, "shared/companion/skill-behaviour.md", (text) =>
    text.replace("# Shared skill behaviour\n", "# Shared skill behaviour\n\nShow the full diff.\n"),
  );
  await edit(
    root,
    "skills/arc42-risks/SKILL.md",
    (text) => `${text}\nThen show the full diff of it.\n`,
  );

  const result = runSandboxed(root, SCRIPT, []);

  expect(result.out).toContain(
    'shared/companion/skill-behaviour.md:3: says "show the full diff"\n',
  );
  expect(result.out).toMatch(/skills\/arc42-risks\/SKILL\.md:\d+: says "show the full diff"\n/u);
  expect(result.code).toBe(1);
});

it("fails on a listed stage without a question line, or with two", async () => {
  const root = await copy();
  await write(
    root,
    "skills/arc42-sample/SKILL.md",
    skill(
      [
        '1. **Name**: the sample\'s name. Question: "What do we call <sample>?"',
        "2. **Why**: why it exists.",
        '3. **Limits**: where it stops. Question: "Where does it stop?"',
        '   Question: "And what then?"',
      ].join("\n"),
    ),
  );

  const result = runSandboxed(root, SCRIPT, []);

  expect(result.out).toContain("skills/arc42-sample/SKILL.md:10: stage Why has no question line\n");
  expect(result.out).toContain(
    "skills/arc42-sample/SKILL.md:11: stage Limits has 2 question lines\n",
  );
  expect(result.code).toBe(1);
});

it("fails on a stage table without a Question column, and on a row without a question", async () => {
  const root = await copy();
  await write(
    root,
    "skills/arc42-sample/SKILL.md",
    skill(["| # | Stage | Ask for |", "|---|---|---|", "| 1 | **Name** | the name |"].join("\n")),
  );
  await write(
    root,
    "skills/arc42-sample/references/second.md",
    [
      "# Second Entry",
      "",
      "| # | Stage | Ask for | Question |",
      "|---|---|---|---|",
      '| 1 | **Title** | the title | "What is <it> called?" |',
      "| 2 | **Status** | the status | the status word |",
      "",
    ].join("\n"),
  );

  const result = runSandboxed(root, SCRIPT, []);

  expect(result.out).toContain(
    "skills/arc42-sample/SKILL.md:9: Refinement order table has no Question column\n",
  );
  expect(result.out).toContain(
    "skills/arc42-sample/references/second.md:6: stage Status has no question line\n",
  );
  expect(result.code).toBe(1);
});

it("fails on a skill that refines Entries but holds no Refinement order", async () => {
  const root = await copy();
  await write(
    root,
    "skills/arc42-sample/SKILL.md",
    '---\nname: arc42-sample\n---\n\nFollow "Refine one Entry at a time" in `skill-behaviour.md`.\n',
  );

  const result = runSandboxed(root, SCRIPT, []);

  expect(result.out).toContain(
    "skills/arc42-sample/SKILL.md: refines Entries but holds no Refinement order\n",
  );
  expect(result.code).toBe(1);
});

it("passes on a well-formed sample skill, list and table alike", async () => {
  const root = await copy();
  await write(
    root,
    "skills/arc42-sample/SKILL.md",
    skill(
      [
        '1. **Name**: the name. Question: "What do we call <sample>?"',
        "2. **Why**: why it exists, with its source.",
        "   - a sub-point of the stage",
        '   Question: "Why does <sample> exist here?"',
      ].join("\n"),
    ),
  );
  await write(
    root,
    "skills/arc42-sample/references/second.md",
    [
      "| # | Stage | Question |",
      "|---|---|---|",
      '| 1 | **Title** | "What is <it> called?" |',
      "",
    ].join("\n"),
  );

  const result = runSandboxed(root, SCRIPT, []);

  expect(result.out).not.toContain("arc42-sample");
});
