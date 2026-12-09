/**
 * CI check `scripts/check-directory-readiness.mjs`: the repository meets the plugin
 * directory's blocking checklist (a README of at least 40 words, a LICENSE, exact pins for
 * every runner command of the shared reference, no symlinks, LFS, submodules or large files).
 * The failing cases run in a small git repository of their own; the check reads its index.
 */
import { mkdir, symlink, unlink, writeFile } from "node:fs/promises";
import path from "node:path";

import { beforeEach, describe, expect, it } from "vitest";

import { edit, git, REPOSITORY, runScript, sandbox, write } from "./support.js";

const SCRIPT = "check-directory-readiness.mjs";
const RUN_COMMAND = "shared/companion/run-command.md";
const README = `# arc42-companion\n\n${"A plugin that writes and checks arc42 documentation. ".repeat(6)}\n`;

let root = "";

/** Stage everything, then run the check on the repository. */
function check() {
  git(root, "add", "-A");
  return runScript(SCRIPT, [root]);
}

/** A ready repository: a README, a LICENSE and the shared reference's run command. */
beforeEach(async () => {
  root = await sandbox([RUN_COMMAND]);
  await write(root, "README.md", README);
  await write(root, "LICENSE", "MIT License\n");
  git(root, "init", "-q");
});

it("passes on the repository", () => {
  const result = runScript(SCRIPT, [REPOSITORY]);

  expect(result.out).toContain("directory-ready:");
  expect(result.code).toBe(0);
});

it("passes on a ready repository, in the working directory by default", () => {
  git(root, "add", "-A");

  const result = runScript(SCRIPT, [], { cwd: root });

  expect(result.out).toContain("directory-ready:");
  expect(result.code).toBe(0);
});

it("fails on a README under 40 words", async () => {
  await write(root, "README.md", "# arc42-companion\n\nToo short.\n");

  const result = check();

  expect(result.code).toBe(1);
  expect(result.out).toContain("README.md: 4 words, needs at least 40");
});

it("fails on a missing LICENSE", async () => {
  await unlink(path.join(root, "LICENSE"));

  const result = check();

  expect(result.code).toBe(1);
  expect(result.out).toContain("LICENSE: missing");
});

it("fails on a symlink", async () => {
  await symlink("README.md", path.join(root, "link.md"));

  const result = check();

  expect(result.code).toBe(1);
  expect(result.out).toContain("link.md: symlink");
});

it("fails on a file over 256 KiB, and passes on one of exactly 256 KiB", async () => {
  await writeFile(path.join(root, "limit.bin"), Buffer.alloc(256 * 1024, "x"));
  const atLimit = check();
  await writeFile(path.join(root, "big.bin"), Buffer.alloc(256 * 1024 + 1, "x"));

  const result = check();

  expect(atLimit.code).toBe(0);
  expect(result.code).toBe(1);
  expect(result.out).toContain("big.bin: 262145 bytes, over 262144");
  expect(result.out).not.toContain("limit.bin");
});

it("fails on a submodule", async () => {
  const nested = path.join(root, "vendor", "lib");
  await mkdir(nested, { recursive: true });
  git(nested, "init", "-q");
  git(nested, "commit", "-q", "--allow-empty", "-m", "init");

  const result = check();

  expect(result.code).toBe(1);
  expect(result.out).toContain("vendor/lib: submodule");
});

it("fails on Git LFS tracking", async () => {
  await write(root, ".gitattributes", "*.png filter=lfs diff=lfs merge=lfs -text\n");

  const result = check();

  expect(result.code).toBe(1);
  expect(result.out).toContain(".gitattributes: Git LFS");
});

describe("runner commands of the shared reference", () => {
  it.each([
    ["uvx", "uvx arc42-companion check", "arc42-companion"],
    ["npx", "npx arc42-companion check", "arc42-companion"],
    ["npx", "npx --yes arc42-companion@latest check", "arc42-companion@latest"],
    ["pnpm dlx", "pnpm dlx arc42-companion check", "arc42-companion"],
    [
      "uvx",
      "uvx --from git+https://example.invalid/x.git arc42-companion",
      "git+https://example.invalid/x.git",
    ],
  ])("fail without an exact pin: %s %#", async (runner, line, unpinned) => {
    await edit(root, RUN_COMMAND, (text) => `${text}\n    ${line}\n`);

    const result = check();

    expect(result.code).toBe(1);
    expect(result.out).toContain(`${RUN_COMMAND}:`);
    expect(result.out).toContain(`${runner} without an exact pin: ${unpinned}`);
  });

  it.each([
    "npx --yes arc42-companion@1.2.3 check",
    "npx --yes arc42-companion@0.1.0-dev.57 check",
    "pnpm dlx arc42-companion@1.2.3 check",
    "uvx d2lang@0.10.1 --version",
    "uvx --from git+https://example.invalid/x.git@v1.2.3 arc42-companion",
  ])("pass with an exact pin: %s", async (line) => {
    await edit(root, RUN_COMMAND, (text) => `${text}\n    ${line}\n`);

    const result = check();

    expect(result.out).toContain("directory-ready:");
    expect(result.code).toBe(0);
  });
});
