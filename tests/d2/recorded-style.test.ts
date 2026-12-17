/**
 * The unit's style, not decided (tool-package.md; ADR 0029): `d2`, `d2 read-back`,
 * `d2 preview` and the previews of `changes` while an AsciiDoc unit has no style file, an
 * Antora unit records no `diagram_style`, or an Antora candidate has no record; and the
 * style include `d2` writes into a block written before the unit had a style file. Through
 * `run`; the working directory holds the unit at `docs/system`.
 */
import { existsSync } from "node:fs";
import { mkdir, readFile, writeFile } from "node:fs/promises";
import path from "node:path";

import { describe, expect, it } from "vitest";

import { cli, plainRecord, tempRoots } from "./unit.js";

const newRoot = tempRoots("arc42-recorded-style-");

const STYLE = `classes: {
  subject: { shape: rectangle; style: { stroke-width: 3 } }
  external: { shape: rectangle; style: { stroke-dash: 4 } }
}
`;
const INTRO = "[[section-introduction-and-goals]]\n== Introduction and Goals\n\nThe Shop.\n";
const HEAD = "[[section-context-and-scope]]\n== Context and Scope\n\n";
const BODY =
  'shop: "Shop" {class: subject}\nbank: "Bank" {class: external}\nshop -> bank: "pays"\n';

/** An AsciiDoc D2 block whose content is `lines`. */
const block = (id: string, lines: string): string => `[d2,${id}]\n----\n${lines}----\n`;

/** Write each file (relative to `root`) with its text. */
async function write(root: string, files: Record<string, string>): Promise<void> {
  for (const [file, text] of Object.entries(files)) {
    await mkdir(path.dirname(path.join(root, file)), { recursive: true });
    await writeFile(path.join(root, file), text);
  }
}

const PLAIN_PAGE = "docs/system/03-context-and-scope.adoc";
const NO_FILE =
  "the diagram style is not decided: this unit has no style file docs/system/diagram-style.d2; run arc42-setup to write it (CR-STY-33)";

/** A plain AsciiDoc unit whose context page holds `context`, with or without its style file. */
async function plainUnit(context: string, styled: boolean): Promise<string> {
  const root = await newRoot();
  await write(root, {
    "docs/system/arc42.yml": plainRecord("asciidoc", false),
    "docs/system/01-introduction-and-goals.adoc": INTRO,
    [PLAIN_PAGE]: `${HEAD}${context}`,
    ...(styled ? { "docs/system/diagram-style.d2": STYLE } : {}),
  });
  return root;
}

const ANTORA_PAGE = "docs/system/modules/ROOT/pages/context-and-scope.adoc";
const UNRECORDED =
  "the diagram style is not decided: this unit records no diagram style; run arc42-setup to record diagram_style in arc42.yml (CR-STY-16)";

/** An Antora component with no `arc42.yml`: an Antora candidate. */
async function antoraCandidate(context: string): Promise<string> {
  const root = await newRoot();
  await write(root, {
    "antora-playbook.yml":
      "site:\n  title: Shop\ncontent:\n  sources:\n    - url: '.'\n      start_paths:\n        - docs/system\n",
    "docs/system/antora.yml": "name: system\nversion: ~\n",
    "docs/system/modules/ROOT/pages/index.adoc": INTRO,
    [ANTORA_PAGE]: `${HEAD}${context}`,
    "docs/system/modules/ROOT/partials/diagram-style.d2": STYLE,
  });
  return root;
}

/** The Setup record of the Antora unit, `diagram-style.d2` recorded, chapter 3 on `context`. */
function antoraRecord(context: string): string {
  const keys = ["1.1", "1.2", "1.3", "1.4", "2", "4", "5", "6", "7", "8", "9", "10", "10.1"]
    .concat(["10.2", "11", "12"])
    .map((key) => `  "${key}": absent\n`)
    .join("");
  return `version: 1
mode: system
format: asciidoc
site:
  kind: antora
  playbook: ../../antora-playbook.yml
language: en
chapters:
  "1": { page: index.adoc, anchor: section-introduction-and-goals }
  "3": { page: ${context}, anchor: section-context-and-scope }
${keys}labels: {}
diagram_bridge: false
diagram_style: diagram-style.d2
`;
}

const read = (root: string, file: string): Promise<string> =>
  readFile(path.join(root, file), "utf8");

