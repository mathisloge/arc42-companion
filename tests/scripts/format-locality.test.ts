/**
 * CI check `scripts/check-format-locality.mjs` (docs/architecture/08-concepts.md, *Rules read the domain, not the markup*): no
 * format name, page suffix or page syntax in `ts/` outside the Format adapters and the
 * Antora Site. Runs on a sandbox holding a copy of `ts/` and the script.
 */
import { symlink } from "node:fs/promises";
import path from "node:path";

import { expect, it } from "vitest";

import { REPOSITORY, runSandboxed, runScript, sandbox, write } from "./support.js";

const SCRIPT = "check-format-locality.mjs";

/** A sandbox with the script, `ts/` and the repository's `node_modules` (the script parses with swc). */
async function copy(): Promise<string> {
  const root = await sandbox([path.join("scripts", SCRIPT), "ts"]);
  await symlink(path.join(REPOSITORY, "node_modules"), path.join(root, "node_modules"), "dir");
  return root;
}

it("passes on the repository", () => {
  const result = runScript(SCRIPT, []);

  expect(result.out).toMatch(/^format locality: \d+ files outside the Format adapters checked\n$/u);
  expect(result.code).toBe(0);
});

it("fails on a format name in a string", async () => {
  const root = await copy();
  await write(root, "ts/domain/extra.ts", 'export const name = "markdown";\n');

  const result = runSandboxed(root, SCRIPT, []);

  expect(result.out).toContain('ts/domain/extra.ts:1: format name in "markdown"\n');
  expect(result.code).toBe(1);
});

it("fails on a page suffix and on page syntax, at their lines", async () => {
  const root = await copy();
  const text = [
    "export const page = (file: string) => file.endsWith('.adoc');",
    "export const marker = /^<!--x/u;",
    "export const fence = (lang: string) => `\\`\\`\\`${lang}`;",
    'export const nav = "README.md";',
    'export const link = "xref:other.adoc[]";',
    "export const either = /\\.(?:md|adoc)$/u;",
    "",
  ].join("\n");
  await write(root, "ts/report/extra.ts", text);

  const result = runSandboxed(root, SCRIPT, []);

  expect(result.out).toContain('ts/report/extra.ts:1: page suffix in ".adoc"\n');
  expect(result.out).toContain('ts/report/extra.ts:2: page syntax in "^<!--x"\n');
  expect(result.out).toContain('ts/report/extra.ts:3: page syntax in "```"\n');
  expect(result.out).toContain('ts/report/extra.ts:4: page suffix in "README.md"\n');
  expect(result.out).toContain(
    'ts/report/extra.ts:5: page suffix, page syntax in "xref:other.adoc[]"\n',
  );
  expect(result.out).toContain("ts/report/extra.ts:6: page suffix in ");
  expect(result.code).toBe(1);
});

it("fails on AsciiDoc block syntax, at its lines", async () => {
  const root = await copy();
  const text = [
    'export const delimiter = "----";',
    "export const anchor = (id: string) => `[[${id}]]`;",
    'export const table = "|===";',
    "export const block = (id: string) => `[d2,${id}]`;",
    'export const listing = "[source,d2]";',
    'export const title = "== Context and Scope";',
    "",
  ].join("\n");
  await write(root, "ts/commands/extra.ts", text);

  const result = runSandboxed(root, SCRIPT, []);

  expect(result.out).toContain('ts/commands/extra.ts:1: page syntax in "----"\n');
  expect(result.out).toContain('ts/commands/extra.ts:2: page syntax in "[["\n');
  expect(result.out).toContain('ts/commands/extra.ts:3: page syntax in "|==="\n');
  expect(result.out).toContain('ts/commands/extra.ts:4: page syntax in "[d2,"\n');
  expect(result.out).toContain('ts/commands/extra.ts:5: page syntax in "[source,d2]"\n');
  expect(result.out).toContain('ts/commands/extra.ts:6: page syntax in "== Context and Scope"\n');
  expect(result.code).toBe(1);
});

it("lets dashes, brackets and equals signs that are no block syntax pass", async () => {
  const root = await copy();
  const text = [
    'export const rule = "a -- b";',
    'export const list = "[a, [b]]";',
    'export const compare = "a === b";',
    'export const message = "D2 config key layout-engine = elk";',
    "",
  ].join("\n");
  await write(root, "ts/domain/extra.ts", text);

  const result = runSandboxed(root, SCRIPT, []);

  expect(result.out).not.toContain("ts/domain/extra.ts");
  expect(result.code).toBe(0);
});

it("ignores comments, import paths and capitalised prose", async () => {
  const root = await copy();
  const text = [
    "/** Reads a ```d2 fence, an `include::` line and `<!-- x -->` in a README.md (markdown). */",
    'import { formatOf } from "../document/index.js";',
    "// asciidoc: xref:a.adoc[]",
    'export const message = "presentation markup in Markdown";',
    "export const known = formatOf;",
    "",
  ].join("\n");
  await write(root, "ts/domain/extra.ts", text);

  const result = runSandboxed(root, SCRIPT, []);

  expect(result.out).not.toContain("ts/domain/extra.ts");
  expect(result.code).toBe(0);
});

it("allows the Format adapters and the Antora Site", async () => {
  const root = await copy();
  await write(root, "ts/document/formats/extra.ts", 'export const name = "asciidoc";\n');
  await write(root, "ts/workspace/sites/antora-extra.ts", 'export const x = "xref:a.adoc[]";\n');

  const result = runSandboxed(root, SCRIPT, []);

  expect(result.code).toBe(0);
});
