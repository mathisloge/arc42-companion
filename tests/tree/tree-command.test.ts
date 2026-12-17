/**
 * `arc42-companion tree <unit-folder> [--write]`: print the quality tree of chapter 10 as D2,
 * or write it into 10.1, through `run`. D2.js is embedded, so the written trees are also run
 * through `d2` and `check`. The units are case folders of the quality-scenario rules: the
 * `good*` cases hold a tree written out by hand from the spec, so a `bad*` case that lacks
 * its tree must come out as its `good*` sibling.
 */
import { mkdir, mkdtemp, readFile, rename, rm, writeFile } from "node:fs/promises";
import os from "node:os";
import path from "node:path";

import { afterEach, expect, it } from "vitest";

import { run } from "../../ts/cli/index.js";
import { testIo } from "../cli/io.js";
import { stage } from "../rule-cases/cases.js";

const RULES = path.resolve(import.meta.dirname, "..", "rules");
const UNIT = "docs/system";

/** The tree of `tests/rules/CR-QS-06/good`: four goals, the last a further goal. */
const GOOD_TREE = `tree: "Quality Goals" {
  class: boundary
  grid-columns: 3
  qg-01: "QG-01 Human safety" {
    class: block
    grid-columns: 1
    tag-safe: "#safe" {
      class: boundary
      grid-columns: 1
      qs-01: "QS-01 Every Pod acknowledges an\\nEmergencyStop within 100 ms" {
        class: block
      }
      qs-02: "QS-02 Every pump is at rest\\nwithin 200 ms" {
        class: block
      }
      qs-03: "QS-03 A Pod ends its pour within\\n1 s after its link breaks\\nalso #reliable" {
        class: block
      }
    }
  }
  qg-02: "QG-02 Reliability" {
    class: block
    grid-columns: 1
    tag-reliable: "#reliable" {
      class: boundary
      grid-columns: 1
      qs-05: "QS-05 A 5 h event runs without a\\nrestart" {
        class: block
      }
    }
  }
  qg-03: "QG-03 Serviceability" {
    class: block
    grid-columns: 1
    no-scenario: "no scenario" {
      class: block
    }
  }
  qg-06: "QG-06 Maintainability (further goal)" {
    class: block
    grid-columns: 1
    tag-maintainable: "#maintainable" {
      class: boundary
      grid-columns: 1
      qs-32: "QS-32 A Station change is\\nverified in 15 minutes" {
        class: block
      }
    }
  }
}
`;

/** Scenarios without a Q42 field sit directly under their goal; the unit has no style file. */
const UNTAGGED_TREE = `tree: "Quality Goals" {
  class: boundary
  grid-columns: 2
  qg-01: "QG-01 Human safety" {
    class: block
    grid-columns: 1
    qs-03: "QS-03 Every Pod acknowledges an\\nEmergencyStop within 100 ms" {
      class: block
    }
    qs-04: "QS-04 Every pump is at rest\\nwithin 500 ms of a fault" {
      class: block
    }
  }
  qg-02: "QG-02 Reliability" {
    class: block
    grid-columns: 1
    qs-05: "QS-05 The machine serves a 5 h\\nevent without an Operator\\nrestart" {
      class: block
    }
  }
}
`;

/** The rules a written tree must pass: it is the tree, and a valid diagram of the unit's style. */
const TREE_RULES = new Set(["CR-QS-06", "CR-STY-01", "CR-STY-08", "CR-STY-09"]);

const removers: (() => Promise<void>)[] = [];

afterEach(async () => {
  await Promise.all(removers.splice(0).map((remove) => remove()));
});

/** A case folder of a rule, staged as a working directory. */
async function work(rule: string, name: string): Promise<string> {
  const staged = await stage(path.join(RULES, rule, name));
  removers.push(() => staged.remove());
  return staged.work;
}

/** Run a subcommand in a working directory. */
async function cli(
  cwd: string,
  ...argv: string[]
): Promise<{ code: number; out: string; err: string }> {
  const io = testIo(cwd);
  const code = await run(argv, io);
  return { code, out: io.out(), err: io.err() };
}

const read = (cwd: string, file: string): Promise<string> => readFile(path.join(cwd, file), "utf8");

