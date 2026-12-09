/**
 * `arc42-companion changes <file>… [--proposed <copy>]… [--open]`: the Change summary of
 * one write, through `run`. The `before` case is a git repository with one unit per format
 * whose index holds the pages as they were; a test copies the pages of `after` over the
 * working tree (or, for `--proposed`, into proposed copies), so the summary compares the two.
 * Chapter 8 of both units is not in plugin form.
 */
import { execFileSync } from "node:child_process";
import { existsSync } from "node:fs";
import { cp, mkdir, readFile, rm, writeFile } from "node:fs/promises";
import path from "node:path";

import { afterEach, beforeEach, describe, expect, it } from "vitest";

import { run } from "../../ts/cli/index.js";
import { testIo } from "../cli/io.js";
import { stage } from "../rule-cases/cases.js";

const BEFORE = path.resolve(import.meta.dirname, "before");
const AFTER = path.resolve(import.meta.dirname, "after");

let staged: Awaited<ReturnType<typeof stage>>;

beforeEach(async () => {
  staged = await stage(BEFORE);
});

afterEach(async () => {
  await staged.remove();
});

/** Copy the pages of `after` over the working tree, so they are the unstaged change. */
async function write(): Promise<void> {
  await cp(AFTER, staged.work, { recursive: true });
}

/** Run `arc42-companion changes …args` in the staged case. */
async function changes(...args: string[]): Promise<{ code: number; out: string; err: string }> {
  const io = testIo(staged.work, staged.fetcher, staged.d2);
  const code = await run(["changes", ...args], io);
  return { code, out: io.out(), err: io.err() };
}

/** The summary as printed: its lines, each ending in a newline. */
const printed = (...lines: string[]): string => lines.map((line) => `${line}\n`).join("");

const ADR = "Decision ADR-07 Stop every motor on any encoder fault";

// The lines differ by format: an AsciiDoc table has its attribute and delimiter lines, and
// its fields are one line each rather than table rows.
describe.each([
  {
    unit: "docs/markdown",
    suffix: "md",
    glossary: { encoder: 6, ramp: 7, station: 8 },
    decisions: { status: 9, text: 12, added: 15 },
    blocks: { moved: 19 },
    concepts: { security: 6, row: 11, section: 13, text: 15 },
  },
  {
    unit: "docs/asciidoc",
    suffix: "adoc",
    glossary: { encoder: 7, ramp: 8, station: 9 },
    decisions: { status: 8, text: 11, added: 14 },
    blocks: { moved: 17 },
    concepts: { security: 6, row: 12, section: 15, text: 17 },
  },
])("in $unit", ({ unit, suffix, glossary, decisions, blocks, concepts }) => {
  const glossaryPage = `${unit}/12-glossary.${suffix}`;
  const decisionsPage = `${unit}/09-architecture-decisions.${suffix}`;
  const blocksPage = `${unit}/05-building-block-view.${suffix}`;
  const conceptsPage = `${unit}/08-concepts.${suffix}`;

  it("prints a changed field, a removed and an added row of a table form by Entry", async () => {
    await write();

    expect(await changes(glossaryPage)).toEqual({
      code: 0,
      out: printed(
        `Glossary › Encoder — ${glossaryPage}:${glossary.encoder}`,
        `Glossary term Encoder · Definition: Counts the turns of one wheel. → Counts the turns of one wheel and its direction. · ${glossaryPage}:${glossary.encoder}`,
        `Removed: Glossary term Ramp · ${glossaryPage}:${glossary.ramp}`,
        `Added: Glossary term Ground station · ${glossaryPage}:${glossary.station}`,
      ),
      err: "",
    });
  });

  it("prints only the changed words of prose, with a few words around them", async () => {
    await write();

    expect(await changes(decisionsPage)).toEqual({
      code: 0,
      out: printed(
        `Architecture Decisions › ADR-07 Stop every motor on any encoder fault — ${decisionsPage}:${decisions.status}`,
        `${ADR} · Status: proposed → accepted · ${decisionsPage}:${decisions.status}`,
        `${ADR} · Text: … stops every motor at once, because a single … the recovery takes an hour. → … stops every motor within 200 ms, because a single … the recovery takes a day. · ${decisionsPage}:${decisions.text}`,
        `Added: Decision ADR-08 Send telemetry over one radio link · ${decisionsPage}:${decisions.added}`,
      ),
      err: "",
    });
  });

  it("prints an Entry that moved to another parent", async () => {
    await write();

    expect(await changes(blocksPage)).toEqual({
      code: 0,
      out: printed(
        `Building Block View › Motor driver — ${blocksPage}:${blocks.moved}`,
        `Moved: Motor driver from RoverControl to Telemetry · ${blocksPage}:${blocks.moved}`,
      ),
      err: "",
    });
  });

  it("reads a chapter not in plugin form line by line, with its sections", async () => {
    await write();

    expect(await changes(conceptsPage)).toEqual({
      code: 0,
      out: printed(
        `Cross-cutting Concepts › Security — ${conceptsPage}:${concepts.security}`,
        `Changed: Security is important. We follow security best practices. → Security is important. We follow the OWASP top ten. · ${conceptsPage}:${concepts.security}`,
        `Changed: Updates | Applied monthly. → Updates | Applied every week. · ${conceptsPage}:${concepts.row}`,
        `Removed: section Logging (3 lines) · ${conceptsPage}:${concepts.section}`,
        `Added: section Retries · ${conceptsPage}:${concepts.section}`,
        `Added: Every call to the ground station is retried twice. · ${conceptsPage}:${concepts.text}`,
      ),
      err: "",
    });
  });
});

