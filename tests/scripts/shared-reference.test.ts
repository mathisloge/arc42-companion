/**
 * Build step and CI check `scripts/build-shared-reference.mjs`: every skill carries copies of
 * the shared reference that equal their sources. Without arguments but a root it builds the
 * copies; with `--check` it writes nothing and lists the copies that drifted.
 */
import { existsSync } from "node:fs";
import { mkdir, readFile, rm, unlink } from "node:fs/promises";
import path from "node:path";

import { describe, expect, it } from "vitest";

import { edit, REPOSITORY, runScript, sandbox, write } from "./support.js";

const SCRIPT = "build-shared-reference.mjs";
const SKILLS = [
  "arc42-check",
  "arc42-constraints",
  "arc42-concepts",
  "arc42-decisions",
  "arc42-glossary",
  "arc42-quality-goals",
  "arc42-quality-scenarios",
  "arc42-risks",
  "arc42-purpose",
  "arc42-setup",
  "arc42-stakeholders",
  "arc42-views",
];
const RUN_COMMAND = "references/companion/run-command.md";

const build = (root: string) => runScript(SCRIPT, [root]);
const check = (root: string) => runScript(SCRIPT, ["--check", root]);

/** A copy of the skills and the shared reference. */
const copy = () => sandbox(["skills", "shared"]);

describe("the repository", () => {
  it("carries copies that equal their sources", () => {
    const result = check(REPOSITORY);

    expect(result.out).toContain(`every copy equals its source (${SKILLS.length} skills)`);
    expect(result.code).toBe(0);
  });

  it.each(SKILLS)("%s carries both shared folders", (skill) => {
    const references = path.join(REPOSITORY, "skills", skill, "references");
    const wanted = [
      "companion/run-command.md",
      "companion/writing-for-agents/LICENSE",
      "companion/domain-modeling/LICENSE",
      "arc42/LICENSE",
      "arc42/ATTRIBUTION.md",
      "arc42/en/labels.yml",
    ];

    expect(wanted.filter((file) => !existsSync(path.join(references, file)))).toEqual([]);
  });
});

describe("building", () => {
  it("recreates the copies of every skill from the shared folders", async () => {
    const root = await copy();
    for (const skill of SKILLS) {
      await rm(path.join(root, "skills", skill, "references"), { recursive: true });
    }

    const built = build(root);
    const checked = check(root);

    expect(built.out).toContain(`copied the shared reference into ${SKILLS.length} skills`);
    expect(built.code).toBe(0);
    expect(checked.code).toBe(0);
    const source = await readFile(path.join(root, "shared", "companion", "run-command.md"), "utf8");
    for (const skill of SKILLS) {
      expect(await readFile(path.join(root, "skills", skill, RUN_COMMAND), "utf8")).toBe(source);
    }
  });

  it("fills a skill added later", async () => {
    const root = await copy();
    await write(root, "skills/arc42-future/SKILL.md", "---\nname: arc42-future\n---\n");

    build(root);

    expect(existsSync(path.join(root, "skills", "arc42-future", RUN_COMMAND))).toBe(true);
    expect(existsSync(path.join(root, "skills", "arc42-future", "references/arc42/LICENSE"))).toBe(
      true,
    );
  });

  it("removes a stray file, leaving each copy exactly equal to its source", async () => {
    const root = await copy();
    await write(root, "skills/arc42-quality-goals/references/companion/stray.md", "stray\n");

    build(root);

    expect(
      existsSync(path.join(root, "skills/arc42-quality-goals/references/companion/stray.md")),
    ).toBe(false);
  });

  it("fails, writing nothing, when a shared folder is missing", async () => {
    const root = await copy();
    await rm(path.join(root, "shared", "companion"), { recursive: true });

    const result = build(root);

    expect(result.code).toBe(1);
    expect(result.out).toContain("shared/companion/: missing source folder");
    expect(existsSync(path.join(root, "skills", "arc42-setup", "references", "arc42"))).toBe(true);
  });
});

describe("checking", () => {
  it("fails on a companion copy that differs from its source", async () => {
    const root = await copy();
    await edit(root, `skills/arc42-setup/${RUN_COMMAND}`, (text) => `${text}edited in the copy\n`);

    const result = check(root);

    expect(result.code).toBe(1);
    expect(result.out).toContain(
      `skills/arc42-setup/references/companion/run-command.md: differs from shared/companion/run-command.md`,
    );
    expect(result.out).toContain("run `node scripts/build-shared-reference.mjs` and commit");
  });

  it("fails on a CC BY-SA copy that differs from its source", async () => {
    const root = await copy();
    await edit(
      root,
      "skills/arc42-stakeholders/references/arc42/ATTRIBUTION.md",
      (text) => `${text}edited in the copy\n`,
    );

    const result = check(root);

    expect(result.code).toBe(1);
    expect(result.out).toContain("skills/arc42-stakeholders/references/arc42/ATTRIBUTION.md");
  });

  it("fails on a changed source until the build has run", async () => {
    const root = await copy();
    await edit(root, "shared/companion/run-command.md", (text) => `${text}a new line\n`);

    const stale = check(root);
    build(root);
    const fresh = check(root);

    expect(stale.code).toBe(1);
    expect(fresh.code).toBe(0);
  });

  it("fails on a missing copy", async () => {
    const root = await copy();
    await unlink(path.join(root, "skills/arc42-check/references/arc42/en/labels.yml"));

    const result = check(root);

    expect(result.code).toBe(1);
    expect(result.out).toContain(
      "skills/arc42-check/references/arc42/en/labels.yml: missing, copy of shared/arc42-cc-by-sa/en/labels.yml",
    );
  });

  it("fails on a file in a copy that its source does not have", async () => {
    const root = await copy();
    await write(root, "skills/arc42-quality-goals/references/companion/stray.md", "stray\n");

    const result = check(root);

    expect(result.code).toBe(1);
    expect(result.out).toContain(
      "skills/arc42-quality-goals/references/companion/stray.md: not in shared/companion/",
    );
  });

  it("fails on a skill without references", async () => {
    const root = await copy();
    await mkdir(path.join(root, "skills", "arc42-future"));
    await write(root, "skills/arc42-future/SKILL.md", "---\nname: arc42-future\n---\n");

    const result = check(root);

    expect(result.code).toBe(1);
    expect(result.out).toContain(
      "skills/arc42-future/references/companion/run-command.md: missing",
    );
  });
});