/** The page of a rule case, as the case holds it. */
const caseFile = (rule: string, name: string, file: string): Promise<string> =>
  readFile(path.join(RULES, rule, name, file), "utf8");

const MD_PAGE = `${UNIT}/10-quality-requirements.md`;
const ADOC_PAGE = `${UNIT}/10-quality-requirements.adoc`;

it("prints the quality tree of a unit as D2", async () => {
  const cwd = await work("CR-QS-06", "good");
  const before = await read(cwd, MD_PAGE);
  const result = await cli(cwd, "tree", UNIT);
  expect(result).toEqual({ code: 0, out: GOOD_TREE, err: "" });
  expect(await read(cwd, MD_PAGE)).toBe(before);
});

it("puts a scenario without a Q42 tag under its goal and uses the default style's classes", async () => {
  const cwd = await work("CR-QS-03", "good");
  expect(await cli(cwd, "tree", UNIT)).toEqual({ code: 0, out: UNTAGGED_TREE, err: "" });
});

it("writes the tree into 10.1 of a Markdown page, in place of the old one", async () => {
  const cwd = await work("CR-QS-06", "bad");
  const result = await cli(cwd, "tree", UNIT, "--write");
  expect(result).toEqual({
    code: 0,
    out: "10-quality-requirements.md:9  quality tree  updated\n",
    err: "",
  });
  expect(await read(cwd, MD_PAGE)).toBe(
    await caseFile("CR-QS-06", "good", "docs/system/10-quality-requirements.md"),
  );
});

it("writes the tree again without a change, and the written page is what `d2` and `check` accept", async () => {
  const cwd = await work("CR-QS-06", "bad");
  await cli(cwd, "tree", UNIT, "--write");
  const written = await read(cwd, MD_PAGE);

  const again = await cli(cwd, "tree", UNIT, "--write");
  expect(again.out).toBe("10-quality-requirements.md:9  quality tree  unchanged\n");
  const formatted = await cli(cwd, "d2", MD_PAGE);
  expect(formatted.code).toBe(0);
  expect(formatted.out).toContain("unchanged");
  expect(await read(cwd, MD_PAGE)).toBe(written);

  const check = await cli(cwd, "check", "--offline", "--json");
  // oxlint-disable-next-line typescript/no-unsafe-type-assertion -- the shape of the --json report
  const { findings } = JSON.parse(check.out) as { findings: { rule: string }[] };
  const ours = findings.map(({ rule }) => rule).filter((rule) => TREE_RULES.has(rule));
  expect(ours).toEqual([]);
});

it("writes the tree into 10.1 of an AsciiDoc page and keeps the style include", async () => {
  const cwd = await work("CR-QS-06", "bad-asciidoc");
  const result = await cli(cwd, "tree", UNIT, "--write");
  expect(result.out).toBe("10-quality-requirements.adoc:9  quality tree  updated\n");
  expect(await read(cwd, ADOC_PAGE)).toBe(
    await caseFile("CR-QS-06", "good-asciidoc", "docs/system/10-quality-requirements.adoc"),
  );
});

it("writes the tree in place into the D2 file a `d2::` macro in 10.1 names, with the unit's style block, and leaves the page", async () => {
  const cwd = await work("CR-QS-06", "bad-asciidoc-adopted-file");
  const page = await read(cwd, ADOC_PAGE);
  const style = await read(cwd, `${UNIT}/diagram-style.d2`);
  const result = await cli(cwd, "tree", UNIT, "--write");
  expect(result).toEqual({ code: 0, out: "quality-tree.d2:1  quality tree  updated\n", err: "" });
  expect(await read(cwd, ADOC_PAGE)).toBe(page);
  const good = await caseFile(
    "CR-QS-06",
    "good-asciidoc",
    "docs/system/10-quality-requirements.adoc",
  );
  const tree = good.split("include::diagram-style.d2[]\n")[1]?.split("----\n")[0];
  const written = await read(cwd, `${UNIT}/quality-tree.d2`);
  // Kroki receives the file as it is: it carries the style itself.
  expect(written).toBe(`# arc42:style begin\n${style}# arc42:style end\n${tree}`);

  const again = await cli(cwd, "tree", UNIT, "--write");
  expect(again.out).toBe("quality-tree.d2:1  quality tree  unchanged\n");
  expect(await read(cwd, `${UNIT}/quality-tree.d2`)).toBe(written);
  const check = await cli(cwd, "check", "--offline", "--json");
  // oxlint-disable-next-line typescript/no-unsafe-type-assertion -- the shape of the --json report
  const { findings } = JSON.parse(check.out) as { findings: { rule: string }[] };
  expect(findings.map(({ rule }) => rule).filter((rule) => TREE_RULES.has(rule))).toEqual([]);
});

