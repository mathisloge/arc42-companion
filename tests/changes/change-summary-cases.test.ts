/**
 * The grouped Change summary (ADR 0027) through `run`, one case folder per behaviour under
 * `tests/changes/cases/<case>/`:
 *
 * - `before/`: the working directory as the git index holds it;
 * - `after/`: the files the write changes, copied over the working tree unstaged;
 * - `files.json`: the files of the write, as `changes` takes them;
 * - `expected.txt`: what `changes <files>` prints;
 * - `expected.json`: what `changes <files> --json` prints, its `summary` the text above;
 * - `options.json` (optional): `{ "args": [...], "rasteriser": "fails", "removes": [...] }`,
 *   the arguments given to every run after the files (`--preview`), a stand-in rasteriser
 *   that fails, and the files the write removes from the working tree (`after/` may then be
 *   absent);
 * - `expected-open.txt` (optional): what `changes <files> --open` prints outside VS Code, with
 *   a recording browser. When its last line is `Review page: <path>`, the browser was asked
 *   to open that page once and the page equals `expected.html`; otherwise it was asked for
 *   nothing and no page was written. A diagram's SVGs are inlined as data URLs: each must
 *   hold a sketch of `.arc42/sketch/` from its `<svg` on, and `expected.html` shows it as `data:image/svg+xml;base64,…`,
 *   so a new D2.js never changes the expected file.
 *
 * Adding a case never touches this file.
 */
import { execFileSync } from "node:child_process";
import { existsSync, readdirSync } from "node:fs";
import { cp, mkdtemp, readFile, readdir, rm } from "node:fs/promises";
import os from "node:os";
import path from "node:path";

import { describe, expect, it } from "vitest";

import { run } from "../../ts/cli/index.js";
import { testIo } from "../cli/io.js";

const CASES = path.resolve(import.meta.dirname, "cases");
/** git needs an identity; nothing of the machine's own config applies. */
const GIT_ENV = { ...process.env, GIT_CONFIG_GLOBAL: os.devNull, GIT_CONFIG_SYSTEM: os.devNull };
const PAGE_LINE = /^Review page: (?<page>.+)$/u;
const SVG_URL = /data:image\/svg\+xml;base64,(?<data>[A-Za-z0-9+/=]+)/gu;

/**
 * Stage a case: `before/` in the git index, `after/` over the working tree and the removed
 * files gone from it; run `body` in it.
 */
async function staged<T>(
  folder: string,
  { removes = [] }: Options,
  body: (work: string) => Promise<T>,
): Promise<T> {
  const base = await mkdtemp(path.join(os.tmpdir(), "arc42-changes-"));
  const work = path.join(base, "work");
  try {
    await cp(path.join(folder, "before"), work, { recursive: true });
    const env = { ...GIT_ENV, GIT_CEILING_DIRECTORIES: base };
    execFileSync("git", ["init", "--quiet", "--initial-branch=main"], { cwd: work, env });
    execFileSync("git", ["add", "-A"], { cwd: work, env });
    if (existsSync(path.join(folder, "after"))) {
      await cp(path.join(folder, "after"), work, { recursive: true });
    }
    for (const file of removes) await rm(path.join(work, file));
    return await body(work);
  } finally {
    await rm(base, { recursive: true, force: true });
  }
}

/** A case's `options.json`. */
interface Options {
  readonly args?: readonly string[];
  readonly rasteriser?: "fails";
  readonly removes?: readonly string[];
}

async function optionsOf(folder: string): Promise<Options> {
  const file = path.join(folder, "options.json");
  // oxlint-disable-next-line typescript/no-unsafe-type-assertion -- options.json holds the case's Options
  return existsSync(file) ? (JSON.parse(await readFile(file, "utf8")) as Options) : {};
}

/** A test `Io` on `work`, with the case's stand-in rasteriser. */
function caseIo(work: string, options: Options) {
  const io = testIo(work);
  if (options.rasteriser !== "fails") return io;
  return { ...io, raster: () => Promise.reject(new Error("the stand-in rasteriser fails")) };
}

