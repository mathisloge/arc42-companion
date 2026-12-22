/**
 * What `run` costs in a workspace of many units: `changes` reads only the unit that holds a
 * page of the write, and git is asked about a repository once, however many units it holds.
 * The review pane waits for `changes`, and a workspace may hold a thousand units (this
 * repository's rule cases). Counted, not timed: the git processes started and the files read.
 */
import { execFileSync } from "node:child_process";
import * as fs from "node:fs/promises";
import path from "node:path";

import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { run } from "../../ts/cli/index.js";
import { testIo } from "../cli/io.js";
import { stage } from "../rule-cases/cases.js";

vi.mock("node:fs/promises", { spy: true });

const BEFORE = path.resolve(import.meta.dirname, "before");
const AFTER = path.resolve(import.meta.dirname, "after");
const GLOSSARY = "docs/markdown/12-glossary.md";

let staged: Awaited<ReturnType<typeof stage>>;
let log: string;
const searched = process.env["PATH"];

/** Stage the write, and put a `git` first on `PATH` that logs its call and runs the real one. */
beforeEach(async () => {
  staged = await stage(BEFORE);
  await fs.cp(AFTER, staged.work, { recursive: true });
  const real = execFileSync("sh", ["-c", "command -v git"], { encoding: "utf8" }).trim();
  const bin = path.join(path.dirname(staged.work), "bin");
  log = path.join(bin, "git.log");
  await fs.mkdir(bin);
  await fs.writeFile(
    path.join(bin, "git"),
    `#!/bin/sh\necho "$*" >> '${log}'\nexec '${real}' "$@"\n`,
    { mode: 0o755 },
  );
  process.env["PATH"] = `${bin}${path.delimiter}${searched ?? ""}`;
});

afterEach(async () => {
  process.env["PATH"] = searched;
  await staged.remove();
});

/** Add `count` units beside the write's own, tracked by the same repository. */
async function addUnits(count: number): Promise<void> {
  for (let index = 0; index < count; index += 1) {
    const unit = path.join(staged.work, "others", `unit-${index}`);
    await fs.cp(path.join(BEFORE, "docs/markdown"), unit, { recursive: true });
  }
  execFileSync("git", ["add", "others"], { cwd: staged.work, stdio: "pipe" });
}

/** Run the CLI: its output, the git calls it made and the files it read. */
async function measured(...args: string[]) {
  await fs.rm(log, { force: true });
  vi.mocked(fs.readFile).mockClear();
  const io = testIo(staged.work, staged.fetcher, staged.d2);
  const code = await run(args, io);
  const read = vi
    .mocked(fs.readFile)
    .mock.calls.flatMap(([file]) => (typeof file === "string" ? [file] : []));
  const git = (await fs.readFile(log, "utf8")).trim().split("\n");
  return { code, out: io.out(), git, read };
}

describe("in a workspace of many units", () => {
  it("changes reads no page of a unit the write does not touch, and says the same", async () => {
    const alone = await measured("changes", GLOSSARY, "--json");
    await addUnits(5);
    const among = await measured("changes", GLOSSARY, "--json");

    expect(among.code).toBe(0);
    expect(among.out).toBe(alone.out);
    expect(among.git.length).toBe(alone.git.length);
    expect(among.read).toContain(
      path.join(staged.work, "docs/markdown/09-architecture-decisions.md"),
    );
    expect(among.read.filter((file) => /others.*\.md$/u.test(file))).toEqual([]);
  });

  it("changes reads an unchanged page once for both sides of the write", async () => {
    const { read } = await measured("changes", GLOSSARY);
    const page = path.join(staged.work, "docs/markdown/09-architecture-decisions.md");

    expect(read.filter((file) => file === page)).toHaveLength(1);
  });

  it("changes reads no other unit for a file that is neither a page nor a D2 file", async () => {
    await addUnits(5);
    const record = "docs/markdown/arc42.yml";
    await fs.appendFile(path.join(staged.work, record), "# changed\n");
    const { out, read } = await measured("changes", record);

    expect(out).toContain("Changed: file arc42.yml");
    expect(read.filter((file) => /others.*\.md$/u.test(file))).toEqual([]);
  });

  it("changes reviews a D2 file as the diagram of a page of another unit that names it", async () => {
    const page = "docs/asciidoc/03-context-and-scope.adoc";
    const drawn = "docs/markdown/power.d2";
    await fs.writeFile(
      path.join(staged.work, page),
      "[[section-context-and-scope]]\n== Context and Scope\n\nd2::../markdown/power.d2[]\n",
    );
    await fs.writeFile(path.join(staged.work, drawn), "a -> b\n");
    execFileSync("git", ["add", page, drawn], { cwd: staged.work, stdio: "pipe" });
    await fs.writeFile(path.join(staged.work, drawn), "b -> a\n");
    const { out } = await measured("changes", drawn);

    expect(out).toContain(`Diagram 03-context-and-scope-1: 1 edge added, 1 removed · ${drawn}:1`);
  });

  it("check asks git about the repository once, however many units it holds", async () => {
    const alone = await measured("check", "--offline");
    await addUnits(5);
    const among = await measured("check", "--offline");

    expect(among.git).toEqual(alone.git);
    expect(among.git.filter((call) => call.includes("ls-files"))).toHaveLength(1);
  });

  it("a unit in a repository of its own is asked about there", async () => {
    await addUnits(1);
    const own = path.join(staged.work, "others/unit-0");
    execFileSync("git", ["init", "--quiet"], { cwd: own, stdio: "pipe" });
    const { git } = await measured("check", "--offline");

    expect(git.filter((call) => call.includes("ls-files"))).toHaveLength(2);
  });
});
