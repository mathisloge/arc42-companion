/**
 * A release bump (`cz bump`, the way `.github/workflows/release.yml` runs it) writes the new
 * version into package.json and the version files, and its `pre_bump_hooks` carries it into
 * the copies in every skill. commitizen runs through `uvx` at the version of its pre-commit
 * hook (`.pre-commit-config.yaml`), so this test needs `uv` and, the first time, the network.
 */
import { spawnSync } from "node:child_process";
import { readFile } from "node:fs/promises";
import path from "node:path";

import { beforeEach, expect, it } from "vitest";

import { git, GIT_ENV, REPOSITORY, runScript, sandbox, write } from "./support.js";

const COPY = "skills/arc42-setup/references/companion/run-command.md";
const WORKFLOW_COPY = "skills/arc42-setup/references/companion/diagram-bridge-workflow.yml";
const SLOW = 120_000;

let root = "";

/** The commitizen version CI uses: the one of the pre-commit hook. */
async function commitizenVersion(): Promise<string> {
  const config = await readFile(path.join(REPOSITORY, ".pre-commit-config.yaml"), "utf8");
  const version = /commitizen-tools\/commitizen\s+rev: v(\S+)/u.exec(config)?.[1];
  if (version === undefined) throw new Error("no commitizen hook in .pre-commit-config.yaml");
  return version;
}

/** `cz bump --devrelease 1 --yes` in the sandbox. */
async function bump(): Promise<{ code: number | null; text: string }> {
  const result = spawnSync(
    "uvx",
    [
      "--from",
      `commitizen@${await commitizenVersion()}`,
      "cz",
      "bump",
      "--devrelease",
      "1",
      "--yes",
    ],
    { cwd: root, env: GIT_ENV, encoding: "utf8" },
  );
  return { code: result.status, text: result.stdout + result.stderr };
}

/** The files that hold the version: package.json and the version files of `.cz.yaml`. */
const VERSION_FILES = [
  "package.json",
  ".claude-plugin/plugin.json",
  "shared/companion/run-command.md",
  "shared/companion/diagram-bridge-workflow.yml",
];

/**
 * Sets the sandbox to version 0.0.0, whatever version the repository is at now, and refreshes
 * the copies in every skill, so the bump below always starts from the same place.
 */
async function startAtZero(): Promise<void> {
  const manifest = await readFile(path.join(root, "package.json"), "utf8");
  const live = /"version":\s*"([^"]+)"/u.exec(manifest)?.[1];
  if (live === undefined) throw new Error("package.json has no version");
  for (const file of VERSION_FILES) {
    const text = await readFile(path.join(root, file), "utf8");
    await write(root, file, text.replaceAll(live, "0.0.0"));
  }
  const built = runScript("build-shared-reference.mjs", [root]);
  if (built.code !== 0) throw new Error(`build-shared-reference failed: ${built.out}`);
}

/** A git repository of the files a release touches: version 0.0.0 tagged, a feature after it. */
beforeEach(async () => {
  root = await sandbox([
    "package.json",
    ".cz.yaml",
    ".claude-plugin",
    "shared",
    "skills",
    "scripts/build-shared-reference.mjs",
  ]);
  await startAtZero();
  git(root, "init", "-q", "-b", "develop");
  git(root, "add", "-A");
  git(root, "commit", "-q", "-m", "chore: start");
  git(root, "tag", "v0.0.0");
  await write(root, "feature.txt", "a feature\n");
  git(root, "add", "-A");
  git(root, "commit", "-q", "-m", "feat: add a feature");
});

it(
  "refreshes the copies in every skill and commits them with the bump",
  async () => {
    const bumped = await bump();
    const checked = runScript("build-shared-reference.mjs", ["--check", root]);

    expect(bumped.text).toContain("v0.1.0-dev.1");
    expect(bumped.code).toBe(0);
    expect(await readFile(path.join(root, COPY), "utf8")).toContain("arc42-companion@0.1.0-dev.1");
    expect(await readFile(path.join(root, WORKFLOW_COPY), "utf8")).toContain(
      "arc42-companion@0.1.0-dev.1 bridge verify",
    );
    expect(checked.code).toBe(0);
    expect(git(root, "show", "--name-only", "HEAD")).toContain(COPY);
    expect(git(root, "status", "--porcelain")).toBe("");
  },
  SLOW,
);

it(
  "leaves package.json and the other version files in agreement",
  async () => {
    const bumped = await bump();
    const agreement = runScript("check-version-agreement.mjs", [root]);

    expect(bumped.code).toBe(0);
    expect(await readFile(path.join(root, "package.json"), "utf8")).toContain(
      '"version": "0.1.0-dev.1"',
    );
    expect(agreement.out).toContain("version files agree: 0.1.0-dev.1");
    expect(agreement.code).toBe(0);
  },
  SLOW,
);
