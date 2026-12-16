/**
 * `arc42-companion todos`: the Open points of every unit under the working directory,
 * through `run`. The units are the case folders of CR-BP-09, which counts the same list, so
 * each `bad*` case's count matches what `todos` lists here.
 */
import path from "node:path";

import { expect, it } from "vitest";

import { run } from "../../ts/cli/index.js";
import { testIo } from "../cli/io.js";
import { stage } from "../rule-cases/cases.js";

const CASES = path.resolve(import.meta.dirname, "..", "rules", "CR-BP-09");

/** Run `arc42-companion todos …args` in the CR-BP-09 case `name`. */
async function todos(
  name: string,
  ...args: string[]
): Promise<{ code: number; out: string; err: string }> {
  const staged = await stage(path.join(CASES, name));
  try {
    const io = testIo(staged.work, staged.fetcher, staged.d2);
    const code = await run(["todos", ...args], io);
    return { code, out: io.out(), err: io.err() };
  } finally {
    await staged.remove();
  }
}

it("lists markers and open fields in chapter-map order, one tab-separated line each", async () => {
  const { code, out, err } = await todos("bad");

  expect(err).toBe("");
  expect(code).toBe(0);
  expect(out).toBe(
    [
      "docs/system/01-introduction-and-goals.md:15\t1.2\tfield\tTime to swap a Pod bottle: open",
      "docs/system/01-introduction-and-goals.md:61\t1.2\tfield\topen",
      "docs/system/04-solution-strategy.md:6\t4\tmarker\twhether the Pods get their own watchdog is not decided.",
      "docs/system/04-solution-strategy.md:11\t4\tmarker\twhich team owns the Pod firmware is not decided.",
      "docs/system/10-quality-requirements.md:24\t10\tfield\topen: waits on IF-01-R11",
      "docs/system/10-quality-requirements.md:35\t10\tfield\topen",
      "docs/system/10-quality-requirements.md:46\t10\tfield\topen: waits on the Operator survey",
      "",
    ].join("\n"),
  );
});

it("gives an object whose open_points hold one object per Open point, files relative to the unit, in AsciiDoc too", async () => {
  const { code, out } = await todos("bad-asciidoc", "--json");

  expect(code).toBe(0);
  expect(JSON.parse(out)).toEqual({
    open_points: [
      {
        unit: "docs/system",
        file: "01-introduction-and-goals.adoc",
        line: 11,
        chapter: "1.2",
        section: "Quality Goals",
        kind: "marker",
        text: "whether the Operator survey changes the ranking is not decided.",
      },
      {
        unit: "docs/system",
        file: "01-introduction-and-goals.adoc",
        line: 43,
        chapter: "1.2",
        section: "QG-02 Reliability",
        kind: "field",
        text: "open",
      },
      {
        unit: "docs/system",
        file: "10-quality-requirements.adoc",
        line: 15,
        chapter: "10",
        section: "QS-03 A Pod ends its pour within 1 s after its link to the Station breaks",
        kind: "field",
        text: "open: Floor waits on the pour limit (IF-01-R11)",
      },
    ],
  });
});

it("reads a role-wrapped State as its plain value", async () => {
  const { code, out } = await todos("bad-styled-asciidoc");

  expect(code).toBe(0);
  expect(out).toBe(
    [
      "docs/system/01-introduction-and-goals.adoc:11\t1.2\tmarker\twhether the Operator survey changes the ranking is not decided.",
      "docs/system/01-introduction-and-goals.adoc:43\t1.2\tfield\topen",
      "docs/system/10-quality-requirements.adoc:15\t10\tfield\topen: Floor waits on the pour limit (IF-01-R11)",
      "",
    ].join("\n"),
  );
});

it("lists an Open point in a table cell with the text of its cell", async () => {
  expect((await todos("bad-cell")).out).toBe(
    "docs/system/01-introduction-and-goals.md:11\t1.3\tmarker\twhat the dev team looks up is not decided.\n",
  );
  expect((await todos("bad-cell-asciidoc")).out).toBe(
    "docs/system/12-glossary.adoc:7\t12\tmarker\twhether an Order is paid at once is not decided.\n",
  );
});

