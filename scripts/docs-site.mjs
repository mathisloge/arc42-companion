/**
 * The documentation site: `mkdocs.yml`, `docs-site/` and the pages of `docs/guide/`,
 * `docs/architecture/` and `docs/adr/`.
 *
 *     stage   copy the pages to .tmp-docs-site/pages/, in the form the site generator reads
 *     build   stage, then build the site into .tmp-docs-site/html/; a broken link, anchor or
 *             diagram fails it
 *     serve   stage, then serve the site on http://localhost:8000; `stage` in a second
 *             terminal shows a change
 *     mike    stage, then run mike with the arguments after `--`, for example
 *             `mike --ref v0.2.0 -- deploy 0.2`; mike builds the site itself
 *     publish build the version that the release in `package.json` stands for, set the version
 *             the root address opens, and push both to the branch `gh-pages` of `origin`.
 *             0.3.0-dev.57 becomes `dev`; 0.2.1 becomes `0.2`, with links to the tag v0.2.1.
 *             The local `gh-pages` is replaced by the remote one first
 *
 * The sources render on GitHub and stay as they are. The staged copies differ in this:
 *
 * - A link to a file that is not on the site leads to GitHub, at the git ref `--ref` (the
 *   release tag of a final version; `develop` when left out). A link without a target fails.
 * - A page whose first heading is `##` (the arc42 chapters) gets it as its title: every
 *   heading moves up one level.
 * - Lists are indented by four spaces and follow a blank line. GitHub reads them either way,
 *   Python-Markdown only so.
 *
 * Usage: node scripts/docs-site.mjs stage|build|serve|mike [--ref <git ref>] [-- <mike arguments>]
 *        node scripts/docs-site.mjs publish
 * Exit 0 when done, 1 on a broken page or a failed build, 2 on a wrong call.
 */
import { execFileSync, spawnSync } from "node:child_process";
import {
  existsSync,
  mkdirSync,
  readdirSync,
  readFileSync,
  rmSync,
  statSync,
  writeFileSync,
} from "node:fs";
import path from "node:path";
import { parseArgs } from "node:util";

import { fromMarkdown } from "mdast-util-from-markdown";
import { gfmFromMarkdown } from "mdast-util-gfm";
import { gfm } from "micromark-extension-gfm";
import { parse } from "yaml";

const ZENSICAL = "zensical==0.1.7";
/** Zensical's fork of mike is not on PyPI. uv checks the wheel against the hash. */
const MIKE =
  "mike @ https://github.com/squidfunk/mike/releases/download/2.2.0%2Bzensical-0.1.2/mike-2.2.0%2Bzensical.0.1.2-py3-none-any.whl#sha256=2a9fe25e6e496272068030d212c0a15fb2d9289d078ed613993e5f9147607c42";
/** Holds back newer releases of what the two depend on; move it with their versions. */
const EXCLUDE_NEWER = "2026-12-22T00:00:00Z";

/** Holds the built versions, one folder each. */
const BRANCH = "refs/heads/gh-pages";
const PAGES = ".tmp-docs-site/pages";
/** The folders of `docs/` that are on the site. */
const FOLDERS = ["guide", "architecture", "adr"];
/** What a list item's content is indented by in Python-Markdown. */
const LIST_INDENT = 4;

/** A node of a Markdown tree and everything below it. */
const nodesOf = (node) => [node, ...(node.children ?? []).flatMap(nodesOf)];

