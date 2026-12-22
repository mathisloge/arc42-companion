/**
 * `arc42-companion d2 preview <page>`: the before and after of a changed diagram rendered
 * with D2.js into the page's sketch folder in `.arc42/sketch/`, the after rasterised to PNG
 * with the bundled font, and a text line per changed edge or shape. Through `run`; needs the
 * build output for the font (`pnpm test` builds first).
 */
import { execFileSync } from "node:child_process";
import { mkdir, readFile, rm, stat, writeFile } from "node:fs/promises";
import path from "node:path";
import { inflateSync } from "node:zlib";

import { JSDOM } from "jsdom";
import { expect, it } from "vitest";

import { run } from "../../ts/cli/index.js";
import { testIo } from "../cli/io.js";
import { plainRecord, tempRoots } from "./unit.js";

const STYLE = `classes: {
  subject: { shape: rectangle; style: { stroke-width: 3 } }
  external: { shape: rectangle; style: { stroke-dash: 4 } }
  actor: { shape: person }
  flow: { style: { stroke-width: 1 } }
  key: { style: { stroke-width: 3 } }
}
`;
const MD_INTRO = `<a id="section-introduction-and-goals"></a>
# Introduction and Goals

The Shop sells goods.
`;
const MD_HEAD = `<a id="section-context-and-scope"></a>
# Context and Scope

The Shop talks to the payment provider.
`;
const ADOC_INTRO = `[[section-introduction-and-goals]]
== Introduction and Goals

The Shop sells goods.
`;
const ADOC_HEAD = `[[section-context-and-scope]]
== Context and Scope

The Shop talks to the payment provider.
`;
const BEFORE = `customer: "Customer" {class: actor}
shop: "Shop" {class: subject}
legacy: "Legacy ERP" {class: external}
customer -> shop: "orders" {class: flow}
shop -> legacy: "syncs" {class: flow}
`;
const AFTER = `customer: "Customer" {class: actor}
shop: "Shop" {class: subject}
bank: "Bank" {class: external}
customer -> shop: "buys" {class: flow}
shop -> bank: "pays" {class: key}
`;
/** The change from BEFORE to AFTER, as `d2 preview` prints it. */
const CHANGES = [
  "  ~ Customer → Shop: orders → buys",
  "  + Shop → Bank: pays",
  "  - Shop → Legacy ERP: syncs",
  "  + Bank",
  "  - Legacy ERP",
];

const newRoot = tempRoots("arc42-preview-");

function fence(body: string): string {
  return `\`\`\`d2\n# arc42:style begin\n${STYLE}# arc42:style end\n${body}\`\`\`\n`;
}

function block(id: string, body: string): string {
  return `[d2,${id}]\n----\ninclude::diagram-style.d2[]\n${body}----\n`;
}

function git(cwd: string, ...args: string[]): void {
  execFileSync("git", ["-c", "user.name=t", "-c", "user.email=t@example.com", ...args], {
    cwd,
    stdio: "ignore",
  });
}

/**
 * A unit, at the top of a git repository, whose chapter 3 page holds `context`; `committed`
 * is the page as git's index holds it, which holds nothing without it.
 */
async function unit(
  context: string,
  { committed, format = "markdown" }: { committed?: string; format?: "markdown" | "asciidoc" } = {},
): Promise<{ root: string; page: string }> {
  const root = await newRoot();
  const extension = format === "markdown" ? "md" : "adoc";
  const folder = path.join(root, "docs", "system");
  await mkdir(folder, { recursive: true });
  await writeFile(path.join(folder, "arc42.yml"), plainRecord(format, false));
  await writeFile(
    path.join(folder, `01-introduction-and-goals.${extension}`),
    format === "markdown" ? MD_INTRO : ADOC_INTRO,
  );
  await writeFile(path.join(folder, "diagram-style.d2"), STYLE);
  const page = `docs/system/03-context-and-scope.${extension}`;
  git(root, "init", "--quiet", "--initial-branch=main");
  if (committed !== undefined) {
    await writeFile(path.join(root, page), committed);
    git(root, "add", ".");
  }
  await writeFile(path.join(root, page), context);
  return { root, page };
}

async function preview(
  root: string,
  args: string[],
  extra: Partial<Parameters<typeof run>[1]> = {},
) {
  const io = { ...testIo(root), ...extra };
  const code = await run(["d2", "preview", ...args], io);
  return { code, out: io.out(), err: io.err() };
}