describe("a write over several files", () => {
  const glossary = "docs/markdown/12-glossary.md";
  const decisions = "docs/markdown/09-architecture-decisions.md";
  const summary = printed(
    `Glossary › Encoder — ${glossary}:6`,
    `Glossary term Encoder · Definition: Counts the turns of one wheel. → Counts the turns of one wheel and its direction. · ${glossary}:6`,
    `Removed: Glossary term Ramp · ${glossary}:7`,
    `Added: Glossary term Ground station · ${glossary}:8`,
    "",
    `Architecture Decisions › ADR-07 Stop every motor on any encoder fault — ${decisions}:9`,
    `${ADR} · Status: proposed → accepted · ${decisions}:9`,
    `${ADR} · Text: … stops every motor at once, because a single … the recovery takes an hour. → … stops every motor within 200 ms, because a single … the recovery takes a day. · ${decisions}:12`,
    `Added: Decision ADR-08 Send telemetry over one radio link · ${decisions}:15`,
  );

  it("prints one block per file, in the order given", async () => {
    await write();

    expect(await changes(glossary, decisions)).toEqual({ code: 0, out: summary, err: "" });
  });

  it("compares each file with its proposed copy, also outside a git repository", async () => {
    await rm(path.join(staged.work, ".git"), { recursive: true });
    const proposed = path.join(".arc42", "proposed");
    await cp(AFTER, path.join(staged.work, proposed), { recursive: true });
    const copy = (file: string): string => path.join(proposed, file);

    expect(
      await changes(
        glossary,
        decisions,
        "--proposed",
        copy(glossary),
        "--proposed",
        copy(decisions),
      ),
    ).toEqual({ code: 0, out: summary, err: "" });
  });

  it("names a file that did not change", async () => {
    await write();
    const unchanged = "docs/markdown/arc42.yml";

    expect((await changes(glossary, unchanged)).out).toBe(
      `${summary.split("\n").slice(0, 4).join("\n")}\n\nNo change. · ${unchanged}\n`,
    );
  });
});

