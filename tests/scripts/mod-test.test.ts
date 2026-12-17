/**
 * `scripts/test-mod.mjs`: runs `claude plugin test` on a copy of the plugin manifest and
 * `hooks/`, so the review-pane mod's tests run without vitest's tests of `tests/`. A fake
 * `claude` on the `PATH` logs its arguments and the files of the folder it is given.
 */
import { chmod, readFile } from "node:fs/promises";
import path from "node:path";

import { expect, it } from "vitest";

import { emptySandbox, runScript, sandbox, write } from "./support.js";

const SCRIPT = "test-mod.mjs";

async function fakeClaude(root: string): Promise<string> {
  const bin = path.join(root, "bin");
  await write(
    root,
    "bin/claude",
    `#!/bin/sh\nprintf '%s\\n' "$1 $2" > "${root}/calls.log"\n` +
      `(cd "$3" && find . -type f | sort) >> "${root}/calls.log"\nexit "\${FAKE_EXIT:-0}"\n`,
  );
  await chmod(path.join(bin, "claude"), 0o755);
  return bin;
}

function testMod(repository: string, bin: string, exit = 0) {
  return runScript(SCRIPT, [repository], {
    env: {
      ...process.env,
      PATH: `${bin}${path.delimiter}${process.env["PATH"] ?? ""}`,
      FAKE_EXIT: String(exit),
    },
  });
}

it("runs `claude plugin test` on the manifest and hooks/ alone, and passes its exit code", async () => {
  const repository = await sandbox([".claude-plugin", "hooks", "tests/scripts/support.ts"]);
  const root = await emptySandbox();
  const bin = await fakeClaude(root);

  expect(testMod(repository, bin).code).toBe(0);
  expect((await readFile(path.join(root, "calls.log"), "utf8")).split("\n")).toEqual([
    "plugin test",
    "./.claude-plugin/plugin.json",
    "./hooks/choose-cli.test.ts",
    "./hooks/choose-cli.ts",
    "./hooks/draw-view.ts",
    "./hooks/hooks.json",
    "./hooks/register.tsx",
    "./hooks/review-pane.fixture.ts",
    "./hooks/review-pane.test.ts",
    "",
  ]);
  expect(testMod(repository, bin, 1).code).toBe(1);
});

it("fails when `claude` cannot start", async () => {
  const repository = await sandbox([".claude-plugin", "hooks"]);

  const result = runScript(SCRIPT, [repository], { env: { ...process.env, PATH: "" } });

  expect(result.code).toBe(1);
  expect(result.out).toContain("claude plugin test did not start");
});
