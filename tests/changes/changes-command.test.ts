/**
 * `arc42-companion changes <file>… [--proposed <copy>]… [--open] [--preview]`: how one write
 * is compared, its diagrams and its files as a whole, through `run`. The `before` case is a
 * git repository with one unit per format whose index holds the pages as they were; a test
 * copies the pages of `after` over the working tree (or, for `--proposed`, into proposed
 * copies), so the summary compares the two. The grouped model itself is tested by the case
 * folders of `change-summary-cases.test.ts`.
 */
import { execFileSync } from "node:child_process";
import { existsSync } from "node:fs";
import { cp, mkdir, readdir, readFile, rm, writeFile } from "node:fs/promises";
import path from "node:path";

import { afterEach, beforeEach, describe, expect, it } from "vitest";

import { loadD2, run, type Io } from "../../ts/cli/index.js";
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

describe("a write over several files", () => {
  const glossary = "docs/markdown/12-glossary.md";
  const decisions = "docs/markdown/09-architecture-decisions.md";
  const glossaryBlock = [
    `Glossary › Encoder — ${glossary}:6`,
    "1 added · 1 changed · 1 removed",
    `- Changed: Glossary term Encoder · ${glossary}:6`,
    "  - Definition: … turns of one wheel. → … turns of one wheel and its direction.",
    "- Removed: Glossary term Ramp · :7",
    `- Added: Glossary term Ground station: Receives the telemetry on Earth. · ${glossary}:8`,
  ];
  const summary = printed(
    ...glossaryBlock,
    "",
    `Architecture Decisions › ADR-07 Stop every motor on any encoder fault — ${decisions}:5`,
    "1 added · 1 changed",
    `- Changed: Decision ADR-07 Stop every motor on any encoder fault · ${decisions}:5`,
    "  - Status: proposed → accepted",
    "  - Text: … stops every motor at once, because a single … → … stops every motor within 200 ms, because a single …",
    "  - Text: … the recovery takes an hour. → … the recovery takes a day.",
    `- Added: Decision ADR-08 Send telemetry over one radio link: proposed · ${decisions}:15`,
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
    const args = ["--proposed", copy(glossary), "--proposed", copy(decisions), "--json"];
    const { out } = await changes(glossary, decisions, ...args);
    // The view names each file itself, never its copy, and links nothing: the new side exists
    // only in the copy until the yes.
    expect(out).toContain('"name": "12-glossary.md",\n        "folder": "docs/markdown"');
    expect(out).not.toContain(".arc42/proposed");
    expect(out).not.toMatch(/"link": \{/u);
  });

  it("names a file that did not change", async () => {
    await write();
    const unchanged = "docs/markdown/arc42.yml";

    expect((await changes(glossary, unchanged)).out).toBe(
      printed(...glossaryBlock, "", `No change. · ${unchanged}`),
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
        "1 added · 1 section added",
        `- Added: section Risks and Technical Debts · ${risks}:2`,
        `- Added: Risk item RISK-01 The radio link drops in dust storms · ${risks}:5`,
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
        "1 section removed",
        "- Removed: section Glossary (7 lines) · :2",
      ),
      err: "",
    });
  });

  it("prints a file that is no page as changed, as a whole", async () => {
    const record = "docs/markdown/arc42.yml";
    await writeFile(path.join(staged.work, record), "version: 1\n");

    expect(await changes(record)).toEqual({
      code: 0,
      out: printed(`arc42.yml — ${record}:1`, `- Changed: file arc42.yml · ${record}:1`),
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
        "1 diagram changed",
        `- Diagram 03-context-and-scope-1: 1 edge added, 1 removed · ${context}:6`,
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
    const png = path.join(
      staged.work,
      ".arc42/sketch/docs/asciidoc/03-context-and-scope.adoc/03-context-and-scope-2.after.png",
    );
    expect(editor.calls).toContainEqual([png]);
  });
});

