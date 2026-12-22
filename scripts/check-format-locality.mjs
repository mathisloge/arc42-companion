/**
 * CI check: page-format knowledge stays in the Format adapters (docs/architecture/05-building-block-view.md, Page
 * formats; docs/architecture/08-concepts.md, Rules read the domain, not the markup).
 *
 * Fails on a format name (`markdown`, `asciidoc`), a page suffix (`.md`, `.adoc`, also at the
 * end of a file name) or page syntax (`<!--`, `include::`, `xref:`, a code fence, an AsciiDoc
 * block delimiter, anchor, table, block attribute line or heading) in a
 * string, template or regular-expression literal of a `ts/` file outside `ts/document/` and
 * the Antora Site files. Every file is parsed (swc) and only its literals are read, so
 * comments, identifiers and import paths never count; a capitalised name in a message
 * ("in Markdown") is prose, not a format name.
 *
 * Usage: node scripts/check-format-locality.mjs
 * Exit 0 when no literal outside the allowed files names a format, 1 otherwise.
 */
import { readdirSync, readFileSync } from "node:fs";

import { parseSync } from "@swc/core";

const ROOT = new URL("../", import.meta.url);

/** What a literal may not hold outside the allowed files, by kind. */
const KINDS = {
  "format name": /\b(?:markdown|asciidoc)\b/u,
  "page suffix": /\.(?:md|adoc)(?![\w])/u,
  "page syntax": new RegExp(
    [
      /<!--|include::|xref:|```|~~~/u.source,
      // AsciiDoc blocks: a delimiter line, an anchor, a table, a block's attribute line, a heading.
      /^(?:-{4,}|\.{4,}|={4,}|\*{4,}|_{4,})$/u.source,
      // `[[` opens an anchor; `[[\]` or `[[]` in a regular expression is a character class.
      /\[\[(?![\\\]])|\|===/u.source,
      /^\[(?:d2|source|listing|literal)\b/u.source,
      /^=+ \S/u.source,
    ].join("|"),
    "mu",
  ),
};

/**
 * Files that may hold format knowledge, each with the kinds it may hold (all when none are
 * named) and why.
 * @type {{ path: RegExp, kinds?: string[], reason: string }[]}
 */
const ALLOWED = [
  { path: /^ts\/document\//u, reason: "the Format adapters and the page model they read into" },
  {
    path: /^ts\/workspace\/sites\/antora[^/]*\.ts$/u,
    reason: "Antora pages are AsciiDoc: the Antora Site names `.adoc` and writes `xref:`",
  },
  {
    path: /^ts\/labels\//u,
    kinds: ["page suffix"],
    reason: "the bundled help text (`help.md`) is the package's own data, not a page",
  },
];

/** @param {string} a @param {string} b */
const byText = (a, b) => (a < b ? -1 : a > b ? 1 : 0);

/** @param {string} folder The `.ts` files under a folder of the repository, sorted. */
function tsFiles(folder) {
  return readdirSync(new URL(folder, ROOT), { recursive: true, encoding: "utf8" })
    .filter((name) => name.endsWith(".ts"))
    .map((name) => `${folder}${name.replaceAll("\\", "/")}`)
    .toSorted(byText);
}

/** Import and export paths name modules, not formats. */
const MODULE_SOURCES = new Set([
  "ImportDeclaration",
  "ExportNamedDeclaration",
  "ExportAllDeclaration",
]);

/**
 * Every literal text of a parsed module, with the byte offset it starts at: string values,
 * template parts and regular-expression patterns.
 * @param {unknown} node
 * @param {{ text: string, start: number }[]} found
 */
function literals(node, found = []) {
  if (Array.isArray(node)) {
    for (const item of node) literals(item, found);
  } else if (typeof node === "object" && node !== null) {
    const { type, span } = /** @type {{ type?: string, span?: { start: number } }} */ (node);
    const start = span?.start ?? 0;
    if (type === "StringLiteral") found.push({ text: String(Reflect.get(node, "value")), start });
    else if (type === "TemplateElement") {
      found.push({ text: String(Reflect.get(node, "cooked") ?? Reflect.get(node, "raw")), start });
    } else if (type === "RegExpLiteral")
      found.push({ text: String(Reflect.get(node, "pattern")), start });
    for (const [key, value] of Object.entries(node)) {
      if (key === "source" && MODULE_SOURCES.has(type ?? "")) continue;
      literals(value, found);
    }
  }
  return found;
}

/** @param {string} file The problems of one file, each as a report line. */
function problemsOf(file) {
  const allowed = ALLOWED.filter((entry) => entry.path.test(file));
  if (allowed.some((entry) => entry.kinds === undefined)) return [];
  const exempt = new Set(allowed.flatMap((entry) => entry.kinds ?? []));
  // A leading `;` gives the first byte a known offset, however swc counts across parses; a
  // shebang becomes a comment of the same length, so it can follow the `;`.
  const source = `;${readFileSync(new URL(file, ROOT), "utf8").replace(/^#!/u, "//")}`;
  const module = parseSync(source, { syntax: "typescript" });
  const base = module.body[0]?.span.start ?? 1;
  const bytes = Buffer.from(source);
  return literals(module.body).flatMap(({ text, start }) => {
    const kinds = Object.entries(KINDS)
      .filter(([kind, pattern]) => !exempt.has(kind) && pattern.test(text))
      .map(([kind]) => kind);
    if (kinds.length === 0) return [];
    const line = bytes
      .subarray(0, start - base)
      .toString("utf8")
      .split("\n").length;
    return [`${file}:${line}: ${kinds.join(", ")} in ${JSON.stringify(text)}`];
  });
}

const files = tsFiles("ts/");
const problems = files.flatMap(problemsOf);
if (problems.length > 0) {
  for (const problem of problems) console.log(problem);
  console.log(
    `${problems.length} literals name a page format outside the Format adapters; ask the page's Format or the registry (docs/architecture/05-building-block-view.md, Page formats)`,
  );
  process.exit(1);
}
const checked = files.filter((file) => !ALLOWED.some((e) => e.path.test(file) && !e.kinds));
console.log(`format locality: ${checked.length} files outside the Format adapters checked`);