const isRelative = (url) => !/^(?:[a-z][a-z0-9+.-]*:|\/\/|#)/iu.test(url);

/** Where a link leads when its target is not a file of the site; null when it is one. */
function gitHubUrl(target, isImage, { repository, ref }) {
  const isFolder = statSync(target).isDirectory();
  if (!isFolder && FOLDERS.some((folder) => target.startsWith(`docs/${folder}/`))) return null;
  const view = isFolder ? "tree" : isImage ? "raw" : "blob";
  return `${repository}/${view}/${ref}/${encodeURI(target.replace(/\/$/u, ""))}`;
}

/** The edits that point the links of a page to GitHub, and the problems of its links. */
function checkLinks(text, nodes, file, site) {
  const edits = [];
  const problems = [];
  for (const node of nodes) {
    const line = node.position.start.line;
    if (node.type === "html") {
      for (const [, url] of node.value.matchAll(/\s(?:href|src)\s*=\s*["']?([^"'\s>]+)/giu)) {
        if (isRelative(url)) {
          problems.push(`${file}:${line}: ${url} is linked in HTML; write a Markdown link`);
        }
      }
    }
    if (!["link", "image", "definition"].includes(node.type) || !isRelative(node.url)) continue;

    const [linked, ...fragment] = node.url.split("#");
    const target = path.posix.join(path.posix.dirname(file), decodeURI(linked));
    if (target.startsWith("../") || !existsSync(target)) {
      problems.push(`${file}:${line}: ${node.url} does not exist`);
      continue;
    }
    const url = gitHubUrl(target, node.type === "image", site);
    if (url === null) continue;
    const label = node.children?.at(-1)?.position.end.offset ?? node.position.start.offset;
    const marker = text.indexOf(node.type === "definition" ? "]:" : "](", label);
    const start = text.indexOf(node.url, marker);
    if (marker === -1 || start === -1 || start >= node.position.end.offset) {
      problems.push(`${file}:${line}: ${node.url} is written in a form this script cannot rewrite`);
      continue;
    }
    edits.push({ start, end: start + node.url.length, text: [url, ...fragment].join("#") });
  }
  return { edits, problems };
}

/** The edits that raise every heading by one level, on a page that has no title. */
function raiseHeadings(text, nodes) {
  const headings = nodes.filter(({ type }) => type === "heading");
  if (headings.some(({ depth }) => depth === 1)) return [];
  return headings
    .map(({ position }) => position.start.offset)
    .filter((start) => text.startsWith("##", start))
    .map((start) => ({ start, end: start + 1, text: "" }));
}

/** Whether Python-Markdown reads a node as part of the one right above it. */
function needsBlankLine(node, previous, parent) {
  if (node.type === "table") return true;
  // The list right after the one-line text of a list item is read as nested.
  if (node.type === "list") {
    const { start, end } = previous.position;
    return parent.type !== "listItem" || start.line !== end.line;
  }
  return (
    node.type === "listItem" &&
    previous.children.length > 1 &&
    previous.children.at(-1).type === "paragraph"
  );
}

/** The edits that write lists and tables the way Python-Markdown reads them. */
function fitBlocks(text, tree) {
  const lines = text.split("\n");
  /** The spaces to add to each line, and the lines that need a blank line before them. */
  const indents = lines.map(() => 0);
  const separated = new Set();

  const visit = (parent) => {
    if (parent.type === "blockquote") return;
    for (const [index, node] of (parent.children ?? []).entries()) {
      const { start, end } = node.position;
      const previous = parent.children[index - 1];
      if (
        previous?.position.end.line === start.line - 1 &&
        needsBlankLine(node, previous, parent)
      ) {
        separated.add(start.line);
      }
      if (node.type === "listItem") {
        const marker = /^(?:[-*+]|\d+[.)]) */u.exec(text.slice(start.offset))[0];
        for (let line = start.line + 1; line <= end.line; line += 1) {
          if (lines[line - 1].trim() !== "") indents[line - 1] += LIST_INDENT - marker.length;
        }
      }
      visit(node);
    }
  };
  visit(tree);

  let offset = 0;
  return lines.flatMap((line, index) => {
    const start = offset;
    offset += line.length + 1;
    const added = (separated.has(index + 1) ? "\n" : "") + " ".repeat(Math.max(0, indents[index]));
    return added === "" ? [] : [{ start, end: start, text: added }];
  });
}

/** The text with every edit applied; edits do not overlap. */
function apply(text, edits) {
  let result = text;
  for (const { start, end, text: replacement } of edits.toSorted((a, b) => b.start - a.start)) {
    result = result.slice(0, start) + replacement + result.slice(end);
  }
  return result;
}

/** Every file under a folder, relative to it. */
function filesOf(folder) {
  return readdirSync(folder, { recursive: true, withFileTypes: true })
    .filter((entry) => entry.isFile())
    .map((entry) => path.relative(folder, path.join(entry.parentPath, entry.name)));
}

/** Make the staging folder hold exactly these files; a file that is the same is not written. */
function writePages(pages) {
  mkdirSync(PAGES, { recursive: true });
  for (const name of filesOf(PAGES)) if (!pages.has(name)) rmSync(path.join(PAGES, name));
  for (const [name, content] of pages) {
    const file = path.join(PAGES, name);
    if (existsSync(file) && readFileSync(file).equals(content)) continue;
    mkdirSync(path.dirname(file), { recursive: true });
    writeFileSync(file, content);
  }
}

/** Copy the pages into the staging folder; return the problems of their links. */
function stage(ref) {
  const { repo_url: repository } = parse(readFileSync("mkdocs.yml", "utf8"), {
    logLevel: "silent", // MkDocs' own tags (`!!python/name:`, `!ENV`) are read as plain values
  });
  const pages = new Map([
    [".nav.yml", readFileSync("docs-site/nav.yml")],
    ["index.md", readFileSync("docs-site/index.md")],
  ]);
  const problems = [];
  for (const folder of FOLDERS) {
    for (const name of filesOf(`docs/${folder}`)) {
      const file = `docs/${folder}/${name}`;
      const content = readFileSync(file);
      if (!name.endsWith(".md")) {
        pages.set(`${folder}/${name}`, content);
        continue;
      }
      const text = content.toString("utf8");
      const tree = fromMarkdown(text, {
        extensions: [gfm()],
        mdastExtensions: [gfmFromMarkdown()],
      });
      const nodes = nodesOf(tree);
      const links = checkLinks(text, nodes, file, { repository, ref });
      problems.push(...links.problems);
      const edits = [...links.edits, ...raiseHeadings(text, nodes), ...fitBlocks(text, tree)];
      pages.set(`${folder}/${name}`, Buffer.from(apply(text, edits)));
    }
  }
  writePages(pages);
  return problems;
}

/** Run a site tool through uvx, with what `mkdocs.yml` needs: the D2 fence and D2's version. */
function runTool(args) {
  const version = /TARGET_D2_VERSION = "([^"]+)"/u.exec(readFileSync("ts/diagrams/d2.ts", "utf8"));
  if (version === null) throw new Error("ts/diagrams/d2.ts: no TARGET_D2_VERSION");
  const result = spawnSync("uvx", ["--exclude-newer", EXCLUDE_NEWER, ...args], {
    stdio: "inherit",
    env: {
      ...process.env,
      PYTHONPATH: path.resolve("docs-site"),
      PYTHONDONTWRITEBYTECODE: "1",
      DOCS_SITE_D2: `d2lang@${version[1]}`,
    },
  });
  if (result.error) throw result.error;
  return result.status ?? 1;
}