it("keeps the comment lines that open an adopted tree file, and replaces the rest", async () => {
  const cwd = await work("CR-QS-06", "bad-asciidoc-adopted-file");
  const file = `${UNIT}/quality-tree.d2`;
  const old = await read(cwd, file);
  const opening = "# arc42:ignore CR-STY-13 the goals link nowhere yet\n# The quality tree.\n";
  await writeFile(
    path.join(cwd, file),
    `${opening}classes: {\n  highlight: {style.bold: true}\n}\n${old}`,
  );

  await cli(cwd, "tree", UNIT, "--write");

  const written = await read(cwd, file);
  expect(written.startsWith(`${opening}# arc42:style begin\n`)).toBe(true);
  expect(written).not.toContain("highlight");
  // The tree is still the one `tree` prints: the opening comments are no part of it.
  const check = await cli(cwd, "check", "--offline", "--json");
  // oxlint-disable-next-line typescript/no-unsafe-type-assertion -- the shape of the --json report
  const { findings } = JSON.parse(check.out) as { findings: { rule: string }[] };
  expect(findings.map(({ rule }) => rule).filter((rule) => TREE_RULES.has(rule))).toEqual([]);
});

it("adds the comment and the block to a Markdown 10.1 that holds none", async () => {
  const cwd = await work("CR-QS-06", "bad-no-tree");
  const result = await cli(cwd, "tree", UNIT, "--write");
  expect(result.out).toBe("10-quality-requirements.md:9  quality tree  updated\n");
  expect(await read(cwd, MD_PAGE)).toBe(
    await caseFile("CR-QS-06", "good", "docs/system/10-quality-requirements.md"),
  );
});

it("adds the comment, an AsciiDoc block with its id and the style include to an AsciiDoc 10.1", async () => {
  const cwd = await work("CR-QS-06", "bad-no-tree-asciidoc");
  const result = await cli(cwd, "tree", UNIT, "--write");
  expect(result.code).toBe(0);
  expect(await read(cwd, ADOC_PAGE)).toBe(
    await caseFile("CR-QS-06", "good-asciidoc", "docs/system/10-quality-requirements.adoc"),
  );
});

/**
 * Move the plain AsciiDoc unit of `cwd` under Antora: its pages into `modules/ROOT/pages/`,
 * its style file to the partial `partial` (null: deleted), `recorded` as its `diagram_style`
 * (null: no field), and chapter 1 given a diagram that includes `included`. Returns the
 * page of 10.1.
 */
async function toAntora(
  cwd: string,
  {
    partial,
    recorded,
    included = null,
  }: { partial: string | null; recorded: string | null; included?: string | null },
): Promise<string> {
  const unit = path.join(cwd, UNIT);
  const pages = path.join(unit, "modules", "ROOT", "pages");
  const partials = path.join(unit, "modules", "ROOT", "partials");
  await mkdir(pages, { recursive: true });
  await mkdir(partials, { recursive: true });
  const style = path.join(unit, "diagram-style.d2");
  if (partial === null) await rm(style);
  else await rename(style, path.join(partials, partial));
  await rename(
    path.join(unit, "10-quality-requirements.adoc"),
    path.join(pages, "10-quality-requirements.adoc"),
  );
  const intro = await read(unit, "01-introduction-and-goals.adoc");
  await rm(path.join(unit, "01-introduction-and-goals.adoc"));
  const diagram =
    included === null
      ? ""
      : `\n[d2,station]\n----\ninclude::partial$${included}[]\nstation: Station {class: block}\n----\n`;
  await writeFile(
    path.join(pages, "01-introduction-and-goals.adoc"),
    intro.replace(
      "The Station mixes cocktails from up to four Pods.\n",
      `The Station mixes cocktails from up to four Pods.\n${diagram}`,
    ),
  );
  await writeFile(path.join(unit, "antora.yml"), "name: system\nversion: ~\n");
  await writeFile(
    path.join(cwd, "antora-playbook.yml"),
    "site:\n  title: Station\ncontent:\n  sources:\n    - url: '.'\n      start_paths:\n        - docs/system\n",
  );
  const record = (await read(unit, "arc42.yml")).replace(
    "  kind: plain\n  playbook: null",
    "  kind: antora\n  playbook: ../../antora-playbook.yml",
  );
  await writeFile(
    path.join(unit, "arc42.yml"),
    recorded === null ? record : `${record}diagram_style: ${recorded}\n`,
  );
  return path.join(pages, "10-quality-requirements.adoc");
}