describe("the whole of a file", () => {
  const risks = "docs/markdown/11-risks.md";

  it("prints a file the index does not hold as added", async () => {
    await writeFile(
      path.join(staged.work, risks),
      [
        '<a id="section-technical-risks"></a>',
        "# Risks and Technical Debts",
        "",
        '<a id="risk-01"></a>',
        "## RISK-01 The radio link drops in dust storms",
        "",
      ].join("\n"),
    );

    expect(await changes(risks)).toEqual({
      code: 0,
      out: printed(
        `Risks and Technical Debts — ${risks}:2`,
        `Added: section Risks and Technical Debts · ${risks}:2`,
        `Added: Risk RISK-01 The radio link drops in dust storms · ${risks}:5`,
      ),
      err: "",
    });
  });

  it("prints a deleted page as its removed sections", async () => {
    const glossary = "docs/markdown/12-glossary.md";
    await rm(path.join(staged.work, glossary));

    expect(await changes(glossary)).toEqual({
      code: 0,
      out: printed(
        `Glossary — ${glossary}:2`,
        `Removed: section Glossary (7 lines) · ${glossary}:2`,
      ),
      err: "",
    });
  });

  it("prints a file that is no page as changed, as a whole", async () => {
    const record = "docs/markdown/arc42.yml";
    await writeFile(path.join(staged.work, record), "version: 1\n");

    expect(await changes(record)).toEqual({
      code: 0,
      out: printed(`arc42.yml — ${record}:1`, `Changed: file arc42.yml · ${record}:1`),
      err: "",
    });
  });

  it("prints No change. when no file changed", async () => {
    expect(await changes("docs/markdown/12-glossary.md")).toEqual({
      code: 0,
      out: "No change.\n",
      err: "",
    });
  });
});

describe("usage errors", () => {
  it("exits 2 outside a git repository for a file without its proposed copy", async () => {
    await rm(path.join(staged.work, ".git"), { recursive: true });

    expect(await changes("docs/markdown/12-glossary.md")).toEqual({
      code: 2,
      out: "",
      err: "docs/markdown/12-glossary.md is not in a git repository; give its --proposed copy\n",
    });
  });

  it("exits 2 when --proposed is not given once per file", async () => {
    const { code, err } = await changes(
      "docs/markdown/12-glossary.md",
      "docs/markdown/08-concepts.md",
      "--proposed",
      "copy.md",
    );

    expect({ code, err }).toEqual({
      code: 2,
      err: "give --proposed once per file, in the order of the files\n",
    });
  });
});

/** An editor that records what it is asked to open, one call per entry, instead of opening it. */
function recorder(): { open(...args: string[]): Promise<void>; calls: string[][] } {
  const calls: string[][] = [];
  return {
    calls,
    open: (...args) => {
      calls.push(args);
      return Promise.resolve();
    },
  };
}

describe("--open", () => {
  const glossary = "docs/markdown/12-glossary.md";

  it("opens nothing and writes nothing outside VS Code", async () => {
    await write();
    const io = testIo(staged.work);

    expect(await run(["changes", glossary, "--open"], io)).toBe(0);
    expect(io.out()).toMatch(/^Glossary › Encoder/u);
    expect(existsSync(path.join(staged.work, ".arc42"))).toBe(false);
  });

  it("inside VS Code opens the diff of the index version with the file", async () => {
    await write();
    const editor = recorder();
    const io = { ...testIo(staged.work), editor };

    expect(await run(["changes", glossary, "--open"], io)).toBe(0);
    const review = path.join(staged.work, ".arc42", "review", glossary);
    expect(editor.calls).toEqual([["--diff", review, path.join(staged.work, glossary)]]);
    expect(await readFile(review, "utf8")).toBe(
      await readFile(path.join(BEFORE, glossary), "utf8"),
    );
    expect(await readFile(path.join(staged.work, ".arc42", ".gitignore"), "utf8")).toBe("*\n");
  });
});