describe("--json", () => {
  it("writes a changed diagram as an item with its edge counts, and no preview without --preview", async () => {
    await changeDiagram();
    const text = (await changes(CONTEXT)).out;
    const { code, out } = await changes(CONTEXT, "--json");

    expect(code).toBe(0);
    expect(JSON.parse(out)).toEqual({
      files: [
        {
          file: CONTEXT,
          header: `Context and Scope — ${CONTEXT}:6`,
          counts_line: "1 diagram changed",
          change_lines: 1,
          counts: {
            added: 0,
            changed: 0,
            renamed: 0,
            moved: 0,
            removed: 0,
            restructured: 0,
            reworded: 0,
            sections_added: 0,
            sections_removed: 0,
            sections_moved: 0,
            diagrams_changed: 1,
            section_text_changed: false,
          },
          items: [
            {
              kind: "diagram",
              headline: "Diagram 03-context-and-scope-1: 1 edge added, 1 removed",
              badge: "diagram changed",
              place: { line: 6, side: "new" },
              collapsed: true,
              key: "03-context-and-scope-1",
              change: "changed",
              edges_added: 1,
              edges_removed: 1,
              children: [],
            },
          ],
          reworded_title: null,
          reworded: [],
        },
      ],
      review: {
        format: 1,
        title: "Review of this write",
        totals: "1 file · 1 diagram changed",
        blocks: [
          {
            kind: "heading",
            name: "03-context-and-scope.md",
            folder: "docs/markdown",
            counts: "1 diagram changed",
          },
          {
            kind: "card",
            key: "0.0",
            level: "item",
            badge: { text: "diagram changed", tone: "changed" },
            entry_kind: null,
            name: "03-context-and-scope-1",
            place: { label: "line 6", link: { file: CONTEXT, line: 6 } },
            note: "1 edge added, 1 removed",
            // Without a preview a diagram's card has no sketch, no Not rendered line and no change
            // lines, so no toggle: a toggle must open something.
            toggle: null,
            body: [],
          },
        ],
      },
      summary: text,
      exit_code: 0,
    });
  });

  it("says a removed diagram on the old side, its edges counted against an empty side", async () => {
    await writeFile(path.join(staged.work, CONTEXT), contextPage('lander -> rover: "power"'));
    execFileSync("git", ["add", CONTEXT], { cwd: staged.work, stdio: "pipe" });
    const page = await readFile(path.join(staged.work, CONTEXT), "utf8");
    await writeFile(path.join(staged.work, CONTEXT), page.replace(/```d2[\s\S]*```\n/u, ""));

    const { code, out } = await changes(CONTEXT, "--json", "--preview");

    expect(code).toBe(0);
    expect(JSON.parse(out)).toMatchObject({
      files: [
        {
          counts_line: "1 diagram changed",
          items: [
            {
              kind: "diagram",
              headline: "Diagram 03-context-and-scope-1: 0 edges added, 2 removed",
              badge: "diagram removed",
              place: { line: 6, side: "old" },
              collapsed: true,
              change: "removed",
            },
          ],
        },
      ],
    });
    expect(JSON.parse(out)).not.toHaveProperty("files.0.items.0.preview");
  });
});

const CONTEXT = "docs/markdown/03-context-and-scope.md";
/** The change lines of the context diagram's change, as `d2 preview` prints them. */
const LINES = ["+ Rover → Lander: status", "- Lander → Rover: power"];

/** A file of the workspace folder's `sketch/` in the staged case. */
const sketch = (file: string): string => path.join(staged.work, ".arc42", "sketch", file);

/** An AsciiDoc chapter 3 page whose only diagram is a D2 block without an id ending in `last`. */
function adocBlock(last: string): string {
  return [
    "[[section-context-and-scope]]",
    "== Context and Scope",
    "",
    "[d2]",
    "----",
    "rover -> station",
    last,
    "----",
    "",
  ].join("\n");
}

