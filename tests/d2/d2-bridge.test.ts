/**
 * `arc42-companion d2 <page>` in a unit with the Diagram bridge on: after validation it
 * renders the SVG to `diagrams/<id>.svg` (light and dark theme) and writes the hash into the
 * `arc42:d2 begin` marker, through `run`. The expected hashes are the spec's rule computed
 * by `sha256sum` over the style file, one newline and the formatted source.
 */
import { access, mkdir, readFile, writeFile } from "node:fs/promises";
import path from "node:path";

import { expect, it } from "vitest";

import { cli, plainRecord, tempRoots } from "./unit.js";

const STYLE = `vars: {
  d2-config: {
    layout-engine: tala
    theme: 0
    dark-theme: 200
  }
}
classes: {
  subject:  { shape: rectangle; style: { stroke-width: 3 } }
  external: { shape: rectangle; style: { stroke-dash: 4 } }
  key:      { style: { stroke-width: 3 } }
}
`;
const BODY = `shop: "Shop" {class: subject}
payment-provider: "Payment provider" {class: external}
shop -> payment-provider: "card payment" {class: key}
`;
/** `sha256sum` of STYLE, a newline and BODY, first 12 hex characters. */
const HASH = "8308247b9eb6";
const EDITED_BODY = BODY.replace("card payment", "card or invoice payment");
const EDITED_HASH = "aa93400ffb93";

const INTRO = `<a id="section-introduction-and-goals"></a>
# Introduction and Goals

The Shop sells goods.
`;
const ADOC_INTRO = `[[section-introduction-and-goals]]
== Introduction and Goals

The Shop sells goods.
`;
const MD_HEAD = `<a id="section-context-and-scope"></a>
# Context and Scope

The Shop talks to the payment provider.

`;
const ADOC_HEAD = `[[section-context-and-scope]]
== Context and Scope

The Shop talks to the payment provider.

`;

/** The Markdown bridge of a diagram, its fence carrying the style block. */
function markdownBridge(marker: string, body: string): string {
  return `<!-- arc42:d2 begin ${marker} -->
![Context of the shop](diagrams/context-shop.svg)

<details><summary>D2 source</summary>

\`\`\`d2
# arc42:style begin
${STYLE}# arc42:style end
${body}\`\`\`

</details>
<!-- arc42:d2 end -->
`;
}

/** The AsciiDoc bridge of a diagram, its block including the style file. */
function asciidocBridge(marker: string, body: string): string {
  return `// arc42:d2 begin ${marker}
ifdef::env-github[]
image::diagrams/context-shop.svg[Context of the shop]
endif::[]
ifndef::env-github[]
[d2,context-shop]
----
include::diagram-style.d2[]
${body}----
endif::[]
// arc42:d2 end
`;
}

const tempRoot = tempRoots("arc42-d2-bridge-");

interface Options {
  bridge?: boolean;
  format?: "markdown" | "asciidoc";
}

/** A unit with a style file and a context page; returns the working directory and the page. */
async function unit(
  context: string,
  { bridge = true, format = "markdown" }: Options = {},
): Promise<{ root: string; page: string; folder: string }> {
  const root = await tempRoot();
  const folder = path.join(root, "docs", "system");
  const extension = format === "markdown" ? "md" : "adoc";
  await mkdir(folder, { recursive: true });
  await writeFile(path.join(folder, "arc42.yml"), plainRecord(format, bridge));
  await writeFile(
    path.join(folder, `01-introduction-and-goals.${extension}`),
    format === "markdown" ? INTRO : ADOC_INTRO,
  );
  await writeFile(path.join(folder, `03-context-and-scope.${extension}`), context);
  await writeFile(path.join(folder, "diagram-style.d2"), STYLE);
  return { root, page: `docs/system/03-context-and-scope.${extension}`, folder };
}

const read = (...parts: string[]): Promise<string> => readFile(path.join(...parts), "utf8");