/** A chapter 3 page whose diagram ends in `last`. */
function contextPage(last: string): string {
  return [
    '<a id="section-context-and-scope"></a>',
    "# Context and Scope",
    "",
    "The rover talks to the ground station.",
    "",
    "```d2",
    "# arc42:style begin",
    "classes: { subject: { shape: rectangle } }",
    "# arc42:style end",
    'rover: "Rover"',
    'station: "Ground station"',
    'lander: "Lander"',
    'rover -> station: "telemetry"',
    last,
    "```",
    "",
  ].join("\n");
}

/** An AsciiDoc chapter 3 page: a `d2::` diagram, then a D2 block without an id ending in `last`. */
function adoc(last: string): string {
  return [
    "[[section-context-and-scope]]",
    "== Context and Scope",
    "",
    "d2::d2/power.d2[]",
    "",
    "[d2]",
    "----",
    "rover -> station",
    last,
    "----",
    "",
  ].join("\n");
}

describe("a diagram", () => {
  const context = "docs/markdown/03-context-and-scope.md";

  it("prints the edges added and removed, as D2 reads both versions", async () => {
    await writeFile(path.join(staged.work, context), contextPage('lander -> rover: "power"'));
    execFileSync("git", ["add", context], { cwd: staged.work, stdio: "pipe" });
    await writeFile(path.join(staged.work, context), contextPage('rover -> lander: "status"'));

    expect(await changes(context)).toEqual({
      code: 0,
      out: printed(
        `Context and Scope — ${context}:6`,
        `Diagram 03-context-and-scope-1: 1 edge added, 1 removed · ${context}:6`,
      ),
      err: "",
    });
  });

  it("without an id is named as d2 preview names its files, a d2:: diagram before it counted, and --open renders its sketch itself", async () => {
    const page = "docs/asciidoc/03-context-and-scope.adoc";
    await mkdir(path.join(staged.work, "docs/asciidoc/d2"));
    await writeFile(path.join(staged.work, "docs/asciidoc/d2/power.d2"), "lander -> rover\n");
    await writeFile(path.join(staged.work, page), adoc("lander -> rover"));
    execFileSync("git", ["add", "."], { cwd: staged.work, stdio: "pipe" });
    await writeFile(path.join(staged.work, page), adoc("rover -> lander"));
    const editor = recorder();
    const io = { ...testIo(staged.work), editor, raster: () => Promise.resolve(new Uint8Array()) };

    expect(await run(["changes", page, "--open"], io)).toBe(0);
    expect(io.out()).toContain(
      `Diagram 03-context-and-scope-2: 1 edge added, 1 removed · ${page}:6`,
    );
    const png = path.join(staged.work, ".arc42", "sketch", "03-context-and-scope-2.after.png");
    expect(editor.calls).toContainEqual([png]);
  });
});

describe("--json", () => {
  it("writes each file's header and changes, and the summary as printed, without diagrams", async () => {
    await write();
    const glossary = "docs/markdown/12-glossary.md";
    const text = (await changes(glossary)).out;
    const { code, out } = await changes(glossary, "--json");

    expect(code).toBe(0);
    expect(JSON.parse(out)).toEqual({
      files: [
        {
          file: glossary,
          header: `Glossary › Encoder — ${glossary}:6`,
          changes: [
            {
              kind: "field",
              entry: "Glossary term Encoder",
              field: "Definition",
              old: "Counts the turns of one wheel.",
              new: "Counts the turns of one wheel and its direction.",
              line: 6,
            },
            {
              kind: "removed",
              entry: "Glossary term Ramp",
              field: null,
              old: "Glossary term Ramp",
              new: null,
              line: 7,
            },
            {
              kind: "added",
              entry: "Glossary term Ground station",
              field: null,
              old: null,
              new: "Glossary term Ground station",
              line: 8,
            },
          ],
        },
      ],
      summary: text,
      exit_code: 0,
    });
  });
});