/** The context page, its diagram ending in `lander -> rover` in the index and `last` now. */
async function changeDiagram(last = 'rover -> lander: "status"'): Promise<void> {
  await writeFile(path.join(staged.work, CONTEXT), contextPage('lander -> rover: "power"'));
  execFileSync("git", ["add", CONTEXT], { cwd: staged.work, stdio: "pipe" });
  await writeFile(path.join(staged.work, CONTEXT), contextPage(last));
}

/** A D2.js that cannot load. */
const noD2 = (): Promise<never> => Promise.reject(new Error("no wasm"));

/**
 * A run of `changes` on the context page with the real D2.js, and how often D2.js read a source
 * in it: validated it or compiled its graph.
 */
async function reads(...args: string[]): Promise<number> {
  let count = 0;
  const counting: Io["d2"] = async () => {
    const d2 = await loadD2();
    return {
      version: d2.version,
      validate: (source: string) => {
        count += 1;
        return d2.validate(source);
      },
      format: (source: string) => d2.format(source),
      render: (source: string) => d2.render(source),
      graph: (source: string) => {
        count += 1;
        return d2.graph(source);
      },
      dispose: () => d2.dispose(),
    };
  };
  const io = testIo(staged.work, staged.fetcher, counting);
  expect(await run(["changes", CONTEXT, ...args], io)).toBe(0);
  return count;
}

/** The real D2.js, each load and disposal counted; with `fails` it throws when it renders. */
function countedEngine({ fails = false } = {}) {
  const count = { loads: 0, disposals: 0 };
  const d2: Io["d2"] = async () => {
    count.loads += 1;
    const real = await loadD2();
    return {
      version: real.version,
      validate: (source: string) => real.validate(source),
      format: (source: string) => real.format(source),
      render: (source: string) =>
        fails ? Promise.reject(new Error("the worker died")) : real.render(source),
      graph: (source: string) => real.graph(source),
      dispose: () => {
        count.disposals += 1;
        return real.dispose();
      },
    };
  };
  return { count, io: testIo(staged.work, staged.fetcher, d2) };
}

describe("D2.js in a run", () => {
  it("is not loaded for a write that changes no diagram", async () => {
    await write();
    const { count, io } = countedEngine();

    expect(await run(["changes", "docs/markdown/12-glossary.md", "--preview"], io)).toBe(0);
    expect(count).toEqual({ loads: 0, disposals: 0 });
  });

  it("is loaded once for the diagrams of several files, and disposed", async () => {
    await changeDiagram();
    const asciidoc = "docs/asciidoc/03-context-and-scope.adoc";
    await writeFile(path.join(staged.work, asciidoc), adocBlock("rover -> lander: radio"));
    const { count, io } = countedEngine();

    expect(await run(["changes", CONTEXT, asciidoc, "--preview"], io)).toBe(0);
    expect(io.out().match(/^- Diagram /gmu)).toHaveLength(2);
    expect(count).toEqual({ loads: 1, disposals: 1 });
  });

  it("is disposed when it fails while a diagram is drawn", async () => {
    await changeDiagram();
    const { count, io } = countedEngine({ fails: true });

    await expect(run(["changes", CONTEXT, "--preview"], io)).rejects.toThrow("the worker died");
    expect(count).toEqual({ loads: 1, disposals: 1 });
  });
});

