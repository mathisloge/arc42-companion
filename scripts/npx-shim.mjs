/**
 * The `npx` of a pre-test: it runs the working tree's `arc42-companion` for the skill's pinned
 * run command (`npx --yes arc42-companion@X.Y.Z <subcommand> …`) and logs each call with its
 * output, which `scripts/grade-chat.mjs` reads (docs/spec/evaluation.md section 8).
 *
 * The driver puts a two-line `npx` on the skill process's `PATH`:
 *
 *   #!/bin/sh
 *   exec node <working tree>/scripts/npx-shim.mjs "$@"
 *
 * and sets `ARC42_CLI_LOG` to the log file. Each call appends one JSON line:
 * `{ time, cwd, args, stdout, stderr, status }`, `time` in ISO 8601, `args` the CLI's own
 * arguments (the package and npx's options dropped). stdin, stdout, stderr and the exit code
 * pass through unchanged. It sets `BROWSER` to the no-op `true`, so `changes --open` writes a
 * large write's Review page and prints its path, but no browser tab opens. Run after `pnpm build`.
 *
 * Exit codes: the CLI's; 127 for any other package; 2 without `ARC42_CLI_LOG`.
 */
import { spawnSync } from "node:child_process";
import { appendFileSync } from "node:fs";
import path from "node:path";

const PACKAGE = "arc42-companion";
const BIN = path.join(import.meta.dirname, "..", "build", "cli", "bin.js");

const argv = process.argv.slice(2);
const log = process.env["ARC42_CLI_LOG"];
const at = argv.findIndex((argument) => !argument.startsWith("-"));
const spec = at < 0 ? "" : argv[at];

if (log === undefined || log === "") {
  process.stderr.write("npx shim: set ARC42_CLI_LOG to the log file\n");
  process.exitCode = 2;
} else if (spec !== PACKAGE && !spec.startsWith(`${PACKAGE}@`)) {
  process.stderr.write(`npx shim: only runs ${PACKAGE}, not "${spec}"\n`);
  process.exitCode = 127;
} else {
  const args = argv.slice(at + 1);
  const time = new Date().toISOString();
  const result = spawnSync(process.execPath, [BIN, ...args], {
    stdio: ["inherit", "pipe", "pipe"],
    env: { ...process.env, BROWSER: "true" },
    encoding: "utf8",
    maxBuffer: 64 * 1024 * 1024,
  });
  process.stdout.write(result.stdout);
  process.stderr.write(result.stderr);
  const status = result.status ?? 1;
  const entry = { time, cwd: process.cwd(), args, stdout: result.stdout, stderr: result.stderr };
  appendFileSync(log, `${JSON.stringify({ ...entry, status })}\n`);
  process.exitCode = status;
}