/** The rules whose findings `check` reports in `cwd`. */
async function reported(cwd: string): Promise<string[]> {
  const check = await cli(cwd, "check", "--offline", "--json");
  // oxlint-disable-next-line typescript/no-unsafe-type-assertion -- the shape of the --json report
  const { findings } = JSON.parse(check.out) as { findings: { rule: string }[] };
  return findings.map(({ rule }) => rule);
}

it("under Antora includes the style partial diagram_style records, whatever its name", async () => {
  const cwd = await work("CR-QS-06", "bad-no-tree-asciidoc");
  const page = await toAntora(cwd, {
    partial: "d2-style.d2",
    recorded: "d2-style.d2",
    included: "d2-style.d2",
  });

  const result = await cli(cwd, "tree", UNIT, "--write");

  expect(result.code).toBe(0);
  expect(await readFile(page, "utf8")).toContain("----\ninclude::partial$d2-style.d2[]\ntree:");
});

const NOT_DECIDED = "the diagram style is not decided: ";
const NO_STYLE_FILE = `${NOT_DECIDED}this unit has no style file docs/system/diagram-style.d2; run arc42-setup to write it (CR-STY-33)\n`;

it("stops while the unit records no diagram style", async () => {
  const cwd = await work("CR-QS-06", "bad-no-tree-asciidoc");
  const page = await toAntora(cwd, {
    partial: "d2-style.d2",
    recorded: null,
    included: "d2-style.d2",
  });
  const before = await readFile(page, "utf8");
  const err = `${NOT_DECIDED}this unit records no diagram style; run arc42-setup to record diagram_style in arc42.yml (CR-STY-16)\n`;

  expect(await cli(cwd, "tree", UNIT)).toEqual({ code: 2, out: "", err });
  expect(await cli(cwd, "tree", UNIT, "--write")).toEqual({ code: 2, out: "", err });
  expect(await readFile(page, "utf8")).toBe(before);
});

it("stops in an AsciiDoc unit with no style file", async () => {
  const cwd = await work("CR-QS-06", "bad-no-tree-asciidoc");
  await rm(path.join(cwd, UNIT, "diagram-style.d2"));
  const before = await read(cwd, ADOC_PAGE);

  expect(await cli(cwd, "tree", UNIT, "--write")).toEqual({ code: 2, out: "", err: NO_STYLE_FILE });
  expect(await read(cwd, ADOC_PAGE)).toBe(before);
});

it("stops on `diagram_style: none`", async () => {
  const cwd = await work("CR-QS-06", "bad-no-tree-asciidoc");
  await toAntora(cwd, { partial: null, recorded: "none" });

  expect(await cli(cwd, "tree", UNIT, "--write")).toEqual({
    code: 2,
    out: "",
    err: `${NOT_DECIDED}diagram_style: none is no longer a value; run arc42-setup Revise to record the style partial (CR-STY-33)\n`,
  });
});

it("writes the default style into a Markdown unit with no style file", async () => {
  const cwd = await work("CR-QS-06", "bad");
  await rm(path.join(cwd, UNIT, "diagram-style.d2"));

  const result = await cli(cwd, "tree", UNIT, "--write");

  expect(result.code).toBe(0);
  // The default style of conventions-and-diagrams.md section 3 opens with its layout engine.
  expect(await read(cwd, MD_PAGE)).toContain(
    "# arc42:style begin\nvars: {\n  d2-config: {\n    layout-engine: tala\n",
  );
  expect((await reported(cwd)).filter((rule) => TREE_RULES.has(rule))).toEqual([]);
});

