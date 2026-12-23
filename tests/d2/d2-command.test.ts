/**
 * `arc42-companion d2 <page>`: after a skill writes a diagram, refresh the style block,
 * format and validate the page's D2 in place, through `run`. D2.js is embedded, so no case
 * skips for lack of a local D2.
 */
import { cp, mkdir, mkdtemp, readFile, rm, symlink, writeFile } from "node:fs/promises";
import os from "node:os";
import path from "node:path";

import { afterEach, expect, it } from "vitest";

import { run } from "../../ts/cli/index.js";
import { testIo } from "../cli/io.js";

const STYLE = `classes: {
  subject: { shape: rectangle; style: { stroke-width: 3 } }
  external: { shape: rectangle; style: { stroke-dash: 4 } }
}
`;
const STALE_STYLE = STYLE.replace("stroke-width: 3", "stroke-width: 2");
const INTRO = `<a id="section-introduction-and-goals"></a>
# Introduction and Goals

The Shop sells goods.
`;
const ADOC_INTRO = `[[section-introduction-and-goals]]
== Introduction and Goals

The Shop sells goods.
`;
const CONTEXT_HEAD = `<a id="section-context-and-scope"></a>
# Context and Scope

The Shop talks to the payment provider.
`;

/** A Markdown D2 fence, with the style between its markers when given. */
function fence(style: string | null, body: string): string {
  const block = style === null ? "" : `# arc42:style begin\n${style}# arc42:style end\n`;
  return `\`\`\`d2\n${block}${body}\`\`\`\n`;
}

const roots: string[] = [];

afterEach(async () => {
  await Promise.all(roots.splice(0).map((root) => rm(root, { recursive: true, force: true })));
});

/** A unit with a style file and a context page; returns the working directory and the page. */
async function unit(context: string, extension = "md"): Promise<{ root: string; page: string }> {
  const root = await mkdtemp(path.join(os.tmpdir(), "arc42-d2-"));
  roots.push(root);
  const folder = path.join(root, "docs", "system");
  await mkdir(folder, { recursive: true });
  await writeFile(
    path.join(folder, `01-introduction-and-goals.${extension}`),
    extension === "md" ? INTRO : ADOC_INTRO,
  );
  await writeFile(path.join(folder, `03-context-and-scope.${extension}`), context);
  await writeFile(path.join(folder, "diagram-style.d2"), STYLE);
  return { root, page: `docs/system/03-context-and-scope.${extension}` };
}

/** Run `d2` on a page; returns the exit code and what the CLI wrote. */
async function d2(root: string, args: string[], loader?: Parameters<typeof testIo>[2]) {
  const io = testIo(root, undefined, loader);
  const code = await run(["d2", ...args], io);
  return { code, out: io.out(), err: io.err() };
}

const read = (root: string, page: string): Promise<string> =>
  readFile(path.join(root, page), "utf8");

/** The `--json` report of `d2`. */
interface Report {
  page: string;
  d2: string;
  exit_code: number;
  diagrams: {
    id: string | null;
    line: number;
    file: string;
    changed: boolean;
    validated: boolean;
    problems: { line: number; message: string }[];
    warnings: { line: number; message: string }[];
  }[];
}

function jsonReport(text: string): Report {
  // oxlint-disable-next-line typescript/no-unsafe-type-assertion -- the shape of the --json report
  return JSON.parse(text) as Report;
}

it("a D2.js that cannot load is an environment error: exit 2, the page stays as it is", async () => {
  const context = `${CONTEXT_HEAD}\n${fence(STALE_STYLE, 'shop:   "Shop"\n')}`;
  const { root, page } = await unit(context);

  const result = await d2(root, [page], () => Promise.reject(new Error("no wasm")));

  expect(result.code).toBe(2);
  expect(result.err).toContain("D2.js could not load");
  expect(await read(root, page)).toBe(context);
});

