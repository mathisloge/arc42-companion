/**
 * `scripts/docs-site.mjs stage`: the pages of the documentation site, copied to
 * `.tmp-docs-site/pages/` in the form the site generator reads. The cases stage a small
 * repository; building the real site needs the network and is a CI job of its own.
 */
import { existsSync } from "node:fs";
import { chmod, readFile, rm } from "node:fs/promises";
import path from "node:path";

import { beforeEach, expect, it } from "vitest";

import { emptySandbox, runScript, write, type Outcome } from "./support.js";

const GITHUB = "https://github.com/owner/repo";

let root = "";

function stage(...args: string[]): Outcome {
  return runScript("docs-site.mjs", ["stage", ...args], { cwd: root });
}

/** A staged page. */
function staged(page: string): Promise<string> {
  return readFile(path.join(root, ".tmp-docs-site", "pages", page), "utf8");
}

beforeEach(async () => {
  root = await emptySandbox();
  await write(root, "mkdocs.yml", `repo_url: ${GITHUB}\n`);
  await write(root, "docs-site/nav.yml", "nav: []\n");
  await write(root, "docs-site/index.md", "# Start\n");
  await write(root, "docs/guide/index.md", "# Guide\n");
  await write(root, "docs/architecture/README.md", "# Architecture\n");
  await write(root, "docs/adr/0001-first.md", "# First\n");
  await write(root, "ts/x.ts", "");
});

it("points a link that leaves the site to develop on GitHub", async () => {
  await write(root, "docs/architecture/05.md", "# Five\n\nSee [x](../../ts/x.ts).\n");

  const result = stage();

  expect(result.err).toBe("");
  expect(result.code).toBe(0);
  expect(await staged("architecture/05.md")).toBe(
    `# Five\n\nSee [x](${GITHUB}/blob/develop/ts/x.ts).\n`,
  );
});

it("points it to the tag of a final version, and keeps the anchor", async () => {
  await write(root, "GLOSSARY.md", "# Glossary\n");
  await write(root, "docs/adr/0002.md", '# Two\n\n[Term](../../GLOSSARY.md#term-unit "Unit")\n');

  stage("--ref", "v0.2.0");

  expect(await staged("adr/0002.md")).toBe(
    `# Two\n\n[Term](${GITHUB}/blob/v0.2.0/GLOSSARY.md#term-unit "Unit")\n`,
  );
});

it("keeps a link inside the site, its anchor and an absolute link", async () => {
  const page =
    "# Two\n\n[a](../architecture/README.md#goals) [b](0001-first.md) [c](#two) [d](https://arc42.org/x)\n";
  await write(root, "docs/adr/0002.md", page);

  stage();

  expect(await staged("adr/0002.md")).toBe(page);
});

it("points a folder to its tree on GitHub, also one inside the site", async () => {
  await write(root, "docs/guide/faq.md", "# FAQ\n\n[code](../../ts/) and [ADRs](../adr/)\n");

  stage();

  expect(await staged("guide/faq.md")).toBe(
    `# FAQ\n\n[code](${GITHUB}/tree/develop/ts) and [ADRs](${GITHUB}/tree/develop/docs/adr)\n`,
  );
});

it("points an image outside the site to its raw file, and rewrites a link definition", async () => {
  await write(root, "logo.png", "");
  await write(
    root,
    "docs/guide/faq.md",
    "# FAQ\n\n![Logo](../../logo.png) [x]\n\n[x]: ../../ts/x.ts\n",
  );

  stage();

  expect(await staged("guide/faq.md")).toBe(
    `# FAQ\n\n![Logo](${GITHUB}/raw/develop/logo.png) [x]\n\n[x]: ${GITHUB}/blob/develop/ts/x.ts\n`,
  );
});

it("fails on every link whose target does not exist, naming page and line", async () => {
  await write(
    root,
    "docs/guide/faq.md",
    "# FAQ\n\n[a](../../ts/gone.ts)\n[b](gone.md#x)\n[c](100%.md)\n",
  );
  await write(root, "docs/adr/0002.md", "# Two\n\n[c](../../../outside.md)\n");

  const result = stage();

  expect(result.err).toBe(
    [
      "docs/guide/faq.md:3: ../../ts/gone.ts does not exist",
      "docs/guide/faq.md:4: gone.md#x does not exist",
      "docs/guide/faq.md:5: 100%.md is not a valid URL; write % as %25",
      "docs/adr/0002.md:3: ../../../outside.md does not exist",
      "",
    ].join("\n"),
  );
  expect(result.code).toBe(1);
});

