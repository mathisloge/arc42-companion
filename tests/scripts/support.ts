/**
 * What the tests of the CI and release scripts share. A script's seam is its command line:
 * `node scripts/<name>.mjs <arguments>`, its exit code and what it prints. A test that
 * changes files does it in a sandbox, a temporary folder (under `TMPDIR`) that holds copies
 * of the repository paths the script reads.
 */
import { execFileSync, spawnSync } from "node:child_process";
import { cp, mkdir, mkdtemp, readFile, rm, symlink, writeFile } from "node:fs/promises";
import os from "node:os";
import path from "node:path";

import { onTestFinished } from "vitest";

export const REPOSITORY = path.resolve(import.meta.dirname, "..", "..");

export interface Outcome {
  code: number | null;
  out: string;
  err: string;
}

/** Run `node scripts/<script> …args` (the repository's script) and collect its outcome. */
export function runScript(
  script: string,
  args: readonly string[],
  options: { cwd?: string; env?: NodeJS.ProcessEnv } = {},
): Outcome {
  const result = spawnSync(process.execPath, [path.join(REPOSITORY, "scripts", script), ...args], {
    cwd: options.cwd ?? REPOSITORY,
    env: options.env ?? process.env,
    encoding: "utf8",
  });
  return { code: result.status, out: result.stdout, err: result.stderr };
}

/**
 * A sandbox for a script that reads the built package: copies of the script, the files the
 * package ships (`package.json` `files`), the given repository paths, and the repository's
 * `node_modules` linked in, so `runSandboxed` runs the script on the sandbox's files. Run
 * after `pnpm build`.
 */
export async function builtSandbox(script: string, paths: readonly string[]): Promise<string> {
  const shipped = ["build", "data", "schema", "shared/arc42-cc-by-sa"];
  const root = await sandbox([path.join("scripts", script), ...shipped, ...paths]);
  await symlink(path.join(REPOSITORY, "node_modules"), path.join(root, "node_modules"), "dir");
  return root;
}

/** Run the copy of `scripts/<script>` in a `builtSandbox` and collect its outcome. */
export function runSandboxed(root: string, script: string, args: readonly string[]): Outcome {
  const result = spawnSync(process.execPath, [path.join(root, "scripts", script), ...args], {
    cwd: root,
    encoding: "utf8",
  });
  return { code: result.status, out: result.stdout, err: result.stderr };
}

/** An empty temporary folder, removed when the running test ends. */
export async function emptySandbox(): Promise<string> {
  const root = await mkdtemp(path.join(os.tmpdir(), "arc42-script-"));
  onTestFinished(() => rm(root, { recursive: true, force: true }));
  return root;
}

/** A temporary folder holding copies of the given repository paths (files or folders). */
export async function sandbox(paths: readonly string[]): Promise<string> {
  const root = await emptySandbox();
  for (const relative of paths) {
    await mkdir(path.dirname(path.join(root, relative)), { recursive: true });
    await cp(path.join(REPOSITORY, relative), path.join(root, relative), {
      recursive: true,
      verbatimSymlinks: true,
    });
  }
  return root;
}

/** Write a file, creating its folder. */
export async function write(
  root: string,
  relative: string,
  content: string | Uint8Array,
): Promise<void> {
  await mkdir(path.dirname(path.join(root, relative)), { recursive: true });
  await writeFile(path.join(root, relative), content);
}

/** Change a text file; a change that leaves the text as it is fails the test (it proves nothing). */
export async function edit(
  root: string,
  relative: string,
  change: (text: string) => string,
): Promise<void> {
  const file = path.join(root, relative);
  const before = await readFile(file, "utf8");
  const after = change(before);
  if (after === before) throw new Error(`${relative}: the edit changed nothing`);
  await writeFile(file, after);
}

/** Change a JSON file through a function that edits its parsed content in place. */
export async function editJson(
  root: string,
  relative: string,
  change: (data: Record<string, unknown>) => void,
): Promise<void> {
  const file = path.join(root, relative);
  // oxlint-disable-next-line typescript/no-unsafe-type-assertion -- the files edited here are JSON objects
  const data = JSON.parse(await readFile(file, "utf8")) as Record<string, unknown>;
  change(data);
  await writeFile(file, JSON.stringify(data, null, 2));
}

/** An environment where no configuration of the machine applies to git, and commits have an identity. */
export const GIT_ENV: NodeJS.ProcessEnv = {
  ...process.env,
  GIT_CONFIG_GLOBAL: os.devNull,
  GIT_CONFIG_SYSTEM: os.devNull,
  GIT_AUTHOR_NAME: "script-test",
  GIT_AUTHOR_EMAIL: "script-test@example.invalid",
  GIT_COMMITTER_NAME: "script-test",
  GIT_COMMITTER_EMAIL: "script-test@example.invalid",
};

/** Run git in a folder, under `GIT_ENV`. */
export function git(cwd: string, ...args: string[]): string {
  return execFileSync("git", args, {
    cwd,
    encoding: "utf8",
    stdio: ["ignore", "pipe", "pipe"],
    env: GIT_ENV,
  });
}