/** The pixels of a PNG (8-bit RGBA, as resvg writes it), unfiltered row by row. */
function decodePng(png: Buffer): { width: number; height: number; pixels: Uint8Array } {
  expect(png.subarray(1, 4).toString("latin1")).toBe("PNG");
  let offset = 8;
  let width = 0;
  let height = 0;
  const data: Buffer[] = [];
  while (offset < png.length) {
    const length = png.readUInt32BE(offset);
    const type = png.subarray(offset + 4, offset + 8).toString("latin1");
    const chunk = png.subarray(offset + 8, offset + 8 + length);
    if (type === "IHDR") {
      width = chunk.readUInt32BE(0);
      height = chunk.readUInt32BE(4);
      expect([chunk[8], chunk[9]]).toEqual([8, 6]);
    }
    if (type === "IDAT") data.push(chunk);
    offset += 12 + length;
  }
  const raw = inflateSync(Buffer.concat(data));
  const stride = width * 4;
  const pixels = new Uint8Array(stride * height);
  for (let y = 0; y < height; y += 1) {
    const filter = raw[y * (stride + 1)] ?? 0;
    for (let x = 0; x < stride; x += 1) {
      const value = raw[y * (stride + 1) + 1 + x] ?? 0;
      const left = x >= 4 ? (pixels[y * stride + x - 4] ?? 0) : 0;
      const up = y > 0 ? (pixels[(y - 1) * stride + x] ?? 0) : 0;
      const corner = x >= 4 && y > 0 ? (pixels[(y - 1) * stride + x - 4] ?? 0) : 0;
      let predicted = 0;
      if (filter === 1) predicted = left;
      if (filter === 2) predicted = up;
      if (filter === 3) predicted = Math.floor((left + up) / 2);
      if (filter === 4) {
        const p = left + up - corner;
        const [a, b, c] = [Math.abs(p - left), Math.abs(p - up), Math.abs(p - corner)];
        predicted = a <= b && a <= c ? left : b <= c ? up : corner;
      }
      pixels[y * stride + x] = (value + predicted) & 0xff;
    }
  }
  return { width, height, pixels };
}

/** How many pixels differ from the first one: zero for a blank picture. */
function inked(png: Buffer): number {
  const { pixels } = decodePng(png);
  let count = 0;
  for (let index = 0; index < pixels.length; index += 4) {
    const same = [0, 1, 2, 3].every((part) => pixels[index + part] === pixels[part]);
    if (!same) count += 1;
  }
  return count;
}

/** A file of the sketch folder of the unit's chapter 3 page, `extension` its format's. */
const sketch = (root: string, file: string, extension = "md") =>
  path.join(root, ".arc42/sketch/docs/system", `03-context-and-scope.${extension}`, file);

it("prints the change of a diagram against git's index and writes both SVGs and the PNG", async () => {
  const { root, page } = await unit(`${MD_HEAD}\n${fence(AFTER)}`, {
    committed: `${MD_HEAD}\n${fence(BEFORE)}`,
  });

  const result = await preview(root, [page]);

  expect(result.err).toBe("");
  expect(result.code).toBe(0);
  expect(result.out).toBe(
    [
      "03-context-and-scope.md:6  03-context-and-scope-1",
      "  .arc42/sketch/docs/system/03-context-and-scope.md/03-context-and-scope-1.after.png",
      ...CHANGES,
      "",
    ].join("\n"),
  );
  expect(await readFile(path.join(root, ".arc42", ".gitignore"), "utf8")).toBe("*\n");
  expect(await readFile(sketch(root, "03-context-and-scope-1.before.svg"), "utf8")).toContain(
    "Legacy ERP",
  );
  expect(inked(await readFile(sketch(root, "03-context-and-scope-1.after.png")))).toBeGreaterThan(
    0,
  );
});

/** The connection paths of an SVG group whose class list holds `className`. */
function connectionsOf(svg: string, className: string): Element[] {
  const document = new JSDOM(svg, { contentType: "image/svg+xml" }).window.document;
  return [...document.querySelectorAll("g")]
    .filter((group) => group.classList.contains(className))
    .flatMap((group) => [...group.querySelectorAll("path.connection")]);
}