it("refreshes the style block and formats the source", async () => {
  const { root, page } = await unit(
    `${CONTEXT_HEAD}\n${fence(STALE_STYLE, 'shop:   "Shop" { class: subject }\nshop -> pay\n')}`,
  );

  const result = await d2(root, [page]);

  expect(result.err).toBe("");
  expect(result.code).toBe(0);
  expect(await read(root, page)).toBe(
    `${CONTEXT_HEAD}\n${fence(STYLE, 'shop: "Shop" {class: subject}\nshop -> pay\n')}`,
  );
});

it("a fence without markers gets the style block, so it is self-contained", async () => {
  const { root, page } = await unit(
    `${CONTEXT_HEAD}\n${fence(null, 'shop: "Shop" { class: subject }\n')}`,
  );

  const result = await d2(root, [page]);

  expect(result.code).toBe(0);
  expect(await read(root, page)).toBe(
    `${CONTEXT_HEAD}\n${fence(STYLE, 'shop: "Shop" {class: subject}\n')}`,
  );
});

it("a page that is already ready is left alone", async () => {
  const context = `${CONTEXT_HEAD}\n${fence(STYLE, 'shop: "Shop" {class: subject}\n')}`;
  const { root, page } = await unit(context);

  const result = await d2(root, [page, "--json"]);

  expect(result.code).toBe(0);
  expect(await read(root, page)).toBe(context);
  const report = jsonReport(result.out);
  expect(report.diagrams.map((diagram) => diagram.changed)).toEqual([false]);
});

it("an AsciiDoc block keeps its style include and has its source formatted", async () => {
  const context =
    "[[section-context-and-scope]]\n== Context and Scope\n\n" +
    "[d2,context-shop]\n----\ninclude::diagram-style.d2[]\n" +
    'shop:   "Shop" { class: subject }\n----\n';
  const { root, page } = await unit(context, "adoc");

  const result = await d2(root, [page]);

  expect(result.code).toBe(0);
  expect(await read(root, page)).toBe(
    context.replace('shop:   "Shop" { class: subject }', 'shop: "Shop" {class: subject}'),
  );
});

it("a diagram D2 rejects is still written, and the exit code says the document fails", async () => {
  const { root, page } = await unit(
    `${CONTEXT_HEAD}\n${fence(null, 'shop: "Shop" {\n  class: subject\n')}`,
  );

  const result = await d2(root, [page, "--json"]);

  expect(result.code).toBe(1);
  const report = jsonReport(result.out);
  expect(report.exit_code).toBe(1);
  expect(report.diagrams).toHaveLength(1);
  expect(report.diagrams[0]?.changed).toBe(true);
  expect(report.diagrams[0]?.problems[0]?.message).toBe("maps must be terminated with }");
  // The block was added, so the page now holds it, and the problem sits on a line of the page.
  const written = await read(root, page);
  expect(written).toContain("# arc42:style begin");
  const problemLine = report.diagrams[0]?.problems[0]?.line ?? 0;
  expect(written.split("\n")[problemLine - 1]).toContain('shop: "Shop" {');
});

/** Lines D2 only warns about: a selector that matches nothing, and a style set twice. */
const WARNED = `shop: "Shop"
(shop -> pay)[*].style.stroke-dash: 3
shop.style.fill: red
bank: "Bank" {
  style.fill: red
  style.fill: blue
}
`;

