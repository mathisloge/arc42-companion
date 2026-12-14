/**
 * The grouped Change summary (ADR 0027) through `run`, one case folder per behaviour under
 * `tests/changes/cases/<case>/`:
 *
 * - `before/`: the working directory as the git index holds it;
 * - `after/`: the files the write changes, copied over the working tree unstaged;
 * - `files.json`: the files of the write, as `changes` takes them;
 * - `expected.txt`: what `changes <files>` prints;
 * - `expected.json`: what `changes <files> --json` prints, its `summary` the text above.
 *
 * Adding a case never touches this file.
 */
import { execFileSync } from "node:child_process";
import { readdirSync } from "node:fs";
import { cp, mkdtemp, readFile, rm } from "node:fs/promises";
import os from "node:os";
import path from "node:path";

import { describe, expect, it } from "vitest";

import { run } from "../../ts/cli/index.js";
import { testIo } from "../cli/io.js";

const CASES = path.resolve(import.meta.dirname, "cases");
/** git needs an identity; nothing of the machine's own config applies. */
const GIT_ENV = { ...process.env, GIT_CONFIG_GLOBAL: os.devNull, GIT_CONFIG_SYSTEM: os.devNull };

/** Stage a case: `before/` in the git index, `after/` over the working tree; run `body` in it. */
async function staged<T>(folder: string, body: (work: string) => Promise<T>): Promise<T> {
  const base = await mkdtemp(path.join(os.tmpdir(), "arc42-changes-"));
  const work = path.join(base, "work");
  try {
    await cp(path.join(folder, "before"), work, { recursive: true });
    const env = { ...GIT_ENV, GIT_CEILING_DIRECTORIES: base };
    execFileSync("git", ["init", "--quiet", "--initial-branch=main"], { cwd: work, env });
    execFileSync("git", ["add", "-A"], { cwd: work, env });
    await cp(path.join(folder, "after"), work, { recursive: true });
    return await body(work);
  } finally {
    await rm(base, { recursive: true, force: true });
  }
}

async function changes(work: string, args: string[]): Promise<{ code: number; out: string }> {
  const io = testIo(work);
  const code = await run(["changes", ...args], io);
  return { code, out: io.out() };
}

const cases = readdirSync(CASES).toSorted();

describe.each(cases)("the case %s", (name) => {
  const folder = path.join(CASES, name);

  it("prints the expected text and --json", async () => {
    // oxlint-disable-next-line typescript/no-unsafe-type-assertion -- files.json holds a list of strings
    const files = JSON.parse(await readFile(path.join(folder, "files.json"), "utf8")) as string[];
    const text = await readFile(path.join(folder, "expected.txt"), "utf8");
    const json: unknown = JSON.parse(await readFile(path.join(folder, "expected.json"), "utf8"));

    await staged(folder, async (work) => {
      expect(await changes(work, files)).toEqual({ code: 0, out: text });
      const written = await changes(work, [...files, "--json"]);
      expect(written.code).toBe(0);
      expect(JSON.parse(written.out)).toEqual(json);
      expect(JSON.parse(written.out)).toMatchObject({ summary: text });
    });
  });
});