async function changes(
  work: string,
  args: string[],
  options: Options,
): Promise<{ code: number; out: string }> {
  const io = caseIo(work, options);
  const code = await run(["changes", ...args, ...(options.args ?? [])], io);
  return { code, out: io.out() };
}

/** A browser that records the files it is asked to open, one call per entry. */
function recorder(): { open(file: string): Promise<void>; calls: string[][] } {
  const calls: string[][] = [];
  return {
    calls,
    open: (file) => {
      calls.push([file]);
      return Promise.resolve();
    },
  };
}

/** The page with each inlined SVG checked against the sketches and shown as `…`. */
async function withSketchesShown(work: string, page: string): Promise<string> {
  const folder = path.join(work, ".arc42", "sketch");
  // Each page's sketches sit in its own sketch folder below `sketch/`.
  const names = existsSync(folder) ? await readdir(folder, { recursive: true }) : [];
  const sketches = await Promise.all(
    names
      .filter((name) => name.endsWith(".svg"))
      .map(async (name) => {
        const sketch = await readFile(path.join(folder, name));
        return sketch.subarray(sketch.indexOf("<svg"));
      }),
  );
  for (const { groups } of page.matchAll(SVG_URL)) {
    const svg = Buffer.from(groups?.["data"] ?? "", "base64");
    expect(sketches.some((sketch) => sketch.equals(svg))).toBe(true);
  }
  return page.replaceAll(SVG_URL, "data:image/svg+xml;base64,…");
}

const cases = readdirSync(CASES).toSorted();

describe.each(cases)("the case %s", (name) => {
  const folder = path.join(CASES, name);
  const expectedOpen = path.join(folder, "expected-open.txt");

  it("prints the expected text and --json", async () => {
    // oxlint-disable-next-line typescript/no-unsafe-type-assertion -- files.json holds a list of strings
    const files = JSON.parse(await readFile(path.join(folder, "files.json"), "utf8")) as string[];
    const text = await readFile(path.join(folder, "expected.txt"), "utf8");
    const json: unknown = JSON.parse(await readFile(path.join(folder, "expected.json"), "utf8"));

    const options = await optionsOf(folder);
    await staged(folder, options, async (work) => {
      expect(await changes(work, files, options)).toEqual({ code: 0, out: text });
      const written = await changes(work, [...files, "--json"], options);
      expect(written.code).toBe(0);
      expect(JSON.parse(written.out)).toEqual(json);
      expect(JSON.parse(written.out)).toMatchObject({ summary: text });
    });
  });

  it.runIf(existsSync(expectedOpen))(
    "with --open outside VS Code writes and opens the Review page of a large write only",
    async () => {
      // oxlint-disable-next-line typescript/no-unsafe-type-assertion -- files.json holds a list of strings
      const files = JSON.parse(await readFile(path.join(folder, "files.json"), "utf8")) as string[];
      const text = await readFile(expectedOpen, "utf8");

      const options = await optionsOf(folder);
      await staged(folder, options, async (work) => {
        const browser = recorder();
        const io = { ...caseIo(work, options), browser };
        expect(await run(["changes", ...files, "--open", ...(options.args ?? [])], io)).toBe(0);
        expect(io.out()).toBe(text);
        const shown = PAGE_LINE.exec(text.trimEnd().split("\n").at(-1) ?? "")?.groups?.["page"];
        const page = shown === undefined ? null : path.join(work, shown);
        expect(browser.calls).toEqual(page === null ? [] : [[page]]);
        expect(existsSync(path.join(work, ".arc42", "review"))).toBe(page !== null);
        const written =
          page === null ? null : await withSketchesShown(work, await readFile(page, "utf8"));
        const expected = path.join(folder, "expected.html");
        expect(written).toBe(existsSync(expected) ? await readFile(expected, "utf8") : null);
        // Self-contained, and nothing on it answers: no script, form, button, URL or comment.
        expect(written ?? "").not.toMatch(/<script|<form|<button|<!--|https?:|\/\//iu);
      });
    },
  );
});