it("`tree --write` on a recorded unit with no D2 diagram leaves CR-STY-16 and CR-STY-09 unreported", async () => {
  const cwd = await work("CR-QS-06", "bad-no-tree-asciidoc");
  const page = await toAntora(cwd, { partial: "diagram-style.d2", recorded: "diagram-style.d2" });

  expect((await cli(cwd, "tree", UNIT, "--write")).code).toBe(0);

  expect(await readFile(page, "utf8")).toContain(
    "----\ninclude::partial$diagram-style.d2[]\ntree:",
  );
  const rules = await reported(cwd);
  expect(rules.filter((rule) => ["CR-STY-16", "CR-STY-09", "CR-QS-06"].includes(rule))).toEqual([]);
  // No cycle: what the tool wrote leaves the style decided for the next run.
  expect((await cli(cwd, "tree", UNIT, "--write")).out).toContain("unchanged");
});

it("repairs an include-less 10.1 block once the style is recorded, and replaces another `.d2` include", async () => {
  const cwd = await work("CR-QS-06", "bad-no-tree-asciidoc");
  const page = await toAntora(cwd, { partial: "diagram-style.d2", recorded: "diagram-style.d2" });
  await cli(cwd, "tree", UNIT, "--write");
  const written = await readFile(page, "utf8");
  const include = "include::partial$diagram-style.d2[]\n";

  await writeFile(page, written.replace(include, ""));
  await cli(cwd, "tree", UNIT, "--write");
  expect(await readFile(page, "utf8")).toBe(written);

  await writeFile(page, written.replace(include, "include::partial$d2-style.d2[]\n"));
  await cli(cwd, "tree", UNIT, "--write");
  expect(await readFile(page, "utf8")).toBe(written);
});

it("an undecided style wins over an unterminated block", async () => {
  const cwd = await work("CR-QS-06", "bad-asciidoc-adopted-file");
  const file = `${UNIT}/quality-tree.d2`;
  await writeFile(path.join(cwd, file), `# arc42:style begin\n${await read(cwd, file)}`);
  await rm(path.join(cwd, UNIT, "diagram-style.d2"));

  expect(await cli(cwd, "tree", UNIT, "--write")).toEqual({ code: 2, out: "", err: NO_STYLE_FILE });
});

it("writes the machine form with --json", async () => {
  const cwd = await work("CR-QS-06", "bad");
  const printed = await cli(cwd, "tree", UNIT, "--json");
  expect(JSON.parse(printed.out)).toEqual({ unit: UNIT, d2: GOOD_TREE });
  const written = await cli(cwd, "tree", UNIT, "--write", "--json");
  expect(JSON.parse(written.out)).toEqual({
    unit: UNIT,
    d2: GOOD_TREE,
    file: "10-quality-requirements.md",
    line: 9,
    changed: true,
  });
});

it("is a usage error for a folder that holds no documentation unit", async () => {
  const cwd = await work("CR-QS-06", "good");
  const result = await cli(cwd, "tree", "docs/elsewhere");
  expect(result.code).toBe(2);
  expect(result.out).toBe("");
  expect(result.err).toBe(
    "no documentation unit at docs/elsewhere; the units under the working directory are docs/system\n",
  );
});

it("is a usage error for a Subsystem documentation, which has no quality tree", async () => {
  const cwd = await work("CR-QS-06", "good-subsystem");
  const result = await cli(cwd, "tree", "docs/station");
  expect(result.code).toBe(2);
  expect(result.err).toBe(
    "docs/station is a Subsystem documentation: it has no quality tree, its System documentation holds it\n",
  );
});

it("is a usage error for a unit that maps no chapter 10", async () => {
  const cwd = await work("CR-QS-04", "bad-chapter-10-absent");
  const result = await cli(cwd, "tree", UNIT);
  expect(result.code).toBe(2);
  expect(result.err).toBe("docs/system maps no chapter 10\n");
});