it("lists an Open point on a field line with the text after its lead", async () => {
  const text = "which contract with the hosting partner fixes the region is not known.";
  expect((await todos("bad-field")).out).toBe(
    `docs/system/02-architecture-constraints.md:12\t2\tmarker\t${text}\n`,
  );
  expect((await todos("bad-field-asciidoc")).out).toBe(
    `docs/system/02-architecture-constraints.adoc:15\t2\tmarker\t${text}\n`,
  );
});

it("reads an Open point on a later line of a field, from a marker above the field or above that line", async () => {
  const text = "link the ISOBUS parts once the hardware spec exists.";
  expect((await todos("bad-later-line-asciidoc")).out).toBe(
    `docs/system/02-architecture-constraints.adoc:15\t2\tmarker\t${text}\n`,
  );
  expect((await todos("bad-later-line-marker-inside-asciidoc")).out).toBe(
    `docs/system/02-architecture-constraints.adoc:17\t2\tmarker\t${text}\n`,
  );
});

it("drops markup wrapping the lead or the whole line, keeps markup inside the text, and stops at the next field", async () => {
  expect((await todos("bad-styled-lead-asciidoc")).out).toBe(
    [
      "docs/system/02-architecture-constraints.adoc:15\t2\tmarker\twhich contract fixes the region is not known.",
      "docs/system/02-architecture-constraints.adoc:17\t2\tmarker\twhether the US CDN is out is not decided.",
      "docs/system/02-architecture-constraints.adoc:19\t2\tmarker\twho signs is open, see xref:legal.adoc#dpa[the DPA].",
      "docs/system/02-architecture-constraints.adoc:21\t2\tmarker\tNotes:: The hosting partner was chosen in 2024.",
      "",
    ].join("\n"),
  );
});

it("lists an Open point in a list item with the text after its lead, at its marker's line", async () => {
  expect((await todos("bad-list-item")).out).toBe(
    "docs/system/09-architecture-decisions.md:19\t9\tmarker\twhy it was rejected.\n",
  );
  expect((await todos("bad-list-item-asciidoc")).out).toBe(
    "docs/system/09-architecture-decisions.adoc:18\t9\tmarker\twhy it was rejected.\n",
  );
});

it("lists an Open point outside every chapter-map section last, with an empty chapter", async () => {
  const text = "which contract with the hosting partner fixes the region is not known.";
  expect((await todos("bad-outside-chapter")).out).toBe(
    [
      `docs/system/02-architecture-constraints.md:12\t2\tmarker\t${text}`,
      "docs/system/decision-log.md:3\t\tmarker\twhether this log moves into chapter 9 is not decided.",
      "",
    ].join("\n"),
  );
  // oxlint-disable-next-line typescript/no-unsafe-type-assertion -- the shape of the --json output
  const listed = JSON.parse((await todos("bad-outside-chapter", "--json")).out) as {
    open_points: unknown[];
  };
  expect(listed.open_points).toContainEqual({
    unit: "docs/system",
    file: "decision-log.md",
    line: 3,
    chapter: "",
    section: "Decision log",
    kind: "marker",
    text: "whether this log moves into chapter 9 is not decided.",
  });
});

it("exits 0 with no output when no unit holds an Open point; a risk's Status open is none", async () => {
  expect(await todos("good")).toEqual({ code: 0, out: "", err: "" });
  expect(await todos("good", "--json")).toEqual({
    code: 0,
    out: '{\n  "open_points": []\n}\n',
    err: "",
  });
});

it("does not read fields of a chapter that is not in plugin form", async () => {
  expect(await todos("good-not-in-form")).toEqual({ code: 0, out: "", err: "" });
});

it("reads an Open point in a table's header line below its marker: a header starts no field or row", async () => {
  expect((await todos("bad-table-header-later-line")).out).toBe(
    "docs/system/02-architecture-constraints.md:6\t2\tmarker\twhich contract fixes the region is not known.\n",
  );
});
