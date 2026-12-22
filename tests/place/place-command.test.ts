/**
 * `arc42-companion place <file>:<line> [--new]`: the place line of one line of a page,
 * `Page › section — path:line`, through `run`. The `rover` case holds one unit per format
 * with the same pages; its AsciiDoc unit overrides the `new` Label.
 */
import { writeFile } from "node:fs/promises";
import path from "node:path";

import { afterAll, beforeAll, describe, expect, it } from "vitest";

import { run } from "../../ts/cli/index.js";
import { testIo } from "../cli/io.js";
import { stage } from "../rule-cases/cases.js";

let staged: Awaited<ReturnType<typeof stage>>;

beforeAll(async () => {
  staged = await stage(path.resolve(import.meta.dirname, "rover"));
});

afterAll(async () => {
  await staged.remove();
});

/** Run `arc42-companion place …args` in the staged case. */
async function place(...args: string[]): Promise<{ code: number; out: string; err: string }> {
  const io = testIo(staged.work, staged.fetcher, staged.d2);
  const code = await run(["place", ...args], io);
  return { code, out: io.out(), err: io.err() };
}

// The table's lines differ: the AsciiDoc table has its attribute and delimiter lines, and
// its Microcontroller row spans three lines.
describe.each([
  { unit: "docs/markdown", suffix: "md", added: "new", base: 8, mcu: 9, mcuEnd: 9, after: 11 },
  {
    unit: "docs/asciidoc",
    suffix: "adoc",
    added: "added",
    base: 9,
    mcu: 10,
    mcuEnd: 12,
    after: 15,
  },
])("in $unit", ({ unit, suffix, added, base, mcu, mcuEnd, after }) => {
  const blocks = `${unit}/05-building-block-view.${suffix}`;
  const deployment = `${unit}/07-deployment-view.${suffix}`;

  it.each([
    [`${blocks}:1`, `Building Block View — ${blocks}:1`],
    [`${blocks}:4`, `Building Block View — ${blocks}:4`],
    [`${blocks}:8`, `Building Block View › Level 1 core — ${blocks}:8`],
    [`${blocks}:11`, `Building Block View › Level 1 core › RoverControl — ${blocks}:11`],
    [`${blocks}:13`, `Building Block View › Level 1 core › RoverControl — ${blocks}:13`],
    [`${blocks}:18`, `Building Block View › Level 1 core › Telemetry — ${blocks}:18`],
    [`${deployment}:4`, `Deployment View — ${deployment}:4`],
    [`${deployment}:${base}`, `Deployment View › Base station — ${deployment}:${base}`],
    [`${deployment}:${mcu}`, `Deployment View › Microcontroller — ${deployment}:${mcu}`],
    [`${deployment}:${mcuEnd}`, `Deployment View › Microcontroller — ${deployment}:${mcuEnd}`],
    [`${deployment}:${after}`, `Deployment View — ${deployment}:${after}`],
  ])("places %s", async (where, expected) => {
    expect(await place(where)).toEqual({ code: 0, out: `${expected}\n`, err: "" });
  });

  it.each([
    [`${blocks}:8`, `Building Block View › Level 1 core › ${added} — ${blocks}:8`],
    [`${blocks}:13`, `Building Block View › Level 1 core › ${added} — ${blocks}:13`],
    [`${deployment}:${mcu}`, `Deployment View › ${added} — ${deployment}:${mcu}`],
  ])("marks %s as the place of a new Entry with --new", async (where, expected) => {
    expect(await place(where, "--new")).toEqual({ code: 0, out: `${expected}\n`, err: "" });
  });

  it("exits 2 for a line past the end of the file", async () => {
    const { code, out, err } = await place(`${blocks}:19`);

    expect(code).toBe(2);
    expect(out).toBe("");
    expect(err).toBe(`${blocks}:19 is past the end of the file (18 lines)\n`);
  });
});

it.each([
  [
    "docs/markdown/07-deployment-view.md",
    "docs/markdown/07-deployment-view.md is not <file>:<line>",
  ],
  [
    "docs/markdown/07-deployment-view.md:0",
    "docs/markdown/07-deployment-view.md:0 is not <file>:<line>",
  ],
  ["docs/markdown/missing.md:1", "docs/markdown/missing.md is not a page of a documentation unit"],
])("exits 2 for %s", async (where, message) => {
  expect(await place(where)).toEqual({ code: 2, out: "", err: `${message}\n` });
});

it("reads the attributes of a heading as the Change summary does", async () => {
  const page = "docs/asciidoc/06-runtime-view.adoc";
  const lines = [":rover: Rover R2", "", "[[section-runtime-view]]", "== Runtime View of {rover}"];
  await writeFile(
    path.join(staged.work, page),
    [...lines, "", "The {rover} starts.", ""].join("\n"),
  );

  expect(await place(`${page}:6`)).toEqual({
    code: 0,
    out: `Runtime View of Rover R2 — ${page}:6\n`,
    err: "",
  });
});

it("places a line of a constraint's detail block in its constraint's Entry", async () => {
  const page = "docs/markdown/02-architecture-constraints.md";
  const lines = [
    '<a id="section-architecture-constraints"></a>',
    "# Architecture Constraints",
    "",
    "## Technical",
    "",
    "| ID | Constraint | Imposed by | Shapes |",
    "|---|---|---|---|",
    "| [CON-01](#con-01) | Runs on a Raspberry Pi 4 | **fixed** · Product owner | — |",
    "",
    '<a id="con-01"></a>**CON-01 Runs on a Raspberry Pi 4**',
    "",
    "- **Background:** The chassis is built around its GPIO layout.",
    "- **Consequence:** At most 4 GB RAM.",
  ];
  await writeFile(path.join(staged.work, page), [...lines, ""].join("\n"));

  expect(await place(`${page}:13`)).toEqual({
    code: 0,
    out: `Architecture Constraints › Technical › CON-01 — ${page}:13\n`,
    err: "",
  });
});

it("names an ADR page's title once, as the page, though the title is its Entry", async () => {
  const page = "docs/markdown/adr-0001.md";
  const lines = ['<a id="adr-0001"></a>', "# ADR-0001 Log every fault", "", "Context follows."];
  await writeFile(path.join(staged.work, page), [...lines, ""].join("\n"));

  expect(await place(`${page}:4`)).toEqual({
    code: 0,
    out: `ADR-0001 Log every fault — ${page}:4\n`,
    err: "",
  });
});

describe("in an interface table", () => {
  const context = "docs/system/03-context-and-scope.md";
  let shop: Awaited<ReturnType<typeof stage>>;

  beforeAll(async () => {
    shop = await stage(path.resolve(import.meta.dirname, "../rules/CR-VIEW-14/bad"));
  });

  afterAll(async () => {
    await shop.remove();
  });

  it.each([
    ["the interface its Interface cell names", 37, "Card payment"],
    ["its partner when no interface is named", 38, "Warehouse"],
  ])("names a row by %s", async (_by, line, entry) => {
    const io = testIo(shop.work, shop.fetcher, shop.d2);

    expect(await run(["place", `${context}:${line}`], io)).toBe(0);
    expect(io.out()).toBe(`Context and Scope › ${entry} — ${context}:${line}\n`);
  });
});