async function exists(file: string): Promise<boolean> {
  return access(file).then(
    () => true,
    () => false,
  );
}

/** The `--json` report of `d2`. */
interface Report {
  exit_code: number;
  diagrams: {
    id: string | null;
    changed: boolean;
    bridge: { svg: string; hash: string; changed: boolean } | null;
    problems: { line: number; message: string }[];
  }[];
}

function jsonReport(text: string): Report {
  // oxlint-disable-next-line typescript/no-unsafe-type-assertion -- the shape of the --json report
  return JSON.parse(text) as Report;
}

it("renders the SVG in the light and the dark theme and writes the hash into the marker", async () => {
  const { root, page, folder } = await unit(
    MD_HEAD + markdownBridge("id=context-shop src=000000000000", BODY),
  );

  const result = await cli(root, "d2", page);

  expect(result.err).toBe("");
  expect(result.code).toBe(0);
  expect(await read(root, page)).toBe(
    MD_HEAD + markdownBridge(`id=context-shop src=${HASH}`, BODY),
  );
  const svg = await read(folder, "diagrams", "context-shop.svg");
  expect(svg).toContain("<svg");
  expect(svg).toContain("Payment provider");
  expect(svg).toContain("@media screen and (prefers-color-scheme:dark)");
  expect(svg.endsWith("\n")).toBe(true);
});

it("what d2 wrote passes bridge verify and CR-STY-06", async () => {
  const { root, page } = await unit(
    MD_HEAD + markdownBridge("id=context-shop src=000000000000", BODY),
  );

  await cli(root, "d2", page);
  const verified = await cli(root, "bridge", "verify");
  const checked = await cli(root, "check", "--json");

  expect(verified.code).toBe(0);
  expect(checked.out).not.toContain("CR-STY-06");
});

it("a second run changes neither the page nor the SVG", async () => {
  const { root, page, folder } = await unit(
    MD_HEAD + markdownBridge("id=context-shop src=000000000000", BODY),
  );
  await cli(root, "d2", page);
  const svg = await read(folder, "diagrams", "context-shop.svg");
  const written = await read(root, page);

  const result = await cli(root, "d2", page, "--json");

  expect(result.code).toBe(0);
  expect(await read(root, page)).toBe(written);
  expect(await read(folder, "diagrams", "context-shop.svg")).toBe(svg);
  const [diagram] = jsonReport(result.out).diagrams;
  expect(diagram?.changed).toBe(false);
  expect(diagram?.bridge).toEqual({ svg: "diagrams/context-shop.svg", hash: HASH, changed: false });
});

it("a diagram edited after its render gets a new SVG and hash", async () => {
  const { root, page, folder } = await unit(
    MD_HEAD + markdownBridge("id=context-shop src=000000000000", BODY),
  );
  await cli(root, "d2", page);
  const rendered = await read(folder, "diagrams", "context-shop.svg");
  await writeFile(
    path.join(root, page),
    MD_HEAD + markdownBridge(`id=context-shop src=${HASH}`, EDITED_BODY),
  );
  expect((await cli(root, "bridge", "verify")).code).toBe(1);

  const result = await cli(root, "d2", page, "--json");

  expect(result.code).toBe(0);
  expect(await read(root, page)).toBe(
    MD_HEAD + markdownBridge(`id=context-shop src=${EDITED_HASH}`, EDITED_BODY),
  );
  expect(await read(folder, "diagrams", "context-shop.svg")).not.toBe(rendered);
  expect(jsonReport(result.out).diagrams[0]?.bridge?.changed).toBe(true);
  expect((await cli(root, "bridge", "verify")).code).toBe(0);
});

it("a marker without a hash gets one", async () => {
  const { root, page } = await unit(MD_HEAD + markdownBridge("id=context-shop", BODY));

  await cli(root, "d2", page);

  expect(await read(root, page)).toBe(
    MD_HEAD + markdownBridge(`id=context-shop src=${HASH}`, BODY),
  );
});