describe("d2", () => {
  it("stops in an AsciiDoc unit with no style file, and writes nothing", async () => {
    const context = block("context", `include::diagram-style.d2[]\n${BODY}`);
    const root = await plainUnit(context, false);

    expect(await cli(root, "d2", PLAIN_PAGE)).toEqual({ code: 2, out: "", err: `${NO_FILE}\n` });
    expect(await read(root, PLAIN_PAGE)).toBe(`${HEAD}${context}`);
  });

  it("stops on an Antora candidate", async () => {
    const context = block("context", `include::partial$diagram-style.d2[]\n${BODY}`);
    const root = await antoraCandidate(context);

    expect(await cli(root, "d2", ANTORA_PAGE)).toEqual({
      code: 2,
      out: "",
      err: `${UNRECORDED}\n`,
    });
  });

  it("writes the style include into an inline AsciiDoc block that uses a class of the style file it does not define and includes no `.d2` partial", async () => {
    const root = await plainUnit(block("context", BODY), true);

    const result = await cli(root, "d2", PLAIN_PAGE);

    expect(result.code).toBe(0);
    expect(await read(root, PLAIN_PAGE)).toBe(
      `${HEAD}${block("context", `include::diagram-style.d2[]\n${BODY}`)}`,
    );
    // Once written, the include stays as it is.
    expect((await cli(root, "d2", PLAIN_PAGE)).out).toContain("context  unchanged");
  });

  it("writes the include of the ROOT style partial on a page of another module", async () => {
    const root = await antoraCandidate("No diagram yet.\n");
    const page = "docs/system/modules/ops/pages/context-and-scope.adoc";
    await write(root, {
      "docs/system/arc42.yml": antoraRecord("ops:context-and-scope.adoc"),
      [page]: `${HEAD}${block("context", BODY)}`,
    });

    expect((await cli(root, "d2", page)).code).toBe(0);

    expect(await read(root, page)).toBe(
      `${HEAD}${block("context", `include::ROOT:partial$diagram-style.d2[]\n${BODY}`)}`,
    );
  });

  it("leaves a block that defines every style class it uses", async () => {
    const own = `classes: {\n  subject: {shape: oval}\n}\nshop: "Shop" {class: subject}\n`;
    const root = await plainUnit(block("context", own), true);

    expect((await cli(root, "d2", PLAIN_PAGE)).code).toBe(0);

    expect(await read(root, PLAIN_PAGE)).toBe(`${HEAD}${block("context", own)}`);
  });
});

/** The `--json` report of `d2 read-back`, as far as these tests read it. */
interface ReadBack {
  style: { reason: string } | null;
  diagrams: { kind: string; reason?: string }[];
  exit_code: number;
}

const readBack = (out: string): ReadBack =>
  // oxlint-disable-next-line typescript/no-unsafe-type-assertion -- the shape of the --json report
  JSON.parse(out) as ReadBack;

describe("d2 read-back", () => {
  it("prints the style line and reports each diagram not read while the style is not decided", async () => {
    const context = `${block("context", `include::diagram-style.d2[]\n${BODY}`)}\n${block("bank", 'bank: "Bank"\n')}`;
    const root = await plainUnit(context, false);

    const text = await cli(root, "d2", "read-back", PLAIN_PAGE);
    const json = await cli(root, "d2", "read-back", PLAIN_PAGE, "--json");

    expect(text.code).toBe(0);
    expect(text.out).toMatch(
      new RegExp(
        `^style: ${NO_FILE.replaceAll(/[.()]/gu, "\\$&")}\n03-context-and-scope\\.adoc:4 {2}context\n {2}not read, `,
        "u",
      ),
    );
    expect(readBack(json.out)).toMatchObject({
      style: { reason: NO_FILE },
      diagrams: [
        { kind: "skipped", reason: NO_FILE },
        { kind: "skipped", reason: NO_FILE },
      ],
      exit_code: 0,
    });
  });

  it("prints the style line on a page with no diagram", async () => {
    const root = await antoraCandidate("No diagram yet.\n");

    const text = await cli(root, "d2", "read-back", "docs/system/modules/ROOT/pages/index.adoc");

    expect(text.code).toBe(0);
    expect(text.out.split("\n")[0]).toBe(`style: ${UNRECORDED}`);
  });

  it("carries `style: null` for a unit whose style is decided and readable, and prints no style line", async () => {
    const context = block("context", `include::diagram-style.d2[]\n${BODY}`);
    const root = await plainUnit(context, true);

    const text = await cli(root, "d2", "read-back", PLAIN_PAGE);
    const json = await cli(root, "d2", "read-back", PLAIN_PAGE, "--json");

    expect(text.out).not.toContain("style:");
    expect(readBack(json.out)).toMatchObject({ style: null, diagrams: [{ kind: "read" }] });
  });
});

describe("d2 preview and changes", () => {
  it("d2 preview stops while the style is not decided, and writes nothing", async () => {
    const root = await plainUnit(block("context", `include::diagram-style.d2[]\n${BODY}`), false);

    expect(await cli(root, "d2", "preview", PLAIN_PAGE)).toEqual({
      code: 2,
      out: "",
      err: `${NO_FILE}\n`,
    });
    expect(existsSync(path.join(root, ".arc42"))).toBe(false);
  });

  it("changes --preview: a diagram of an undecided unit is not rendered, with the style reason", async () => {
    const context = block("context", `include::diagram-style.d2[]\n${BODY}`);
    const root = await plainUnit(context, false);
    const copy = "proposed/03-context-and-scope.adoc";
    await write(root, { [copy]: `${HEAD}${context.replace('"pays"', '"charges"')}` });

    const result = await cli(
      root,
      "changes",
      PLAIN_PAGE,
      "--proposed",
      copy,
      "--json",
      "--preview",
    );

    expect(result.code).toBe(0);
    expect(JSON.parse(result.out)).toMatchObject({
      files: [{ items: [{ kind: "diagram", preview: { rendered: false, reason: NO_FILE } }] }],
    });
  });
});