it("fails on a relative link in HTML, which the site generator does not follow", async () => {
  await write(root, "docs/guide/faq.md", '# FAQ\n\nSee <a href="index.md">this</a>.\n');

  const result = stage();

  expect(result.err).toBe(
    "docs/guide/faq.md:3: index.md is linked in HTML; write a Markdown link\n",
  );
  expect(result.code).toBe(1);
});

it("leaves fenced and inline code as it is", async () => {
  const page =
    "# FAQ\n\n`[x](../../ts/gone.ts)`\n\n```md\n## Heading\n[x](../../ts/gone.ts)\ntext\n- a\n  - b\n```\n";
  await write(root, "docs/guide/faq.md", page);

  const result = stage();

  expect(result.err).toBe("");
  expect(await staged("guide/faq.md")).toBe(page);
});

it("raises every heading by one level on a page without a title", async () => {
  await write(
    root,
    "docs/architecture/05.md",
    '<a id="section-five"></a>\n## Five\n\n### Part\n\n```sh\n## no heading\n```\n',
  );

  stage();

  expect(await staged("architecture/05.md")).toBe(
    '<a id="section-five"></a>\n\n# Five\n\n## Part\n\n```sh\n## no heading\n```\n',
  );
});

it("writes lists the way Python-Markdown reads them: four spaces deep, after a blank line", async () => {
  await write(
    root,
    "docs/guide/faq.md",
    [
      "# FAQ",
      "",
      "Why:",
      "- one",
      "  - two [x](../../ts/x.ts)",
      "",
      "    ```sh",
      "    run",
      "    ```",
      "1. three",
      "   goes on",
      "   - four",
      "",
    ].join("\n"),
  );

  stage();

  expect(await staged("guide/faq.md")).toBe(
    [
      "# FAQ",
      "",
      "Why:",
      "",
      "- one",
      "",
      `    - two [x](${GITHUB}/blob/develop/ts/x.ts)`,
      "",
      "        ```sh",
      "        run",
      "        ```",
      "",
      "1. three",
      "    goes on",
      "    - four",
      "",
    ].join("\n"),
  );
});

it("puts a blank line before a list item that follows a later paragraph of the item above", async () => {
  await write(root, "docs/guide/faq.md", "# FAQ\n\n- one\n\n  more\n- two\n- three\n");

  stage();

  expect(await staged("guide/faq.md")).toBe("# FAQ\n\n- one\n\n    more\n\n- two\n\n- three\n");
});

it("puts a blank line before a list item that follows code or a table in the item above", async () => {
  await write(
    root,
    "docs/guide/faq.md",
    [
      "# FAQ",
      "",
      "- a",
      "- b",
      "",
      "  ```sh",
      "  run",
      "  ```",
      "- c",
      "",
      "  | x |",
      "  |---|",
      "  | 1 |",
      "- d",
      "  - e",
      "",
      "    ```sh",
      "    run",
      "    ```",
      "- f",
      "",
    ].join("\n"),
  );

  stage();

  expect(await staged("guide/faq.md")).toBe(
    [
      "# FAQ",
      "",
      "- a",
      "",
      "- b",
      "",
      "    ```sh",
      "    run",
      "    ```",
      "",
      "- c",
      "",
      "    | x |",
      "    |---|",
      "    | 1 |",
      "",
      "- d",
      "",
      "    - e",
      "",
      "        ```sh",
      "        run",
      "        ```",
      "",
      "- f",
      "",
    ].join("\n"),
  );
});

it("puts every block of a list on its own as soon as one blank line is in it", async () => {
  await write(
    root,
    "docs/guide/faq.md",
    "# FAQ\n\n1. a\n\n   b\n   - c\n   - d\n\nText\n\n- a\n  - b\n\n    more\n  - c\n- d\n  > e\n",
  );

  stage();

  expect(await staged("guide/faq.md")).toBe(
    "# FAQ\n\n1. a\n\n    b\n\n    - c\n\n    - d\n\nText\n\n- a\n\n    - b\n\n        more\n\n    - c\n\n- d\n\n    > e\n",
  );
});

it("keeps the rows of a table together", async () => {
  const page = "# FAQ\n\n| x |\n|---|\n| 1 |\n| 2 |\n| 3 |\n";
  await write(root, "docs/guide/faq.md", page);

  stage();

  expect(await staged("guide/faq.md")).toBe(page);
});