it("D2's warnings are printed at the page's lines, those D2 gives only on request among them, and fail nothing", async () => {
  const { root, page } = await unit(`${CONTEXT_HEAD}\n${fence(null, WARNED)}`);

  const result = await d2(root, [page]);

  expect(result.code).toBe(0);
  const lines = (await read(root, page)).split("\n");
  const glob = lines.indexOf("(shop -> pay)[*].style.stroke-dash: 3") + 1;
  const fill = lines.indexOf("  style.fill: red") + 1;
  expect(result.out).toBe(
    [
      "03-context-and-scope.md:6  diagram  updated",
      `  03-context-and-scope.md:${glob}  d2 warning: The selector "(shop -> pay)[*]" did not match any connections while compiling this diagram.`,
      `  03-context-and-scope.md:${fill}  d2 warning: The next assignment at ${fill + 1}:3 replaces red with blue. Remove the earlier assignment.`,
      "D2 0.12.0",
      "",
    ].join("\n"),
  );
  const report = jsonReport((await d2(root, [page, "--json"])).out);
  expect(report.exit_code).toBe(0);
  expect(report.diagrams[0]?.problems).toEqual([]);
  expect(report.diagrams[0]?.warnings.map(({ line }) => line)).toEqual([glob, fill]);
});

it("a warning in an adopted D2 file is reported at the file's own line", async () => {
  const { root, page } = await adopted(`# The shop.\n${WARNED}pay: "Pay" {class: subject}\n`);

  const result = await d2(root, [page]);

  expect(result.code).toBe(0);
  expect(result.out).toContain("\n  context.d2:9  d2 warning: The selector ");
  expect(result.out).toContain("\n  context.d2:12  d2 warning: The next assignment at 13:3 ");
});

it("what D2 warns about in the style is no warning of a diagram that carries it", async () => {
  const { root, page } = await unit(`${CONTEXT_HEAD}\n${fence(null, 'shop: "Shop"\n')}`);
  await writeFile(
    path.join(root, "docs", "system", "diagram-style.d2"),
    `${STYLE}(** -> **)[*].style.stroke-dash: 3\n`,
  );

  const result = await d2(root, [page]);

  expect(await read(root, page)).toContain("(** -> **)[*]");
  expect(result.out).not.toContain("d2 warning:");
  expect(result.code).toBe(0);
});

it("--id readies one diagram and leaves the others", async () => {
  const context =
    "[[section-context-and-scope]]\n== Context and Scope\n\n" +
    '[d2,first]\n----\ninclude::diagram-style.d2[]\nshop:   "Shop"\n----\n\n' +
    '[d2,second]\n----\ninclude::diagram-style.d2[]\nshop:   "Shop"\n----\n';
  const { root, page } = await unit(context, "adoc");

  const result = await d2(root, [page, "--id", "second"]);

  expect(result.code).toBe(0);
  expect(await read(root, page)).toBe(
    context.replace(
      '[d2,second]\n----\ninclude::diagram-style.d2[]\nshop:   "Shop"',
      '[d2,second]\n----\ninclude::diagram-style.d2[]\nshop: "Shop"',
    ),
  );
});

it("an id that names no diagram of the page is a usage error", async () => {
  const { root, page } = await unit(`${CONTEXT_HEAD}\n${fence(STYLE, 'shop: "Shop"\n')}`);

  const result = await d2(root, [page, "--id", "missing"]);

  expect(result.code).toBe(2);
  expect(result.err).toContain("no diagram with id missing");
});

it("a diagram that includes other files is left alone", async () => {
  const context =
    "[[section-context-and-scope]]\n== Context and Scope\n\n" +
    '[d2,context-shop]\n----\ninclude::diagram-style.d2[]\ninclude::other.d2[]\nshop:   "Shop"\n----\n';
  const { root, page } = await unit(context, "adoc");

  const result = await d2(root, [page, "--json"]);

  expect(result.code).toBe(0);
  expect(await read(root, page)).toBe(context);
  const report = jsonReport(result.out);
  expect(report.diagrams.map((diagram) => diagram.validated)).toEqual([false]);
});

const ADOPTED_PAGE = "[[section-context-and-scope]]\n== Context and Scope\n\nd2::context.d2[svg]\n";

/** A unit whose context page draws its diagram from the adopted D2 file `context.d2`. */
async function adopted(text: string): Promise<{ root: string; page: string; file: string }> {
  const { root, page } = await unit(ADOPTED_PAGE, "adoc");
  const file = path.join(path.dirname(page), "context.d2");
  await writeFile(path.join(root, file), text);
  return { root, page, file };
}