const CONTEXT = "docs/markdown/03-context-and-scope.md";
/** The change lines of the context diagram's change, as `d2 preview` prints them. */
const LINES = ["+ Rover → Lander: status", "- Lander → Rover: power"];

/** A file of the workspace folder's `sketch/` in the staged case. */
const sketch = (file: string): string => path.join(staged.work, ".arc42", "sketch", file);

/** The context page, its diagram ending in `lander -> rover` in the index and `last` now. */
async function changeDiagram(last = 'rover -> lander: "status"'): Promise<void> {
  await writeFile(path.join(staged.work, CONTEXT), contextPage('lander -> rover: "power"'));
  execFileSync("git", ["add", CONTEXT], { cwd: staged.work, stdio: "pipe" });
  await writeFile(path.join(staged.work, CONTEXT), contextPage(last));
}

/** A D2.js that cannot load. */
const noD2 = (): Promise<never> => Promise.reject(new Error("no wasm"));

describe("--preview", () => {
  it("prints the same text and renders the before and after of each changed diagram", async () => {
    await changeDiagram();
    const plain = await changes(CONTEXT);

    expect(await changes(CONTEXT, "--preview")).toEqual(plain);
    expect(await readFile(sketch("03-context-and-scope-1.before.svg"), "utf8")).toContain("power");
    expect(await readFile(sketch("03-context-and-scope-1.after.svg"), "utf8")).toContain("status");
    expect(existsSync(sketch("03-context-and-scope-1.after.png"))).toBe(true);
  });

  it("with --json writes each file's diagrams as d2 preview names them, and the summary", async () => {
    await changeDiagram();
    await write();
    const glossary = "docs/markdown/12-glossary.md";
    const text = (await changes(CONTEXT, glossary)).out;
    const { code, out } = await changes(CONTEXT, glossary, "--json", "--preview");

    expect(code).toBe(0);
    expect(JSON.parse(out)).toMatchObject({
      files: [
        {
          file: CONTEXT,
          diagrams: [
            {
              id: "03-context-and-scope-1",
              line: 6,
              png: ".arc42/sketch/03-context-and-scope-1.after.png",
              svg_before: ".arc42/sketch/03-context-and-scope-1.before.svg",
              svg_after: ".arc42/sketch/03-context-and-scope-1.after.svg",
              changes: LINES,
              rendered: true,
            },
          ],
        },
        { file: glossary, diagrams: [] },
      ],
      summary: text,
      exit_code: 0,
    });
  });

  it("reports a diagram it cannot rasterise as not rendered, with its change lines, and exits 0", async () => {
    await changeDiagram();
    const io = { ...testIo(staged.work), raster: () => Promise.reject(new Error("no font")) };

    expect(await run(["changes", CONTEXT, "--json", "--preview"], io)).toBe(0);
    expect(JSON.parse(io.out())).toMatchObject({
      files: [
        {
          diagrams: [{ id: "03-context-and-scope-1", png: null, changes: LINES, rendered: false }],
        },
      ],
    });
  });

  it("reports a diagram as not rendered and exits 0 when D2.js cannot load", async () => {
    await changeDiagram();
    const io = testIo(staged.work, staged.fetcher, noD2);

    expect(await run(["changes", CONTEXT, "--json", "--preview"], io)).toBe(0);
    expect(JSON.parse(io.out())).toMatchObject({
      files: [
        {
          diagrams: [
            {
              id: "03-context-and-scope-1",
              png: null,
              rendered: false,
              reason: "D2.js could not load",
            },
          ],
        },
      ],
    });
  });

  it("reports a diagram D2 rejects as not rendered and exits 0", async () => {
    await changeDiagram("rover -> {");

    const { code, out } = await changes(CONTEXT, "--json", "--preview");

    expect(code).toBe(0);
    expect(JSON.parse(out)).toMatchObject({
      files: [{ diagrams: [{ id: "03-context-and-scope-1", png: null, rendered: false }] }],
    });
  });
});