it("writes nothing when the unit has no 10.1 to write into", async () => {
  const cwd = await work("CR-QS-06", "bad-no-overview");
  const before = await read(cwd, MD_PAGE);
  const result = await cli(cwd, "tree", UNIT, "--write");
  expect(result.code).toBe(2);
  expect(result.err).toBe(
    "docs/system has no 10.1 Quality Requirements Overview to write the tree into\n",
  );
  expect(await read(cwd, MD_PAGE)).toBe(before);
  // Printing needs no 10.1.
  expect((await cli(cwd, "tree", UNIT)).out).toBe(GOOD_TREE);
});

it("orders the goals by rank and the further goals by id, and leaves out what is withdrawn", async () => {
  const cwd = await work("CR-QS-04", "good");
  const goals = path.join(cwd, UNIT, "01-introduction-and-goals.md");
  await writeFile(
    goals,
    (await readFile(goals, "utf8"))
      .replace("| 1 | [QG-01 Human safety]", "| 2 | [QG-01 Human safety]")
      .replace("| 2 | [QG-02 Reliability]", "| 1 | [QG-02 Reliability]"),
  );
  const chapter = path.join(cwd, MD_PAGE);
  await writeFile(
    chapter,
    `${await readFile(chapter, "utf8")}
<a id="qg-05"></a>
<a id="scenarios-qg-05"></a>
#### QG-05 Portability (further goal)

| | |
|---|---|
| Statement | The Station runs on another board. |
| Serves | [\`guest\`](#sh-guest) |
| Q42 | \`#flexible\` |

<a id="qg-08"></a>
<a id="scenarios-qg-08"></a>
#### QG-08 Playfulness (further goal)

withdrawn: the machine is not a toy.
`,
  );
  const { out } = await cli(cwd, "tree", UNIT);
  expect(out.match(/^ {2}(qg-\d+):/gmu)).toEqual(["  qg-02:", "  qg-01:", "  qg-05:", "  qg-06:"]);
  expect(out).not.toContain("qs-12");
});

it("uses only the classes of the unit's style file", async () => {
  const cwd = await work("CR-QS-06", "good-custom-style");
  const result = await cli(cwd, "tree", UNIT);
  expect(result.out).toContain("class: block");
  expect(result.out).not.toContain("boundary");
});

it("escapes titles so that D2 reads what the scenario says", async () => {
  const root = await mkdtemp(path.join(os.tmpdir(), "arc42-tree-"));
  removers.push(() => rm(root, { recursive: true, force: true }));
  const folder = path.join(root, UNIT);
  await mkdir(folder, { recursive: true });
  const record = await caseFile("CR-QS-01", "good", "docs/system/arc42.yml");
  await writeFile(path.join(folder, "arc42.yml"), record);
  await writeFile(
    path.join(folder, "10-quality-requirements.md"),
    `<a id="section-quality-scenarios"></a>
## Quality Requirements

<a id="section-quality-requirements-overview"></a>
### Quality Requirements Overview

<a id="section-quality-scenarios-by-goal"></a>
### Quality Scenarios

<a id="qg-06"></a>
<a id="scenarios-qg-06"></a>
#### QG-06 Maintainability (further goal)

| | |
|---|---|
| Statement | A developer verifies a change without the machine. |
| Serves | [\`developer\`](01-introduction-and-goals.md#sh-developer) |
| Q42 | \`#maintainable\` |

<a id="qs-01"></a>
##### QS-01 Say "hi" to \${name} on C:\\temp

| | |
|---|---|
| Goal | [QG-06](#qg-06) |
| Q42 | \`#maintainable\` |
| State | proposed |
`,
  );
  const written = await cli(root, "tree", UNIT, "--write");
  expect(written.code).toBe(0);
  const page = await read(root, MD_PAGE);
  expect(page).toContain(String.raw`qs-01: "QS-01 Say \"hi\" to \${name} on\nC:\\temp"`);
  const check = await cli(root, "check", "--offline", "--json");
  // oxlint-disable-next-line typescript/no-unsafe-type-assertion -- the shape of the --json report
  const { findings } = JSON.parse(check.out) as { findings: { rule: string }[] };
  expect(findings.filter(({ rule }) => rule === "CR-STY-08" || rule === "CR-QS-06")).toEqual([]);
});

/** The D2 a case's 10.1 holds: what follows the pasted style, up to the closing fence. */
function treeOf(page: string): string {
  const [, afterStyle = ""] = page.split("# arc42:style end\n");
  return afterStyle.split("```\n")[0] ?? "";
}