it("marks an added edge on top of its own class and draws a removed one as a dashed grey ghost", async () => {
  const { root, page } = await unit(`${MD_HEAD}\n${fence(AFTER)}`, {
    committed: `${MD_HEAD}\n${fence(BEFORE)}`,
  });

  await preview(root, [page]);

  const svg = await readFile(sketch(root, "03-context-and-scope-1.after.svg"), "utf8");
  // The added `key` edge keeps its class, and its width, and is drawn in the mark colour.
  const [key] = connectionsOf(svg, "key");
  expect(key?.getAttribute("stroke")).toBe("#d6336c");
  expect(key?.getAttribute("style")).toContain("stroke-width:3");
  // The unchanged `flow` edge keeps its look; the label change marks it too.
  const flows = connectionsOf(svg, "flow");
  expect(flows).toHaveLength(2);
  const ghost = flows.find((edge) => edge.getAttribute("style")?.includes("stroke-dasharray"));
  expect(ghost?.getAttribute("stroke")).toBe("#9e9e9e");
  expect(svg).toContain("syncs");
});

/** Level 1 of the Shop with one port. */
const withPort = (port: string) => `shop: "Shop" {
  class: boundary
  ${port}
  payment: "Payment"
}
bank: "Bank" {class: external}
`;

it("an added and a removed port are marked with their edges, like any other change", async () => {
  const { root, page } = await unit(
    `${MD_HEAD}\n${fence(`${withPort('if-card-payment: "Card payment" {shape: port}')}shop.payment -> shop.if-card-payment\n`)}`,
    {
      committed: `${MD_HEAD}\n${fence(`${withPort('if-refund: "Refund" {shape: port}')}shop.if-refund -> bank: "refunds"\n`)}`,
    },
  );

  const result = await preview(root, [page]);

  expect(result.out).toBe(
    [
      "03-context-and-scope.md:6  03-context-and-scope-1",
      "  .arc42/sketch/docs/system/03-context-and-scope.md/03-context-and-scope-1.after.png",
      "  + Payment → Shop · Card payment",
      "  - Shop · Refund → Bank: refunds",
      "  + Shop · Card payment",
      "  - Shop · Refund",
      "",
    ].join("\n"),
  );
  const svg = await readFile(sketch(root, "03-context-and-scope-1.after.svg"), "utf8");
  const document = new JSDOM(svg, { contentType: "image/svg+xml" }).window.document;
  /** The group D2 draws an element in: its class is the element's key in base64. */
  const portOf = (key: string) =>
    [...document.querySelectorAll("g")].find(({ classList }) => classList.contains(btoa(key)));
  expect(portOf("shop.if-card-payment")?.outerHTML).toContain("#d6336c");
  expect(portOf("shop.if-refund")?.outerHTML).toContain("#9e9e9e");
  expect(svg).toContain("Refund");
  expect(svg).not.toContain("Shop · Refund");
});

/** The Shop in context, its port named `name`. */
const portNamed = (name: string) => `shop: "Shop" {
  class: subject
  if-card-payment: "${name}" {shape: port}
}
shop.if-card-payment -> bank: "pays"
`;

it("a port's new name is one changed line, and its unchanged edge none", async () => {
  const { root, page } = await unit(`${MD_HEAD}\n${fence(portNamed("Card payment"))}`, {
    committed: `${MD_HEAD}\n${fence(portNamed("Cards"))}`,
  });

  const result = await preview(root, [page]);

  expect(result.out.split("\n").slice(2)).toEqual(["  ~ Shop · Cards → Shop · Card payment", ""]);
});

it("renders the font: a diagram of text only rasterises to a picture that isn't blank", async () => {
  const { root, page } = await unit(`${MD_HEAD}\n${fence('note: "Hello" {shape: text}\n')}`);

  const result = await preview(root, [page]);

  expect(result.code).toBe(0);
  expect(result.out).toBe(
    [
      "03-context-and-scope.md:6  03-context-and-scope-1",
      "  .arc42/sketch/docs/system/03-context-and-scope.md/03-context-and-scope-1.after.png",
      "  + Hello",
      "",
    ].join("\n"),
  );
  expect(inked(await readFile(sketch(root, "03-context-and-scope-1.after.png")))).toBeGreaterThan(
    0,
  );
  // A page that git's index does not hold has no before.
  await expect(stat(sketch(root, "03-context-and-scope-1.before.svg"))).rejects.toThrow(/ENOENT/u);
});