it("an AsciiDoc block gets its SVG and its hash, over the source without the style include", async () => {
  const { root, page, folder } = await unit(
    ADOC_HEAD + asciidocBridge("id=context-shop src=000000000000", BODY),
    { format: "asciidoc" },
  );

  const result = await cli(root, "d2", page);

  expect(result.code).toBe(0);
  expect(await read(root, page)).toBe(
    ADOC_HEAD + asciidocBridge(`id=context-shop src=${HASH}`, BODY),
  );
  expect(await exists(path.join(folder, "diagrams", "context-shop.svg"))).toBe(true);
});

it("formats the source first, so the hash is of the source as the page now holds it", async () => {
  const { root, page } = await unit(
    MD_HEAD +
      markdownBridge(
        "id=context-shop src=000000000000",
        BODY.replace("{class: subject}", "{  class: subject  }"),
      ),
  );

  await cli(root, "d2", page);

  expect(await read(root, page)).toBe(
    MD_HEAD + markdownBridge(`id=context-shop src=${HASH}`, BODY),
  );
});

it("a diagram D2 rejects gets no SVG and keeps its hash, and the exit code says it fails", async () => {
  const marker = "id=context-shop src=000000000000";
  const broken = 'shop: "Shop" {\n  class: subject\n';
  const { root, page, folder } = await unit(MD_HEAD + markdownBridge(marker, broken));

  const result = await cli(root, "d2", page);

  expect(result.code).toBe(1);
  expect(await read(root, page)).toContain(`<!-- arc42:d2 begin ${marker} -->`);
  expect(await exists(path.join(folder, "diagrams"))).toBe(false);
});

it("a unit without the bridge renders nothing and leaves the marker alone", async () => {
  const marker = "id=context-shop src=000000000000";
  const { root, page, folder } = await unit(MD_HEAD + markdownBridge(marker, BODY), {
    bridge: false,
  });

  const result = await cli(root, "d2", page, "--json");

  expect(result.code).toBe(0);
  expect(await read(root, page)).toContain(`<!-- arc42:d2 begin ${marker} -->`);
  expect(await exists(path.join(folder, "diagrams"))).toBe(false);
  expect(jsonReport(result.out).diagrams[0]?.bridge).toBeNull();
});

it("a diagram outside the markers is not bridged", async () => {
  const fence = `\`\`\`d2\n# arc42:style begin\n${STYLE}# arc42:style end\n${BODY}\`\`\`\n`;
  const { root, page, folder } = await unit(MD_HEAD + fence);

  const result = await cli(root, "d2", page, "--json");

  expect(result.code).toBe(0);
  expect(await exists(path.join(folder, "diagrams"))).toBe(false);
  expect(jsonReport(result.out).diagrams[0]?.bridge).toBeNull();
});

it("--id renders only that diagram's bridge", async () => {
  const second = markdownBridge("id=second src=000000000000", BODY).replace(
    "context-shop.svg",
    "second.svg",
  );
  const { root, page, folder } = await unit(
    `${MD_HEAD}${markdownBridge("id=context-shop src=000000000000", BODY)}\n${second}`,
  );

  const result = await cli(root, "d2", page, "--id", "second");

  expect(result.code).toBe(0);
  expect(await exists(path.join(folder, "diagrams", "second.svg"))).toBe(true);
  expect(await exists(path.join(folder, "diagrams", "context-shop.svg"))).toBe(false);
  expect(await read(root, page)).toContain("id=context-shop src=000000000000");
  expect(await read(root, page)).toContain(`id=second src=${HASH}`);
});

it("an id that is no file name is a usage error and writes nothing", async () => {
  const context = MD_HEAD + markdownBridge("id=../escape src=000000000000", BODY);
  const { root, page } = await unit(context);

  const result = await cli(root, "d2", page);

  expect(result.code).toBe(2);
  expect(result.err).toContain("../escape");
  expect(await read(root, page)).toBe(context);
  expect(await exists(path.join(root, "docs", "escape.svg"))).toBe(false);
});