it("an adopted D2 file that uses a class of the style gets the style block after its opening comments, and is formatted in place", async () => {
  const { root, page, file } = await adopted(
    '# The shop and its partners.\nshop:   "Shop" { class: subject }\n',
  );

  const result = await d2(root, [page]);

  expect(result.code).toBe(0);
  expect(result.out).toMatch(/^03-context-and-scope\.adoc:4 {2}diagram {2}updated\nD2 /u);
  expect(await read(root, page)).toBe(ADOPTED_PAGE);
  expect(await read(root, file)).toBe(
    `# The shop and its partners.\n# arc42:style begin\n${STYLE}# arc42:style end\nshop: "Shop" {class: subject}\n`,
  );
  const again = jsonReport((await d2(root, [page, "--json"])).out);
  expect(again.diagrams.map((diagram) => diagram.changed)).toEqual([false]);
});

it("an adopted D2 file is formatted whole, its block after the opening comment lines, and a second run changes nothing", async () => {
  const { root, page, file } = await adopted(
    '# The shop.\n\n\n# Its partners.\nshop:   "Shop" { class: subject }\n',
  );

  expect((await d2(root, [page])).code).toBe(0);
  const written = await read(root, file);
  // D2 formats the opening comment lines too: it keeps one blank line of the three.
  expect(written).toBe(
    `# The shop.\n\n# Its partners.\n# arc42:style begin\n${STYLE}# arc42:style end\nshop: "Shop" {class: subject}\n`,
  );
  expect((await d2(root, [page])).code).toBe(0);
  expect(await read(root, file)).toBe(written);
});

it("a comment after an adopted D2 file's style block stays after it", async () => {
  const { root, page, file } = await adopted(
    `# The shop.\n# arc42:style begin\n${STALE_STYLE}# arc42:style end\n# Its partners.\nshop: "Shop" {class: subject}\n`,
  );

  expect((await d2(root, [page])).code).toBe(0);
  expect(await read(root, file)).toBe(
    `# The shop.\n# arc42:style begin\n${STYLE}# arc42:style end\n# Its partners.\nshop: "Shop" {class: subject}\n`,
  );
});

it("an adopted D2 file's stale style block is refreshed", async () => {
  const { root, page, file } = await adopted(
    `# arc42:style begin\n${STALE_STYLE}# arc42:style end\nshop: "Shop" {class: subject}\n`,
  );

  expect((await d2(root, [page])).code).toBe(0);
  expect(await read(root, file)).toBe(
    `# arc42:style begin\n${STYLE}# arc42:style end\nshop: "Shop" {class: subject}\n`,
  );
});

it("an adopted D2 file that defines every class it uses gets no style block", async () => {
  const text = 'classes: {\n  subject: {shape: oval}\n}\nshop: "Shop" {class: subject}\n';
  const { root, page, file } = await adopted(text);

  expect((await d2(root, [page])).code).toBe(0);
  expect(await read(root, file)).toBe(text);
});

it("an adopted D2 file that defines every class it uses keeps its style block, refreshed", async () => {
  const own = 'classes: {\n  subject: {shape: oval}\n}\nshop: "Shop" {class: subject}\n';
  const { root, page, file } = await adopted(
    `# arc42:style begin\n${STALE_STYLE}# arc42:style end\n${own}`,
  );

  expect((await d2(root, [page])).code).toBe(0);
  expect(await read(root, file)).toBe(`# arc42:style begin\n${STYLE}# arc42:style end\n${own}`);
});