/** How much ink a preview PNG holds that draws one text label, bold or not. */
async function labelInk(bold: boolean): Promise<number> {
  const label = `x: "Requests card payment" {shape: text; style: {font-size: 40; bold: ${bold}}}\n`;
  const { root, page } = await unit(`${MD_HEAD}\n${fence(label)}`, { committed: MD_HEAD });
  expect((await preview(root, [page])).code).toBe(0);
  return inked(await readFile(sketch(root, "03-context-and-scope-1.after.png")));
}

it("draws a bold label with the bundled bold font", async () => {
  expect(await labelInk(true)).toBeGreaterThan((await labelInk(false)) * 1.15);
});

it("when rasterising fails it prints the change lines only and says so: exit 0", async () => {
  const { root, page } = await unit(`${MD_HEAD}\n${fence(AFTER)}`, {
    committed: `${MD_HEAD}\n${fence(BEFORE)}`,
  });

  const result = await preview(root, [page], {
    raster: () => Promise.reject(new Error("no font")),
  });

  expect(result.code).toBe(0);
  expect(result.out).toBe(
    [
      "03-context-and-scope.md:6  03-context-and-scope-1",
      ...CHANGES,
      "  preview: not rendered (no font)",
      "",
    ].join("\n"),
  );
  await expect(stat(sketch(root, "03-context-and-scope-1.after.png"))).rejects.toThrow(/ENOENT/u);
});

/**
 * A unit whose chapter 3 page draws its diagram from the adopted D2 file `context.d2`: the
 * file holds `after`, git's index `before`.
 */
async function adopted(before: string, after: string): Promise<{ root: string; page: string }> {
  const { root, page } = await unit(`${ADOC_HEAD}\nd2::context.d2[svg]\n`, {
    committed: `${ADOC_HEAD}\nd2::context.d2[svg]\n`,
    format: "asciidoc",
  });
  const file = path.join(root, "docs", "system", "context.d2");
  await writeFile(file, before);
  git(root, "add", ".");
  await writeFile(file, after);
  return { root, page };
}

/** The style block of a fence or an adopted file, holding the unit's style. */
const styleBlock = `# arc42:style begin\n${STYLE}# arc42:style end\n`;

it("an adopted D2 file is previewed against the file in git's index, with the style it carries: none renders unstyled, as the site will", async () => {
  const { root, page } = await adopted(BEFORE, AFTER);

  const result = await preview(root, [page]);

  expect(result.out).toBe(
    [
      "03-context-and-scope.adoc:6  03-context-and-scope-1",
      "  .arc42/sketch/docs/system/03-context-and-scope.adoc/03-context-and-scope-1.after.png",
      ...CHANGES,
      "",
    ].join("\n"),
  );
  // The external class draws a dashed outline only where the style is carried.
  const unstyled = await readFile(
    sketch(root, "03-context-and-scope-1.before.svg", "adoc"),
    "utf8",
  );
  expect(unstyled).not.toContain("stroke-dasharray");

  const styled = await adopted(`${styleBlock}${BEFORE}`, `${styleBlock}${AFTER}`);
  expect((await preview(styled.root, [styled.page])).code).toBe(0);
  const before = await readFile(
    sketch(styled.root, "03-context-and-scope-1.before.svg", "adoc"),
    "utf8",
  );
  expect(before).toContain("stroke-dasharray");
});

it("an adopted D2 file git's index lacks has no before: the whole diagram is new", async () => {
  const { root, page } = await unit(`${ADOC_HEAD}\nd2::context.d2[svg]\n`, {
    committed: `${ADOC_HEAD}\nd2::context.d2[svg]\n`,
    format: "asciidoc",
  });
  await writeFile(path.join(root, "docs", "system", "context.d2"), AFTER);

  const result = await preview(root, [page]);

  expect(result.code).toBe(0);
  expect(result.out).toContain("  + Shop → Bank: pays\n");
  expect(result.out).not.toContain("  - ");
  await expect(
    stat(sketch(root, "03-context-and-scope-1.after.svg", "adoc")),
  ).resolves.toBeTruthy();
  await expect(stat(sketch(root, "03-context-and-scope-1.before.svg", "adoc"))).rejects.toThrow(
    /ENOENT/u,
  );
});