const TOOLS = {
  stage: () => 0,
  build: () => runTool(["--from", ZENSICAL, "zensical", "build", "--clean"]),
  serve: () => runTool(["--from", ZENSICAL, "zensical", "serve"]),
  mike: (args) => runTool(["--from", MIKE, "--with", ZENSICAL, "mike", ...args]),
};

/** Stage the pages, with links to GitHub at the git ref, and run a tool on them. */
function run(command, ref, args) {
  const problems = stage(ref);
  for (const problem of problems) console.error(problem);
  return problems.length > 0 ? 1 : TOOLS[command](args);
}

const git = (...args) =>
  execFileSync("git", args, { encoding: "utf8", stdio: ["ignore", "pipe", "inherit"] });

/** Publish the release in `package.json` as a version of the site. */
function publish() {
  // The first run finds no branch: mike creates it.
  if (git("ls-remote", "origin", BRANCH) !== "") {
    git("fetch", "--quiet", "origin", `+${BRANCH}:${BRANCH}`);
  }
  const { version } = JSON.parse(readFileSync("package.json", "utf8"));
  const minor = /^(\d+\.\d+)\.\d+$/u.exec(version)?.[1];
  const deployed = minor
    ? run("mike", `v${version}`, ["deploy", minor])
    : run("mike", "develop", ["deploy", "dev"]);
  if (deployed !== 0) return deployed;
  const newest = JSON.parse(git("show", `${BRANCH}:versions.json`))
    .map((entry) => entry.version)
    .filter((name) => /^\d/u.test(name))
    .toSorted((a, b) => a.localeCompare(b, "en", { numeric: true }))
    .at(-1);
  const opened = TOOLS.mike(["set-default", newest ?? "dev"]);
  if (opened !== 0) return opened;
  git("push", "--quiet", "origin", BRANCH);
  return 0;
}

function main() {
  const { values, positionals } = parseArgs({
    allowPositionals: true,
    options: { ref: { type: "string" } },
  });
  const [command, ...args] = positionals;
  if (command === "publish" && args.length === 0 && values.ref === undefined) return publish();
  if (!Object.hasOwn(TOOLS, command ?? "") || (command !== "mike" && args.length > 0)) {
    console.error(
      "usage: node scripts/docs-site.mjs stage|build|serve|mike [--ref <git ref>] [-- <mike arguments>]\n" +
        "       node scripts/docs-site.mjs publish",
    );
    return 2;
  }
  return run(command, values.ref ?? "develop", args);
}

process.exitCode = main();