it("a problem D2 cannot format past, under an adopted file's opening comments, is reported at the file's own line", async () => {
  const { root, page, file } = await adopted(
    '# a\n\n\n# b\nshop: "Shop" { class: subject }\npay: {\n',
  );

  const result = await d2(root, [page, "--json"]);

  const written = (await read(root, file)).split("\n");
  const line = written.indexOf("pay: {") + 1;
  expect(line).toBeGreaterThan(4);
  const [diagram] = jsonReport(result.out).diagrams;
  expect(diagram?.problems.map((problem) => problem.line)).toContain(line);
});

it("a problem in an adopted D2 file is reported at the file's own line", async () => {
  const { root, page } = await adopted('shop: "Shop"\nshop -> {\n');

  const result = await d2(root, [page]);

  expect(result.code).toBe(1);
  expect(result.out).toMatch(/\n {2}context\.d2:2 {2}d2: /u);
});

it("leaves a block that includes another `.d2` partial", async () => {
  const root = await mkdtemp(path.join(os.tmpdir(), "arc42-d2-"));
  roots.push(root);
  const other = "../rules/CR-STY-09/bad-includes-other-partial";
  await cp(path.join(import.meta.dirname, other), root, { recursive: true });
  const page = "docs/system/modules/ROOT/pages/context-and-scope.adoc";
  const before = await read(root, page);

  const result = await d2(root, [page, "--json"]);

  expect(result.code).toBe(0);
  expect(await read(root, page)).toBe(before);
  expect(jsonReport(result.out).diagrams.map((diagram) => diagram.validated)).toEqual([false]);
});

it("a subsystem whose system's style cannot be read is a usage error, and the page stays", async () => {
  const root = await mkdtemp(path.join(os.tmpdir(), "arc42-d2-"));
  roots.push(root);
  const from = "../rules/CR-STY-08/bad-subsystem-style-unreadable";
  await cp(path.join(import.meta.dirname, from), root, { recursive: true });
  const page = "docs/payment/03-context-and-scope.md";
  const before = await read(root, page);

  const result = await d2(root, [page]);

  expect(result.code).toBe(2);
  expect(result.err).toContain("the system's diagram style cannot be read");
  expect(await read(root, page)).toBe(before);
});

it("a file that is no page is a usage error", async () => {
  const { root } = await unit(`${CONTEXT_HEAD}\n`);

  const result = await d2(root, ["docs/system/diagram-style.d2"]);

  expect(result.code).toBe(2);
  expect(result.err).toContain("is not a Markdown or AsciiDoc page");
});

it("the text report names each diagram, its problems and the D2 version", async () => {
  const { root, page } = await unit(
    `${CONTEXT_HEAD}\n${fence(STYLE, 'shop: "Shop" {class: subject}\n')}`,
  );

  const result = await d2(root, [page]);

  expect(result.out).toMatch(
    /^03-context-and-scope\.md:\d+ {2}diagram {2}unchanged\nD2 \d+\.\d+\.\d+\n$/u,
  );
});

it("stops while the unit records no diagram style, and leaves an adopted D2 file as written", async () => {
  const root = await mkdtemp(path.join(os.tmpdir(), "arc42-d2-"));
  roots.push(root);
  const undecided = "../rules/CR-STY-09/good-adopted-file-style-undecided";
  await cp(path.join(import.meta.dirname, undecided), root, { recursive: true });
  const file = "docs/system/modules/ROOT/partials/quality-tree.d2";
  const text =
    '# arc42:style begin\nclasses: {\n  boundary: {style.stroke-dash: 9}\n}\n# arc42:style end\ntree: "Quality" {class: boundary}\n';
  await writeFile(path.join(root, file), text);

  const result = await d2(root, ["docs/system/modules/ROOT/pages/quality-requirements.adoc"]);

  expect(result).toEqual({
    code: 2,
    out: "",
    err: "the diagram style is not decided: this unit records no diagram style; run arc42-setup to record diagram_style in arc42.yml (CR-STY-16)\n",
  });
  expect(await read(root, file)).toBe(text);
});