it("a macro whose target changed is previewed against the file the index's page names, as the index holds it", async () => {
  const { root, page } = await unit(`${ADOC_HEAD}\nd2::context.d2[svg]\n`, {
    committed: `${ADOC_HEAD}\nd2::legacy.d2[svg]\n`,
    format: "asciidoc",
  });
  const folder = path.join(root, "docs", "system");
  await writeFile(path.join(folder, "legacy.d2"), BEFORE);
  git(root, "add", "docs/system/legacy.d2");
  await rm(path.join(folder, "legacy.d2"));
  await writeFile(path.join(folder, "context.d2"), AFTER);

  const result = await preview(root, [page]);

  expect(result.err).toBe("");
  expect(result.out).toBe(
    [
      "03-context-and-scope.adoc:6  03-context-and-scope-1",
      "  .arc42/sketch/docs/system/03-context-and-scope.adoc/03-context-and-scope-1.after.png",
      ...CHANGES,
      "",
    ].join("\n"),
  );
});

it("--before reads the before from a file: the workspace fallback's proposed copy", async () => {
  const { root, page } = await unit(`${ADOC_HEAD}\n${block("context-shop", BEFORE)}`, {
    format: "asciidoc",
  });
  const copy = ".arc42/proposed/docs/system/03-context-and-scope.adoc";
  await mkdir(path.dirname(path.join(root, copy)), { recursive: true });
  await writeFile(path.join(root, copy), `${ADOC_HEAD}\n${block("context-shop", AFTER)}`);

  const result = await preview(root, [copy, "--before", page]);

  expect(result.err).toBe("");
  expect(result.code).toBe(0);
  expect(result.out).toBe(
    [
      "03-context-and-scope.adoc:6  context-shop",
      "  .arc42/sketch/docs/system/03-context-and-scope.adoc/context-shop.after.png",
      ...CHANGES,
      "",
    ].join("\n"),
  );
  expect(await readFile(sketch(root, "context-shop.before.svg", "adoc"), "utf8")).toContain(
    "Legacy ERP",
  );
});

it("a diagram D2 rejects is reported with D2's message: exit 1", async () => {
  const { root, page } = await unit(`${MD_HEAD}\n${fence('shop: "Shop" {\n')}`);

  const result = await preview(root, [page]);

  expect(result.code).toBe(1);
  expect(result.out).toBe(
    [
      "03-context-and-scope.md:6  03-context-and-scope-1",
      "  03-context-and-scope.md:16  d2: maps must be terminated with }",
      "",
    ].join("\n"),
  );
});

it("outside a git repository renders into the working directory, in the page's folder relative to it", async () => {
  const { root } = await unit(`${MD_HEAD}\n${fence(AFTER)}`);
  await rm(path.join(root, ".git"), { recursive: true });
  const cwd = path.join(root, "docs");

  const result = await preview(cwd, ["system/03-context-and-scope.md", "--json"]);

  expect(result.err).toBe("");
  expect(result.code).toBe(0);
  expect(JSON.parse(result.out)).toMatchObject({
    diagrams: [
      {
        png: ".arc42/sketch/system/03-context-and-scope.md/03-context-and-scope-1.after.png",
        svg_before: null,
        svg_after: ".arc42/sketch/system/03-context-and-scope.md/03-context-and-scope-1.after.svg",
      },
    ],
  });
  await expect(
    stat(
      path.join(
        cwd,
        ".arc42/sketch/system/03-context-and-scope.md/03-context-and-scope-1.after.png",
      ),
    ),
  ).resolves.toBeTruthy();
});

it("--json gives the same as objects", async () => {
  const { root, page } = await unit(`${MD_HEAD}\n${fence(AFTER)}`, {
    committed: `${MD_HEAD}\n${fence(BEFORE)}`,
  });

  const result = await preview(root, [page, "--json"]);

  expect(result.code).toBe(0);
  expect(JSON.parse(result.out)).toEqual({
    page: "03-context-and-scope.md",
    exit_code: 0,
    diagrams: [
      {
        id: "03-context-and-scope-1",
        line: 6,
        png: ".arc42/sketch/docs/system/03-context-and-scope.md/03-context-and-scope-1.after.png",
        svg_before:
          ".arc42/sketch/docs/system/03-context-and-scope.md/03-context-and-scope-1.before.svg",
        svg_after:
          ".arc42/sketch/docs/system/03-context-and-scope.md/03-context-and-scope-1.after.svg",
        changes: CHANGES.map((line) => line.trim()),
        rendered: true,
      },
    ],
  });
});
