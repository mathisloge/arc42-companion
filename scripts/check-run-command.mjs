/**
 * Release check: the shared reference's run command resolves with npx, as written.
 *
 * Takes the `npx` line of `shared/companion/run-command.md`, puts `--version` in place of
 * `<subcommand>`, runs it, and expects the version from `package.json`. It runs in an empty
 * temporary directory, as in a user's repository: in the release checkout, whose package.json
 * has the package's own name and version, npx takes the checkout for the package and runs a
 * bin that was never installed.
 *
 * Usage: node scripts/check-run-command.mjs [repo-root]
 * Exit 0 when the command prints the version, 1 otherwise.
 */
import { spawnSync } from "node:child_process";
import { mkdtempSync, readFileSync, rmSync } from "node:fs";
import os from "node:os";
import path from "node:path";

const REFERENCE = "shared/companion/run-command.md";

/** Run the pinned run command with `--version`; return 0 when it prints the version. */
function main(root) {
  const expected = JSON.parse(readFileSync(path.join(root, "package.json"), "utf8")).version;
  const lines = readFileSync(path.join(root, REFERENCE), "utf8")
    .split(/\r?\n/u)
    .filter((line) => line.startsWith("npx "));
  if (lines.length !== 1) {
    console.log(`${REFERENCE}: expected one run-command line, found ${lines.length}`);
    return 1;
  }

  // The line has no quoting, so splitting on whitespace is how a shell reads it.
  const [command, ...args] = lines[0].replace("<subcommand>", "--version").split(/\s+/u);
  console.log("$", [command, ...args].join(" "));
  const outside = mkdtempSync(path.join(os.tmpdir(), "run-command-"));
  const result = spawnSync(command, args, { cwd: outside, encoding: "utf8" });
  rmSync(outside, { recursive: true, force: true });
  const printed = (result.stdout ?? "").trim();
  const shown = [printed, (result.stderr ?? "").trim(), result.error?.message ?? ""];
  console.log(shown.find((text) => text !== "") ?? "");

  if (result.status !== 0 || printed !== expected) {
    console.log(`run command did not print ${expected}`);
    return 1;
  }
  console.log(`run command resolves to ${expected}`);
  return 0;
}

process.exitCode = main(path.resolve(process.argv[2] ?? process.cwd()));