it("a problem in a kept style block is reported at the block's begin marker", async () => {
  const root = await mkdtemp(path.join(os.tmpdir(), "arc42-d2-"));
  roots.push(root);
  // A file that units with differing styles reference keeps its block as written.
  const differ = "../rules/CR-STY-09/bad-adopted-file-units-differ";
  await cp(path.join(import.meta.dirname, differ), root, { recursive: true });
  const file = "docs/shared/context.d2";
  const text =
    '# The context.\n# arc42:style begin\nclasses: {\n# arc42:style end\nshop: "Shop" {class: subject}\n';
  await writeFile(path.join(root, file), text);

  const page = "docs/a/03-context-and-scope.adoc";
  const report = jsonReport((await d2(root, [page, "--json"])).out);

  expect(report.diagrams.flatMap(({ problems }) => problems.map(({ line }) => line))).toEqual([2]);
  expect(await read(root, file)).toBe(text);
});

it("a stale style block D2 cannot parse is replaced before formatting: the body is formatted, its problems at its own lines, and a second run changes nothing", async () => {
  const stale = "# arc42:style begin\nclasses: {\n# arc42:style end\n";
  const { root, page, file } = await adopted(`${stale}shop:   "Shop" { class: subject }\n`);

  expect((await d2(root, [page])).code).toBe(0);
  const written = await read(root, file);
  expect(written).toBe(
    `# arc42:style begin\n${STYLE}# arc42:style end\nshop: "Shop" {class: subject}\n`,
  );
  expect((await d2(root, [page])).code).toBe(0);
  expect(await read(root, file)).toBe(written);

  await writeFile(path.join(root, file), `${stale}shop:   "Shop" { class: subject }\npay: {\n`);
  const broken = jsonReport((await d2(root, [page, "--json"])).out);
  const lines = (await read(root, file)).split("\n");
  expect(broken.diagrams[0]?.problems.map(({ line }) => line)).toContain(
    lines.indexOf("pay: {") + 1,
  );
});

it("an adopted D2 file that units with differing effective styles reference keeps its style block as it is", async () => {
  const root = await mkdtemp(path.join(os.tmpdir(), "arc42-d2-"));
  roots.push(root);
  const differ = "../rules/CR-STY-09/bad-adopted-file-units-differ";
  await cp(path.join(import.meta.dirname, differ), root, { recursive: true });
  const file = "docs/shared/context.d2";
  const block = (await read(root, file)).split("# arc42:style end\n")[0];
  const text = `${block}# arc42:style end\nshop: "Shop" {class: subject}\n`;
  await writeFile(path.join(root, file), text);

  const result = await d2(root, ["docs/a/03-context-and-scope.adoc"]);

  expect(result.code).toBe(0);
  expect(await read(root, file)).toBe(text);
});

it("units whose styles differ only in line endings hold a shared D2 file to one style", async () => {
  const root = await mkdtemp(path.join(os.tmpdir(), "arc42-d2-"));
  roots.push(root);
  const same = "../rules/CR-STY-09/good-adopted-file-units-same";
  await cp(path.join(import.meta.dirname, same), root, { recursive: true });
  const shared = await read(root, "docs/shared/context.d2");
  const style = shared.split("# arc42:style begin\n")[1]?.split("# arc42:style end\n")[0] ?? "";
  expect(style).toContain("classes");
  // The same style as the default, with CRLF line endings and no final newline.
  await writeFile(
    path.join(root, "docs/a/diagram-style.d2"),
    style.trimEnd().replaceAll("\n", "\r\n"),
  );

  const io = testIo(root);
  await run(["check", "--offline", "--json"], io);
  // oxlint-disable-next-line typescript/no-unsafe-type-assertion -- the shape of the --json report
  const { findings } = JSON.parse(io.out()) as { findings: { rule: string }[] };
  expect(findings.filter(({ rule }) => rule === "CR-STY-09")).toEqual([]);
});

