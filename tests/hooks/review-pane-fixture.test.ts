/**
 * The review-pane mod's tests (`hooks/*.test.ts`, run by `claude plugin test`) have no
 * process to start, so they answer the mod's CLI calls with the texts of
 * `hooks/review-pane.fixture.ts`. This test holds those texts to what the CLI prints for the
 * fixture's write, so the pane is compared with the CLI's real output.
 */
import { execFileSync } from "node:child_process";
import { cp, mkdtemp, readFile, rm, writeFile } from "node:fs/promises";
import os from "node:os";
import path from "node:path";

import { afterEach, beforeEach, expect, it } from "vitest";

import { CHANGES, EDITS, FILES, REPORT } from "../../hooks/review-pane.fixture.js";
import { run } from "../../ts/cli/index.js";
import { testIo } from "../cli/io.js";

const ENVIRONMENT = path.resolve(
  import.meta.dirname,
  "../../evals/fixtures/markdown-single-repo/environment",
);

let base: string;
let work: string;

beforeEach(async () => {
  base = await mkdtemp(path.join(os.tmpdir(), "arc42-review-pane-"));
  work = path.join(base, "work");
  await cp(ENVIRONMENT, work, { recursive: true });
  const git = (...args: string[]): void =>
    void execFileSync("git", args, {
      cwd: work,
      stdio: "ignore",
      env: { ...process.env, GIT_CEILING_DIRECTORIES: base },
    });
  git("init", "--quiet", "--initial-branch=main");
  git("add", "-A");
  for (const { file, from, to } of EDITS) {
    const page = path.join(work, file);
    const text = await readFile(page, "utf8");
    if (!text.includes(from)) throw new Error(`${file} no longer holds the edit's text`);
    await writeFile(page, text.replace(from, to));
  }
});

afterEach(async () => {
  await rm(base, { recursive: true, force: true });
});

async function cli(...argv: string[]): Promise<{ code: number; out: string }> {
  const io = testIo(work);
  const code = await run(argv, io);
  return { code, out: io.out() };
}

it("CHANGES is what `changes` prints for the fixture's write", async () => {
  expect(await cli("changes", ...FILES)).toEqual({ code: 0, out: CHANGES });
});

it("REPORT is what `changes --json --preview` prints for the fixture's write", async () => {
  expect(await cli("changes", ...FILES, "--json", "--preview")).toEqual({ code: 0, out: REPORT });
});