describe("--preview", () => {
  it("reads a changed diagram's sides once: the sketch draws what the counts read", async () => {
    await changeDiagram();
    const counted = await reads();

    expect(counted).toBeGreaterThan(0);
    expect(await reads("--preview")).toBe(counted);
  });

  it("prints each diagram's line followed by the details from d2 preview, and renders its before and after", async () => {
    await changeDiagram();
    const plain = await changes(CONTEXT);
    const diagramLine = `- Diagram 03-context-and-scope-1: 1 edge added, 1 removed · ${CONTEXT}:6\n`;
    const details = [
      ".arc42/sketch/docs/markdown/03-context-and-scope.md/03-context-and-scope-1.after.png",
      ...LINES,
    ]
      .map((detail) => `  ${detail}\n`)
      .join("");

    expect(plain.out).toContain(diagramLine);
    expect(await changes(CONTEXT, "--preview")).toMatchObject({
      code: 0,
      out: plain.out.replace(diagramLine, `${diagramLine}${details}`),
    });
    expect(
      await readFile(
        sketch("docs/markdown/03-context-and-scope.md/03-context-and-scope-1.before.svg"),
        "utf8",
      ),
    ).toContain("power");
    expect(
      await readFile(
        sketch("docs/markdown/03-context-and-scope.md/03-context-and-scope-1.after.svg"),
        "utf8",
      ),
    ).toContain("status");
    expect(
      existsSync(sketch("docs/markdown/03-context-and-scope.md/03-context-and-scope-1.after.png")),
    ).toBe(true);
  });

  it("with --json writes each diagram's preview in its item as d2 preview names it, and the summary", async () => {
    await changeDiagram();
    await write();
    const glossary = "docs/markdown/12-glossary.md";
    const text = (await changes(CONTEXT, glossary, "--preview")).out;
    const { code, out } = await changes(CONTEXT, glossary, "--json", "--preview");

    expect(code).toBe(0);
    expect(JSON.parse(out)).toMatchObject({
      files: [
        {
          file: CONTEXT,
          items: [
            {
              kind: "diagram",
              preview: {
                png: ".arc42/sketch/docs/markdown/03-context-and-scope.md/03-context-and-scope-1.after.png",
                svg_before:
                  ".arc42/sketch/docs/markdown/03-context-and-scope.md/03-context-and-scope-1.before.svg",
                svg_after:
                  ".arc42/sketch/docs/markdown/03-context-and-scope.md/03-context-and-scope-1.after.svg",
                changes: LINES,
                rendered: true,
              },
            },
          ],
        },
        { file: glossary },
      ],
      summary: text,
      exit_code: 0,
    });
  });

  it("renders two units' diagrams of one name into each page's own sketch folder, so neither overwrites the other", async () => {
    await changeDiagram();
    const asciidoc = "docs/asciidoc/03-context-and-scope.adoc";
    await writeFile(path.join(staged.work, asciidoc), adocBlock("lander -> rover: wire"));
    execFileSync("git", ["add", asciidoc], { cwd: staged.work, stdio: "pipe" });
    await writeFile(path.join(staged.work, asciidoc), adocBlock("rover -> lander: radio"));

    const { code, out } = await changes(CONTEXT, asciidoc, "--json", "--preview");

    expect(code).toBe(0);
    const name = "03-context-and-scope-1.after.png";
    expect(JSON.parse(out)).toMatchObject({
      files: [
        {
          items: [
            {
              key: "03-context-and-scope-1",
              preview: { png: `.arc42/sketch/docs/markdown/03-context-and-scope.md/${name}` },
            },
          ],
        },
        {
          items: [
            {
              key: "03-context-and-scope-1",
              preview: { png: `.arc42/sketch/docs/asciidoc/03-context-and-scope.adoc/${name}` },
            },
          ],
        },
      ],
    });
    const markdownAfter = sketch(
      "docs/markdown/03-context-and-scope.md/03-context-and-scope-1.after.svg",
    );
    expect(await readFile(markdownAfter, "utf8")).toContain("status");
    const asciidocAfter = sketch(
      "docs/asciidoc/03-context-and-scope.adoc/03-context-and-scope-1.after.svg",
    );
    expect(await readFile(asciidocAfter, "utf8")).toContain("radio");
  });

  it("draws the before in the style it had, when the write changes the style with the diagram", async () => {
    const page = "docs/asciidoc/03-context-and-scope.adoc";
    const style = "docs/asciidoc/diagram-style.d2";
    const drawIn = async (colour: string, edge: string): Promise<void> => {
      const fill = `classes.block.style.fill: "${colour}"\n`;
      await writeFile(path.join(staged.work, style), fill);
      const lines = ["include::diagram-style.d2[]", "rover.class: block", edge];
      const text = adocBlock(lines.join("\n"));
      await writeFile(path.join(staged.work, page), text);
    };
    await drawIn("#aa0000", "rover -> lander: wire");
    execFileSync("git", ["add", page, style], { cwd: staged.work, stdio: "pipe" });
    await drawIn("#0000aa", "rover -> lander: radio");

    expect((await changes(page, style, "--preview")).code).toBe(0);
    const drawn = (side: string): Promise<string> =>
      readFile(sketch(`${page}/03-context-and-scope-1.${side}.svg`), "utf8");
    expect((await drawn("before")).toLowerCase()).toContain("#aa0000");
    expect((await drawn("before")).toLowerCase()).not.toContain("#0000aa");
    expect((await drawn("after")).toLowerCase()).toContain("#0000aa");
  });

  it("renders a diagram whose id is another page's generated key into its own page's sketch folder", async () => {
    const context = "docs/asciidoc/03-context-and-scope.adoc";
    const blocks = "docs/asciidoc/05-building-block-view.adoc";
    const named = (last: string): string =>
      adocBlock(last)
        .replace("section-context-and-scope", "section-building-block-view")
        .replace("Context and Scope", "Building Block View")
        .replace("[d2]", "[d2,03-context-and-scope-1]");
    await writeFile(path.join(staged.work, context), adocBlock("lander -> rover: wire"));
    await writeFile(path.join(staged.work, blocks), named("lander -> rover: wire"));
    execFileSync("git", ["add", "."], { cwd: staged.work, stdio: "pipe" });
    await writeFile(path.join(staged.work, context), adocBlock("rover -> lander: radio"));
    await writeFile(path.join(staged.work, blocks), named("rover -> lander: bus"));

    expect((await changes(context, blocks, "--preview")).code).toBe(0);

    const name = "03-context-and-scope-1.after.svg";
    expect(await readFile(sketch(`${context}/${name}`), "utf8")).toContain("radio");
    expect(await readFile(sketch(`${blocks}/${name}`), "utf8")).toContain("bus");
  });

  it("reports a diagram it cannot rasterise as not rendered, with its change lines, and exits 0", async () => {
    await changeDiagram();
    const io = { ...testIo(staged.work), raster: () => Promise.reject(new Error("no font")) };

    expect(await run(["changes", CONTEXT, "--json", "--preview"], io)).toBe(0);
    expect(JSON.parse(io.out())).toMatchObject({
      files: [
        {
          items: [
            {
              key: "03-context-and-scope-1",
              preview: { png: null, changes: LINES, rendered: false },
            },
          ],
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
          items: [
            {
              key: "03-context-and-scope-1",
              preview: { png: null, rendered: false, reason: "D2.js could not load" },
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
      files: [
        { items: [{ key: "03-context-and-scope-1", preview: { png: null, rendered: false } }] },
      ],
    });
  });
});

/** The Review pages written into the staged case's workspace folder. */
async function reviewPages(): Promise<string[]> {
  const folder = path.join(staged.work, ".arc42", "review");
  if (!existsSync(folder)) return [];
  return (await readdir(folder)).filter((name) => name.endsWith(".html"));
}

/** A browser that records the files it is asked to open. */
function browserRecorder(): { open(file: string): Promise<void>; calls: string[] } {
  const calls: string[] = [];
  return {
    calls,
    open: (file) => {
      calls.push(file);
      return Promise.resolve();
    },
  };
}

const PAGE_LINE = /\nReview page: (?<page>\.arc42\/review\/[0-9a-f]{12}\.html)\n$/u;

describe("--open for a large write", () => {
  it("inside VS Code opens the diff views and writes no Review page", async () => {
    await changeDiagram();
    const editor = recorder();
    const browser = browserRecorder();
    const io = { ...testIo(staged.work), editor, browser };

    expect(await run(["changes", CONTEXT, "--open"], io)).toBe(0);
    // It renders the diagrams, so their details follow their lines, as with --preview.
    expect(io.out()).toBe((await changes(CONTEXT, "--preview")).out);
    expect(editor.calls[0]?.[0]).toBe("--diff");
    expect(browser.calls).toEqual([]);
    expect(await reviewPages()).toEqual([]);
  });

  it("without a browser still writes the page and prints its path, and exits 0", async () => {
    await changeDiagram();
    const io = testIo(staged.work);

    expect(await run(["changes", CONTEXT, "--open"], io)).toBe(0);
    const shown = PAGE_LINE.exec(io.out())?.groups?.["page"];
    expect(shown).toBeDefined();
    expect(existsSync(path.join(staged.work, shown ?? ""))).toBe(true);
  });

  it("with --proposed builds the page from the copy: the same write gives the same page", async () => {
    await changeDiagram();
    const fromIndex = testIo(staged.work);
    await run(["changes", CONTEXT, "--open"], fromIndex);
    const shown = PAGE_LINE.exec(fromIndex.out())?.groups?.["page"] ?? "";
    const page = await readFile(path.join(staged.work, shown), "utf8");
    await rm(path.join(staged.work, ".arc42"), { recursive: true });
    // The working tree holds the copy; the file goes back to the version the index holds.
    const copy = path.join(".arc42", "proposed", "03-context-and-scope.md");
    await mkdir(path.join(staged.work, ".arc42", "proposed"), { recursive: true });
    await cp(path.join(staged.work, CONTEXT), path.join(staged.work, copy));
    execFileSync("git", ["checkout", "--", CONTEXT], { cwd: staged.work, stdio: "pipe" });
    const browser = browserRecorder();
    const io = { ...testIo(staged.work), browser };

    expect(await run(["changes", CONTEXT, "--proposed", copy, "--open"], io)).toBe(0);
    expect(io.out()).toBe(fromIndex.out());
    expect(browser.calls).toEqual([path.join(staged.work, shown)]);
    expect(await readFile(path.join(staged.work, shown), "utf8")).toBe(page);
  });

  it("with --proposed from a folder below the repository root writes the page at the root", async () => {
    await changeDiagram();
    const cwd = path.join(staged.work, "docs");
    await cp(path.join(staged.work, CONTEXT), path.join(cwd, "copy.md"));
    execFileSync("git", ["checkout", "--", CONTEXT], { cwd: staged.work, stdio: "pipe" });
    const io = testIo(cwd);
    const file = path.relative("docs", CONTEXT);

    expect(await run(["changes", file, "--proposed", "copy.md", "--open"], io)).toBe(0);
    const [page] = await reviewPages();
    expect(io.out()).toContain(`Review page: ../.arc42/review/${page}\n`);
    expect(existsSync(path.join(cwd, ".arc42"))).toBe(false);
  });

  it("with --json names the page and carries each rendered diagram's preview", async () => {
    await changeDiagram();
    const io = { ...testIo(staged.work), browser: browserRecorder() };

    const text = testIo(staged.work);
    await run(["changes", CONTEXT, "--open"], text);
    const shown = PAGE_LINE.exec(text.out())?.groups?.["page"];

    expect(await run(["changes", CONTEXT, "--open", "--json"], io)).toBe(0);
    expect(JSON.parse(io.out())).toMatchObject({
      files: [{ file: CONTEXT, items: [{ kind: "diagram", preview: { changes: LINES } }] }],
      summary: text.out(),
      review_page: shown,
      exit_code: 0,
    });
  });

  it("for a small write writes nothing, opens nothing and adds no line, also with --json", async () => {
    await write();
    const browser = browserRecorder();
    const io = { ...testIo(staged.work), browser };

    expect(await run(["changes", "docs/markdown/12-glossary.md", "--open", "--json"], io)).toBe(0);
    const written: unknown = JSON.parse(io.out());
    expect(written).not.toHaveProperty("review_page");
    expect(written).not.toHaveProperty("files.0.diagrams");
    expect(written).not.toHaveProperty("files.0.items.0.preview");
    expect(browser.calls).toEqual([]);
    expect(await reviewPages()).toEqual([]);
  });
});