/** The findings of CR-QS-06 that `check` reports for the working directory. */
async function staleTrees(cwd: string): Promise<number> {
  const check = await cli(cwd, "check", "--offline", "--json");
  // oxlint-disable-next-line typescript/no-unsafe-type-assertion -- the shape of the --json report
  const { findings } = JSON.parse(check.out) as { findings: { rule: string }[] };
  return findings.filter(({ rule }) => rule === "CR-QS-06").length;
}

const NODES = "good-subsystem-nodes";
const FORGE = "https://github.com/example";
/** The subsystem nodes of QG-01 in `tests/rules/CR-QS-06/good-subsystem-nodes`, in name order. */
const MECHANICS = `    subsystem-mechanics: "mechanics: 2 scenarios" {
      class: external
      link: "${FORGE}/mechanics/blob/main/docs/mechanics/10-quality-requirements.md#scenarios-qg-01"
    }
`;
const STATION = `    subsystem-station: "station: 1 scenario" {
      class: external
      link: "${FORGE}/station/blob/main/docs/station/10-quality-requirements.md#scenarios-qg-01"
    }
`;

it("prints the subsystem nodes the tree of 10.1 holds, after the tag containers of their goal", async () => {
  const cwd = await work("CR-QS-06", NODES);
  const { code, out } = await cli(cwd, "tree", UNIT);
  expect(code).toBe(0);
  expect(out).toBe(treeOf(await caseFile("CR-QS-06", NODES, MD_PAGE)));
  expect(out).toContain(`      }\n    }\n${MECHANICS}${STATION}  }\n  qg-02:`);
});

it("keeps the subsystem nodes when it writes, and a tree that holds them is not stale", async () => {
  const cwd = await work("CR-QS-06", NODES);
  const before = await read(cwd, MD_PAGE);
  const result = await cli(cwd, "tree", UNIT, "--write");
  expect(result.out).toBe("10-quality-requirements.md:9  quality tree  unchanged\n");
  expect(await read(cwd, MD_PAGE)).toBe(before);
  expect(await staleTrees(cwd)).toBe(0);
});

it("regenerates the tree around the subsystem nodes: only the changed scenario's line differs", async () => {
  const cwd = await work("CR-QS-06", "bad-subsystem-nodes");
  const before = (await read(cwd, MD_PAGE)).split("\n");
  expect(await staleTrees(cwd)).toBe(1);
  const result = await cli(cwd, "tree", UNIT, "--write");
  expect(result.out).toBe("10-quality-requirements.md:9  quality tree  updated\n");
  const after = (await read(cwd, MD_PAGE)).split("\n");
  expect(after).toHaveLength(before.length);
  const changed = after.flatMap((line, index) =>
    line === before[index] ? [] : [[before[index], line]],
  );
  expect(changed).toEqual([
    [
      String.raw`      qs-02: "QS-02 Every pump is at rest\nwithin 200 ms" {`,
      String.raw`      qs-02: "QS-02 Every pump is at rest\nwithin 150 ms" {`,
    ],
  ]);
  expect(await staleTrees(cwd)).toBe(0);
});

it("puts the subsystem nodes of a goal after its tag containers, in name order", async () => {
  const cwd = await work("CR-QS-06", NODES);
  const original = await read(cwd, MD_PAGE);
  const scrambled = original
    .replace(MECHANICS + STATION, "")
    .replace('    tag-safe: "#safe" {', `${STATION}${MECHANICS}    tag-safe: "#safe" {`);
  expect(scrambled).not.toBe(original);
  await writeFile(path.join(cwd, MD_PAGE), scrambled);
  expect(await staleTrees(cwd)).toBe(1);
  expect((await cli(cwd, "tree", UNIT, "--write")).out).toBe(
    "10-quality-requirements.md:9  quality tree  updated\n",
  );
  expect(await read(cwd, MD_PAGE)).toBe(original);
});

