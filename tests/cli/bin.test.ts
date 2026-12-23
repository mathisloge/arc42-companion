/**
 * The smoke tests of the built `bin` (`pnpm build` first; `pnpm test` does): the
 * subcommands are tested through `run`. They cover what only the `bin` does, such as building
 * the browser from the environment (a recording `$BROWSER`). Finding VS Code (`vsCodeEditor`)
 * has no test.
 */
import { execFileSync, spawnSync } from "node:child_process";
import { cp, mkdtemp, readFile, rm, writeFile } from "node:fs/promises";
import os from "node:os";
import path from "node:path";

import { expect, it, onTestFinished } from "vitest";

import manifest from "../../package.json" with { type: "json" };

const REPOSITORY = path.resolve(import.meta.dirname, "..", "..");

it("the built bin prints the version of the package's manifest", () => {
  const bin = path.join(REPOSITORY, manifest.bin["arc42-companion"]);

  const result = spawnSync(process.execPath, [bin, "--version"], { encoding: "utf8" });

  expect(result.stderr).toBe("");
  expect(result.status).toBe(0);
  expect(result.stdout).toBe(`${manifest.version}\n`);
});

it("the built bin finds the Q42 list the package ships", () => {
  const bin = path.join(REPOSITORY, manifest.bin["arc42-companion"]);

  const result = spawnSync(process.execPath, [bin, "q42", "--resolve", "uptime"], {
    encoding: "utf8",
  });

  expect(result.stderr).toBe("");
  expect(result.status).toBe(0);
  expect(result.stdout).toBe("#availability\n");
  expect(manifest.files).toContain("data/");
});

it("the built bin opens a large write's Review page with the command in $BROWSER", async () => {
  const bin = path.join(REPOSITORY, manifest.bin["arc42-companion"]);
  const work = await mkdtemp(path.join(os.tmpdir(), "arc42-bin-"));
  onTestFinished(() => rm(work, { recursive: true, force: true }));
  const folder = path.join(REPOSITORY, "tests/changes/cases/review-page");
  await cp(path.join(folder, "before"), work, { recursive: true });
  const git = { ...process.env, GIT_CONFIG_GLOBAL: os.devNull, GIT_CONFIG_SYSTEM: os.devNull };
  execFileSync("git", ["init", "--quiet"], { cwd: work, env: git });
  execFileSync("git", ["add", "-A"], { cwd: work, env: git });
  await cp(path.join(folder, "after"), work, { recursive: true });
  // A recording browser: it writes the file it is asked to open.
  const opened = path.join(work, "opened.txt");
  const browser = path.join(work, "browser.sh");
  await writeFile(browser, `#!/bin/sh\nprintf '%s' "$1" > '${opened}'\n`, { mode: 0o755 });
  const env: NodeJS.ProcessEnv = { ...process.env, BROWSER: browser };
  delete env["TERM_PROGRAM"];

  const result = spawnSync(
    process.execPath,
    [bin, "changes", "docs/03-context-and-scope.md", "--open"],
    {
      cwd: work,
      env,
      encoding: "utf8",
    },
  );

  expect(result.status).toBe(0);
  const shown = /Review page: (?<page>\S+)\n$/u.exec(result.stdout)?.groups?.["page"] ?? "";
  expect(shown).toMatch(/^\.arc42\/review\/[0-9a-f]{12}\.html$/u);
  // The browser runs detached: wait for it to record the page.
  await expect.poll(() => readFile(opened, "utf8").catch(() => "")).toBe(path.join(work, shown));
});
