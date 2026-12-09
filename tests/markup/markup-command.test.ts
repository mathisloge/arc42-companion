/**
 * `arc42-companion markup --format <format>`: whether a text on stdin holds page markup of
 * the format (AC-CHAT-01), through `run`. Needs no documentation unit.
 */
import { Readable } from "node:stream";

import { expect, it } from "vitest";

import { run } from "../../ts/cli/index.js";
import { testIo } from "../cli/io.js";

/** Run `arc42-companion markup --format <format>` with `text` on stdin. */
async function markup(
  format: string,
  text: string,
): Promise<{ code: number; out: string; err: string }> {
  const io = { ...testIo(import.meta.dirname), stdin: Readable.from([text]) };
  const code = await run(["markup", "--format", format], io);
  return { code, out: io.out(), err: io.err() };
}

/** A proposal as it will read, with a table row: no markup in either format. */
const READABLE = [
  "**What runs on the Microcontroller?**",
  "Deployment node 2 of 2 · step 1 of 2: Runs, then Why · Deployment View › Microcontroller — [docs/deployment-view.adoc:26](/work/rover/docs/deployment-view.adoc#L26)",
  "",
  "➡️ **RoverControl**, which drives the motors and reads the encoders",
  "",
  "| Node | Runs | Why |",
  "|---|---|---|",
  "| Microcontroller | RoverControl | It drives the motors in real time. |",
  "",
  "Run `xref:a.adoc#b[B]`, `<<x>>`, `{#id}` and `[x]: url` stay code.",
  "**Yes**, or name the blocks that run there instead.",
  "",
].join("\n");

it.each(["asciidoc", "markdown"])("passes readable text silently in %s", async (format) => {
  expect(await markup(format, READABLE)).toEqual({ code: 0, out: "", err: "" });
});

it("finds each kind of AsciiDoc page markup, one line each", async () => {
  const text = [
    "➡️ xref:building-block-view.adoc#bb-rover-control[RoverControl]",
    "See <<bb-rover-control,RoverControl>>.",
    "| [[node-mcu,Microcontroller]]Microcontroller | RoverControl |",
    "Read link:https://example.org/spec[the spec].",
    "Runs on {mcu-name}.",
    '[.arc42-table.arc42-node,cols="2,3,4", options="header"]',
    "|===",
    "No markup here.",
  ].join("\n");

  const { code, out } = await markup("asciidoc", text);

  expect(code).toBe(1);
  expect(out).toBe(
    [
      "1: xref:building-block-view.adoc#bb-rover-control[RoverControl] · ➡️ xref:building-block-view.adoc#bb-rover-control[RoverControl]",
      "2: <<bb-rover-control,RoverControl>> · See <<bb-rover-control,RoverControl>>.",
      "3: [[node-mcu,Microcontroller]] · | [[node-mcu,Microcontroller]]Microcontroller | RoverControl |",
      "4: link:https://example.org/spec[the spec] · Read link:https://example.org/spec[the spec].",
      "5: {mcu-name} · Runs on {mcu-name}.",
      '6: [.arc42-table.arc42-node,cols="2,3,4", options="header"] · [.arc42-table.arc42-node,cols="2,3,4", options="header"]',
      "7: |=== · |===",
      "",
    ].join("\n"),
  );
});

it("finds each kind of Markdown page markup, one line each", async () => {
  const text = [
    "## RoverControl {#bb-rover-control}",
    '| <a id="node-mcu"></a>Microcontroller | RoverControl |',
    "[spec]: https://example.org/spec",
    "A [link](05-building-block-view.md#bb-rover-control) reads as its text in chat.",
  ].join("\n");

  const { code, out } = await markup("markdown", text);

  expect(code).toBe(1);
  expect(out).toBe(
    [
      "1: {#bb-rover-control} · ## RoverControl {#bb-rover-control}",
      '2: <a id="node-mcu"> · | <a id="node-mcu"></a>Microcontroller | RoverControl |',
      "3: [spec]: https://example.org/spec · [spec]: https://example.org/spec",
      "",
    ].join("\n"),
  );
});

it("does not count the other format's markup", async () => {
  expect((await markup("markdown", "See <<bb-rover-control>>.\n")).code).toBe(0);
  expect((await markup("asciidoc", '<a id="x"></a>Pod\n')).code).toBe(0);
});

it("rejects a format that is not a page format", async () => {
  const { code, err } = await markup("rst", "text\n");

  expect(code).toBe(2);
  expect(err).toBe("rst is not a page format; the formats are markdown, asciidoc\n");
});
