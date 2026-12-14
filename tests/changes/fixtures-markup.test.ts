/**
 * The Change summary holds no page markup (AC-CHAT-01): `changes` over every page of every
 * eval Fixture, each page new to the git index so all of it is summarised, passes `markup`
 * for the page's format. Both run through `run`.
 */
import { execFileSync } from "node:child_process";
import { readdirSync } from "node:fs";
import { cp, mkdtemp, rm } from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import { Readable } from "node:stream";

import { describe, expect, it } from "vitest";

import { run } from "../../ts/cli/index.js";
import { testIo } from "../cli/io.js";

const FIXTURES = path.resolve(import.meta.dirname, "..", "..", "evals", "fixtures");
const FORMATS = [
  { format: "markdown", suffix: ".md" },
  { format: "asciidoc", suffix: ".adoc" },
];

/** Every file below `folder`, relative to it, POSIX. */
function filesBelow(folder: string): string[] {
  return readdirSync(folder, { recursive: true, withFileTypes: true })
    .filter((entry) => entry.isFile())
    .map((entry) => path.relative(folder, path.join(entry.parentPath, entry.name)))
    .map((file) => file.split(path.sep).join("/"))
    .toSorted();
}

describe.each(readdirSync(FIXTURES).toSorted())("the Fixture %s", (fixture) => {
  it.each(FORMATS)("summarises its $format pages without markup", async ({ format, suffix }) => {
    const environment = path.join(FIXTURES, fixture, "environment");
    const pages = filesBelow(environment).filter((file) => file.endsWith(suffix));
    if (pages.length === 0) return;
    const base = await mkdtemp(path.join(os.tmpdir(), "arc42-fixture-"));
    try {
      const work = path.join(base, "work");
      await cp(environment, work, { recursive: true });
      execFileSync("git", ["init", "--quiet"], { cwd: work, stdio: "pipe" });

      const summary = testIo(work);
      expect(await run(["changes", ...pages], summary)).toBe(0);
      expect(summary.out()).toMatch(/^.+ — .+:\d+\n.+\n- (?:Added|Section text): /u);

      const checked = { ...testIo(work), stdin: Readable.from([summary.out()]) };
      const code = await run(["markup", "--format", format], checked);
      expect(checked.out()).toBe("");
      expect(code).toBe(0);
    } finally {
      await rm(base, { recursive: true, force: true });
    }
  });
});
