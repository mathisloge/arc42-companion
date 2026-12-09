/**
 * Runs the review-pane mod's tests (ADR 0026): `claude plugin test` on a copy of the plugin
 * manifest and `hooks/`. At the repository root `claude plugin test` would also run every
 * `*.test.ts` under `tests/`, which are vitest's, so the mod is tested in a folder of its own.
 *
 * Usage: node scripts/test-mod.mjs [repo-root]
 * Exits with the exit code of `claude plugin test`; 1 when `claude` cannot start.
 */
import { spawnSync } from "node:child_process";
import { cpSync, mkdtempSync, rmSync } from "node:fs";
import os from "node:os";
import path from "node:path";

/** The paths of the plugin that the mod and its tests need. */
const PATHS = [".claude-plugin/plugin.json", "hooks"];

function main(root) {
  const folder = mkdtempSync(path.join(os.tmpdir(), "arc42-mod-"));
  try {
    for (const relative of PATHS) {
      cpSync(path.join(root, relative), path.join(folder, relative), { recursive: true });
    }
    const result = spawnSync("claude", ["plugin", "test", folder], { stdio: "inherit" });
    if (result.error !== undefined) {
      console.log(`claude plugin test did not start: ${result.error.message}`);
      return 1;
    }
    return result.status ?? 1;
  } finally {
    rmSync(folder, { recursive: true, force: true });
  }
}

process.exitCode = main(path.resolve(process.argv[2] ?? "."));
