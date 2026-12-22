/**
 * A page of the documentation site: its Markdown source, in the form the site generator reads.
 * The sources render on GitHub and stay as they are. `scripts/docs-site.mjs` stages the result.
 */
import { existsSync, statSync } from "node:fs";
import path from "node:path";

import { parseMarkdown } from "./markdown.mjs";

/** What a list item's content is indented by in Python-Markdown. */
const LIST_INDENT = 4;
/** The nodes that hold blocks of Markdown and that staging may put blank lines into. */
const CONTAINERS = new Set(["root", "list", "listItem"]);

/** A node of a Markdown tree and everything below it. */
const nodesOf = (node) => [node, ...(node.children ?? []).flatMap(nodesOf)];

/** The words of a heading, without its markup. */
const wordsOf = (heading) =>
  nodesOf(heading)
    .filter(({ type }) => type === "text" || type === "inlineCode")
    .map(({ value }) => value)
    .join("");

const isRelative = (url) => !/^(?:[a-z][a-z0-9+.-]*:|\/\/|#)/iu.test(url);

/** Where a link leads when its target is not a file of the site; null when it is one. */
function gitHubUrl(target, isImage, { folders, repository, ref }) {
  const isFolder = statSync(target).isDirectory();
  if (!isFolder && folders.some((folder) => target.startsWith(folder))) return null;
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
    let target;
    try {
      target = path.posix.join(path.posix.dirname(file), decodeURI(linked));
    } catch {
      problems.push(`${file}:${line}: ${node.url} is not a valid URL; write % as %25`);
      continue;
    }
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

/** The edit that names an arc42 chapter in the navigation, with the number its file name has. */
function numberTitle(nodes, file) {
  const number = /\/architecture\/0*(\d+)-[^/]*$/u.exec(file)?.[1];
  const heading = nodes.find(({ type }) => type === "heading");
  if (number === undefined || heading === undefined) return [];
  const title = JSON.stringify(`${number}. ${wordsOf(heading)}`);
  return [{ start: 0, end: 0, text: `---\ntitle: ${title}\n---\n\n` }];
}

/** The edits that name each diagram after the heading it stands under (d2_fence.py). */
function nameDiagrams(text, nodes) {
  const edits = [];
  let heading;
  for (const node of nodes) {
    if (node.type === "heading") heading = node;
    if (node.type !== "code" || node.lang !== "d2" || heading === undefined) continue;
    const start = text.indexOf("d2", node.position.start.offset) + "d2".length;
    const name = wordsOf(heading).replaceAll('"', "'");
    edits.push({ start, end: start, text: ` title="${name}"` });
  }
  return edits;
}

const isBlank = (line) => line.trim() === "";

/** Whether a list holds only text and lists that hold only text. */
const isPlainList = (list) =>
  list.children.every(
    ({ children: [text, nested, ...others] }) =>
      text?.type === "paragraph" &&
      (nested === undefined || (nested.type === "list" && isPlainList(nested))) &&
      others.length === 0,
  );

/**
 * The edits that write lists and other blocks the way Python-Markdown reads them. Every block
 * follows a blank line, except in a list of plain text without any. A list with one blank line
 * needs all of them: Python-Markdown reads a line without one as part of the block above.
 * It differs in rarer cases too, and in quotes nothing is corrected: `compare.mjs` finds those.
 */
function fitBlocks(text, tree) {
  const lines = text.split("\n");
  /** The spaces to add to each line, and the lines that need a blank line before them. */
  const indents = lines.map(() => 0);
  const separated = new Set();

  const isTight = (node) =>
    node.type === "list" &&
    isPlainList(node) &&
    !lines.slice(node.position.start.line - 1, node.position.end.line).some(isBlank);

  const visit = (parent, isInTightList) => {
    if (!CONTAINERS.has(parent.type)) return;
    for (const [index, node] of parent.children.entries()) {
      const { start, end } = node.position;
      if (index > 0 && !isInTightList && !isBlank(lines[start.line - 2])) separated.add(start.line);
      if (node.type === "listItem") {
        const marker = /^(?:[-*+]|\d+[.)]) */u.exec(text.slice(start.offset))[0];
        for (let line = start.line + 1; line <= end.line; line += 1) {
          if (!isBlank(lines[line - 1])) indents[line - 1] += LIST_INDENT - marker.length;
        }
      }
      // The outermost list decides for the lists in it.
      visit(node, parent.type === "root" ? isTight(node) : isInTightList);
    }
  };
  visit(tree, false);

  let offset = 0;
  return lines.flatMap((line, index) => {
    const start = offset;
    offset += line.length + 1;
    const added = (separated.has(index + 1) ? "\n" : "") + " ".repeat(Math.max(0, indents[index]));
    return added === "" ? [] : [{ start, end: start, text: added }];
  });
}

/**
 * The text with every edit applied; edits do not overlap. What one inserts at the start of a
 * replaced part goes before the replacement.
 */
function apply(text, edits) {
  let result = text;
  for (const { start, end, text: replacement } of edits.toSorted(
    (a, b) => b.start - a.start || b.end - a.end,
  )) {
    result = result.slice(0, start) + replacement + result.slice(end);
  }
  return result;
}

/**
 * The staged text of a page, and what is wrong with the page, each problem with file and line.
 * `file` is its path in the repository. The site is the `folders` whose files are on it, and
 * the `repository` and git `ref` that every other link leads to.
 */
export function fitPage(text, file, site) {
  const tree = parseMarkdown(text);
  const nodes = nodesOf(tree);
  const links = checkLinks(text, nodes, file, site);
  const edits = [
    ...links.edits,
    ...fitBlocks(text, tree),
    ...raiseHeadings(text, nodes),
    ...nameDiagrams(text, nodes),
    ...numberTitle(nodes, file),
  ];
  return { text: apply(text, edits), problems: links.problems };
}
