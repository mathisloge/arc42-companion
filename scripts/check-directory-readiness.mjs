/**
 * CI check: the repository meets the plugin directory's blocking checklist.
 *
 * README of at least 40 words, a LICENSE, exact pins on every `npx`, `pnpm dlx` and `uvx`
 * command of the shared reference, no symlinks, no LFS, no submodules, no tracked file over
 * 256 KiB.
 *
 * Usage: node scripts/check-directory-readiness.mjs [repo-root]
 * Exit 0 when ready, 1 otherwise.
 */
import { execFileSync } from "node:child_process";
import { existsSync, readdirSync, readFileSync, statSync } from "node:fs";
import path from "node:path";

const MIN_README_WORDS = 40;
const MAX_FILE_BYTES = 256 * 1024;
const SYMLINK_MODE = "120000";
const GITLINK_MODE = "160000";
/**
 * A runner command is pinned when its package carries an exact version: `pkg@1.2.3` or
 * `@v1.2.3`. The package is the argument after the flags `--from`, `--yes` and `-y`.
 */
const RUNNER_COMMAND = /\b(uvx|npx|pnpm dlx)\s+(?:(?:--from|--yes|-y)\s+)*(\S+)/gu;
const EXACT_PIN = /@v?\d+\.\d+\.\d+\S*$|==\d+\.\d+\.\d+\S*$/u;

/** `[mode, path]` of every file in the git index. */
function trackedFiles(root) {
  const output = execFileSync("git", ["ls-files", "-s", "-z"], { cwd: root, encoding: "utf8" });
  return output
    .split("\0")
    .filter((record) => record !== "")
    .map((record) => {
      const [meta, file] = record.split("\t");
      return [meta.split(" ")[0], file];
    });
}

/** Problems with the README length and the LICENSE file. */
function readmeAndLicenceProblems(root) {
  const problems = [];
  const readme = path.join(root, "README.md");
  const words = existsSync(readme)
    ? readFileSync(readme, "utf8")
        .split(/\s+/u)
        .filter((word) => word !== "").length
    : 0;
  if (words < MIN_README_WORDS) {
    problems.push(`README.md: ${words} words, needs at least ${MIN_README_WORDS}`);
  }
  if (!existsSync(path.join(root, "LICENSE"))) problems.push("LICENSE: missing");
  return problems;
}

/** Symlinks, submodules, oversized files and Git LFS among tracked files. */
function trackedFileProblems(root) {
  const problems = [];
  for (const [mode, file] of trackedFiles(root)) {
    const absolute = path.join(root, file);
    if (mode === SYMLINK_MODE) problems.push(`${file}: symlink`);
    else if (mode === GITLINK_MODE) problems.push(`${file}: submodule`);
    else if (!existsSync(absolute)) continue;
    else if (statSync(absolute).size > MAX_FILE_BYTES) {
      problems.push(`${file}: ${statSync(absolute).size} bytes, over ${MAX_FILE_BYTES}`);
    } else if (
      path.basename(file) === ".gitattributes" &&
      readFileSync(absolute, "utf8").includes("filter=lfs")
    ) {
      problems.push(`${file}: Git LFS`);
    }
  }
  return problems;
}

/** Runner commands in the shared reference without an exact version. */
function runnerPinProblems(root) {
  const folder = path.join(root, "shared", "companion");
  const problems = [];
  const files = readdirSync(folder, { recursive: true, withFileTypes: true })
    .filter((entry) => entry.isFile())
    .map((entry) => path.join(entry.parentPath, entry.name))
    .toSorted();
  for (const file of files) {
    const relative = path.relative(root, file).split(path.sep).join("/");
    readFileSync(file, "utf8")
      .split(/\r?\n/u)
      .forEach((line, index) => {
        for (const [, runner, argument] of line.matchAll(RUNNER_COMMAND)) {
          if (!EXACT_PIN.test(argument.replaceAll("`", ""))) {
            problems.push(`${relative}:${index + 1}: ${runner} without an exact pin: ${argument}`);
          }
        }
      });
  }
  return problems;
}

/** Print every readiness problem; return 0 when there is none, else 1. */
function main(root) {
  const problems = [
    ...readmeAndLicenceProblems(root),
    ...trackedFileProblems(root),
    ...runnerPinProblems(root),
  ];
  for (const problem of problems) console.log(problem);
  if (problems.length > 0) return 1;
  console.log(
    "directory-ready: README, LICENSE, exact runner pins, no symlinks, LFS, submodules or large files",
  );
  return 0;
}

process.exitCode = main(path.resolve(process.argv[2] ?? process.cwd()));