it("drops the subsystem nodes under a goal the tree no longer draws", async () => {
  const cwd = await work("CR-QS-06", NODES);
  const original = await read(cwd, MD_PAGE);
  const gone = `  qg-08: "QG-08 Playfulness (further goal)" {
    class: block
    grid-columns: 1
    subsystem-mechanics: "mechanics: 1 scenario" {
      class: external
      link: "${FORGE}/mechanics/blob/main/docs/mechanics/10-quality-requirements.md#scenarios-qg-08"
    }
  }
`;
  const tombstone = `
<a id="qg-08"></a>
<a id="scenarios-qg-08"></a>
#### QG-08 Playfulness (further goal)

withdrawn: the machine is not a toy.
`;
  const withNode = original.replace("}\n```\n", `${gone}}\n\`\`\`\n`);
  expect(withNode).not.toBe(original);
  await writeFile(path.join(cwd, MD_PAGE), withNode + tombstone);
  expect(await staleTrees(cwd)).toBe(1);
  await cli(cwd, "tree", UNIT, "--write");
  expect(await read(cwd, MD_PAGE)).toBe(original + tombstone);
  expect(await staleTrees(cwd)).toBe(0);
});

it("stops with a usage error on a 10.1 fence whose style block has no end marker, and CR-QS-06 decides nothing for it", async () => {
  const cwd = await work("CR-QS-06", "bad");
  const stale = await read(cwd, MD_PAGE);
  const begin = stale.split("\n").indexOf("# arc42:style begin") + 1;
  const page = stale.replace("# arc42:style end\n", "");
  await writeFile(path.join(cwd, MD_PAGE), page);

  const result = await cli(cwd, "tree", UNIT, "--write");

  expect(result.code).toBe(2);
  expect(result.out).toBe("");
  expect(result.err).toContain(
    `10-quality-requirements.md:${begin}: its style block has no end marker\n`,
  );
  expect(await read(cwd, MD_PAGE)).toBe(page);
  expect(await staleTrees(cwd)).toBe(0);
});

it("stops with a usage error on an adopted tree file whose style block has no end marker", async () => {
  const cwd = await work("CR-QS-06", "bad-asciidoc-adopted-file");
  const file = `${UNIT}/quality-tree.d2`;
  const text = `# The quality tree.\n# arc42:style begin\n${await read(cwd, file)}`;
  await writeFile(path.join(cwd, file), text);

  const result = await cli(cwd, "tree", UNIT, "--write");

  expect(result.code).toBe(2);
  expect(result.err).toContain("quality-tree.d2:2: its style block has no end marker\n");
  expect(await read(cwd, file)).toBe(text);
  expect(await staleTrees(cwd)).toBe(0);
});

it("keeps blank and indented comment lines among the opening ones, up to a block comment or the style block", async () => {
  const cwd = await work("CR-QS-06", "bad-asciidoc-adopted-file");
  const file = `${UNIT}/quality-tree.d2`;
  const old = await read(cwd, file);
  const opening = "# The quality tree.\n\n  # arc42:ignore CR-STY-13 the goals link nowhere yet\n";
  const style = await read(cwd, `${UNIT}/diagram-style.d2`);
  // A block comment ends the opening lines, and a comment after the style block is not one of them.
  await writeFile(path.join(cwd, file), `${opening}"""\nnot opening\n"""\n${old}`);
  await cli(cwd, "tree", UNIT, "--write");
  const written = await read(cwd, file);
  expect(written.startsWith(`${opening}# arc42:style begin\n${style}# arc42:style end\n`)).toBe(
    true,
  );
  expect(written).not.toContain("not opening");

  const moved = written
    .replace(`${opening}# arc42:style begin\n`, `# The quality tree.\n# arc42:style begin\n`)
    .replace("# arc42:style end\n", "# arc42:style end\n# after the block\n");
  await writeFile(path.join(cwd, file), moved);
  await cli(cwd, "tree", UNIT, "--write");
  expect(await read(cwd, file)).not.toContain("# after the block");
  expect(await staleTrees(cwd)).toBe(0);
});

it("writes an adopted tree file without a final newline without one", async () => {
  const cwd = await work("CR-QS-06", "bad-asciidoc-adopted-file");
  const file = `${UNIT}/quality-tree.d2`;
  await writeFile(path.join(cwd, file), (await read(cwd, file)).trimEnd());

  await cli(cwd, "tree", UNIT, "--write");

  const written = await read(cwd, file);
  expect(written).toContain("# arc42:style end\n");
  expect(written.endsWith("\n")).toBe(false);
});