it("an adopted D2 file whose style block has no end marker is left unwritten", async () => {
  const text = `# arc42:style begin\n${STYLE}shop:   "Shop" { class: subject }\n`;
  const { root, page, file } = await adopted(text);

  const result = await d2(root, [page]);

  expect(result.out).toContain(
    "03-context-and-scope.adoc:4  diagram  left alone, its style block has no end marker\n",
  );
  expect(await read(root, file)).toBe(text);
  const json = jsonReport((await d2(root, [page, "--json"])).out);
  expect(json.diagrams.map((diagram) => [diagram.file, diagram.validated])).toEqual([
    ["context.d2", false],
  ]);
});

it("a fence whose style block has no end marker is left unwritten, and the page's other diagrams are still readied", async () => {
  const unterminated = `\`\`\`d2\n# arc42:style begin\n${STYLE}shop:   "Shop" { class: subject }\n\`\`\`\n`;
  const other = fence(STALE_STYLE, 'pay:   "Pay" { class: external }\n');
  const { root, page } = await unit(`${CONTEXT_HEAD}\n${unterminated}\n${other}`);

  const result = await d2(root, [page]);

  expect(result.code).toBe(0);
  expect(result.out).toContain(
    "03-context-and-scope.md:6  diagram  left alone, its style block has no end marker\n",
  );
  expect(await read(root, page)).toBe(
    `${CONTEXT_HEAD}\n${unterminated}\n${fence(STYLE, 'pay: "Pay" {class: external}\n')}`,
  );
});

it("an end marker with no begin before it is an ordinary comment", async () => {
  const { root, page } = await unit(
    `${CONTEXT_HEAD}\n${fence(null, '# arc42:style end\nshop: "Shop" {class: subject}\n')}`,
  );

  const result = await d2(root, [page]);

  expect(result.code).toBe(0);
  expect(await read(root, page)).toBe(
    `${CONTEXT_HEAD}\n${fence(STYLE, '# arc42:style end\nshop: "Shop" {class: subject}\n')}`,
  );
});

it("an adopted D2 file that two macros name by different paths is written whole each time", async () => {
  const { root, page, file } = await adopted('shop:   "Shop" { class: subject }\n');
  await symlink("context.d2", path.join(root, path.dirname(file), "alias.d2"));
  await writeFile(path.join(root, page), `${ADOPTED_PAGE}\nd2::alias.d2[svg]\n`);

  expect((await d2(root, [page])).code).toBe(0);
  expect(await read(root, file)).toBe(
    `# arc42:style begin\n${STYLE}# arc42:style end\nshop: "Shop" {class: subject}\n`,
  );
});

it("an adopted D2 file without a final newline is written without one", async () => {
  const { root, page, file } = await adopted('shop:   "Shop" { class: subject }');

  expect((await d2(root, [page])).code).toBe(0);
  expect(await read(root, file)).toBe(
    `# arc42:style begin\n${STYLE}# arc42:style end\nshop: "Shop" {class: subject}`,
  );
});

it("trailing blank lines of the style file or of a style block are no difference", async () => {
  const { root, page } = await unit(
    `${CONTEXT_HEAD}\n${fence(`${STYLE}\n`, 'shop: "Shop" {class: subject}\n')}`,
  );
  await writeFile(path.join(root, "docs/system/diagram-style.d2"), `${STYLE}\n\n`);

  const io = testIo(root);
  await run(["check", "--offline", "--json"], io);
  // oxlint-disable-next-line typescript/no-unsafe-type-assertion -- the shape of the --json report
  const { findings } = JSON.parse(io.out()) as { findings: { rule: string }[] };
  expect(findings.filter(({ rule }) => rule === "CR-STY-09")).toEqual([]);
  expect((await d2(root, [page])).code).toBe(0);
  expect(await read(root, page)).toBe(
    `${CONTEXT_HEAD}\n${fence(STYLE, 'shop: "Shop" {class: subject}\n')}`,
  );
});