/** Build with a stand-in for `uv`: the site generator's pages are given, as the pinned one writes them. */
async function build(faq: string, html: string): Promise<Outcome> {
  const bin = await emptySandbox();
  await write(bin, "uv", "#!/bin/sh\n");
  await chmod(path.join(bin, "uv"), 0o755);
  await write(root, "ts/diagrams/d2.ts", 'const TARGET_D2_VERSION = "0.0.0";\n');
  await write(root, "docs/guide/faq.md", faq);
  const pages = {
    "guide/index.html": "<h1>Guide</h1>",
    "architecture/index.html": "<h1>Architecture</h1>",
    "adr/0001-first/index.html": "<h1>First</h1>",
    "guide/faq/index.html": html,
  };
  for (const [name, body] of Object.entries(pages)) {
    await write(root, `.tmp-docs-site/html/${name}`, `<body><article>${body}</article></body>`);
  }
  return runScript("docs-site.mjs", ["build"], {
    cwd: root,
    env: { ...process.env, PATH: `${bin}${path.delimiter}${process.env["PATH"] ?? ""}` },
  });
}

it.each([
  ["a list numbered 1)", 3, "1) one\n2) two\n", "<p>1) one\n2) two</p>"],
  ["a footnote", 3, "Text[^1].\n\n[^1]: Note.\n", '<p>Text<a href="Note.">^1</a>.</p>'],
  [
    "Markdown inside <details>",
    7,
    "<details>\n\n<summary>More</summary>\n\n- a\n- b\n\n</details>\n",
    "<details>\n\n<summary>More</summary>\n\n- a\n- b\n\n</details>",
  ],
  [
    "a nested list that a quote makes flat",
    4,
    "> - a\n>   - b\n",
    "<blockquote>\n<ul>\n<li>a</li>\n<li>b</li>\n</ul>\n</blockquote>",
  ],
  [
    "a table that lost a row",
    6,
    "| x |\n|---|\n| 1 |\n| 2 |\n",
    "<table><thead><tr><th>x</th></tr></thead><tbody><tr><td>1</td></tr></tbody></table>\n<p>| 2 |</p>",
  ],
])("fails when the site does not show %s as GitHub does", async (_, line, faq, html) => {
  const result = await build(`# FAQ\n\n${faq}`, `<h1>FAQ</h1>\n${html}`);

  expect(result.err).toBe(
    `docs/guide/faq.md:${line}: the site does not show this as GitHub does; ` +
      "put empty lines around it or write it in a simpler form\n",
  );
  expect(result.code).toBe(1);
});

it("builds a page that the site shows as GitHub does, apart from what the site adds", async () => {
  const result = await build(
    '# FAQ\n\n<a id="x"></a>\n## A & `b`\n\n- [x] a\n  - b **c**\n\n```sh\nrun\n```\n\n```d2\na -> b\n```\n\n<!-- note -->\n| x |\n|---|\n| <kbd>1</kbd> |\n',
    '<h1>FAQ</h1><p><a id="x"></a></p><h2>A &amp; <code>b</code><a class="headerlink">&para;</a></h2><ul class="task-list"><li><input type="checkbox" checked> a<ul><li>b <strong>c</strong></li></ul></li></ul><div class="highlight"><pre><span></span><code><span>run</span>\n</code></pre></div><div class="d2"><svg><text>a</text></svg><button>Show</button></div><!-- note --><table><thead><tr><th>x</th></tr></thead><tbody><tr><td><kbd>1</kbd></td></tr></tbody></table>',
  );

  expect(result.err).toBe("");
  expect(result.code).toBe(0);
});

it("names an arc42 chapter with its number, for the navigation", async () => {
  await write(root, "docs/architecture/05-blocks.md", "## The `block` view\n\n### Part\n");

  stage();

  expect(await staged("architecture/05-blocks.md")).toBe(
    '---\ntitle: "5. The block view"\n---\n\n# The `block` view\n\n## Part\n',
  );
});

it("names a diagram after the heading it stands under", async () => {
  await write(
    root,
    "docs/architecture/06.md",
    '# Runtime\n\n## A "quick" check\n\nText.\n\n```d2\na -> b\n```\n\n```sh\nrun\n```\n',
  );

  stage();

  expect(await staged("architecture/06.md")).toBe(
    '# Runtime\n\n## A "quick" check\n\nText.\n\n```d2 title="A \'quick\' check"\na -> b\n```\n\n```sh\nrun\n```\n',
  );
});

it("puts the navigation and the start page beside the pages, and drops what an earlier run left", async () => {
  await write(root, "docs/guide/old.md", "# Old\n");
  stage();
  await rm(path.join(root, "docs/guide/old.md"));

  stage();

  expect(await staged(".nav.yml")).toBe("nav: []\n");
  expect(await staged("index.md")).toBe("# Start\n");
  expect(existsSync(path.join(root, ".tmp-docs-site/pages/guide/old.md"))).toBe(false);
});

it("names its commands when it is called with another one", () => {
  const result = runScript("docs-site.mjs", ["deploy"], { cwd: root });

  expect(result.err).toContain("usage: node scripts/docs-site.mjs stage|build|serve|mike");
  expect(result.code).toBe(2);
});
