/**
 * A page of the documentation site: its Markdown source, in the form the site generator reads.
 * The sources render on GitHub and stay as they are. `scripts/docs-site.mjs` stages the result.
 */
import { existsSync, statSync } from "node:fs";
import path from "node:path";

import { fromMarkdown } from "mdast-util-from-markdown";
import { gfmFromMarkdown } from "mdast-util-gfm";
import { gfm } from "micromark-extension-gfm";

/** What a list item's content is indented by in Python-Markdown. */
const LIST_INDENT = 4;
/** The nodes that hold blocks of Markdown, HTML blocks among them. */
const CONTAINERS = new Set(["root", "blockquote", "listItem"]);
const VOID_TAGS = new Set(["br", "hr", "img", "input", "link", "meta", "source", "wbr"]);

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

/** The first tag that an HTML block opens and does not close; undefined when there is none. */
function openTag(html) {
  const open = [];
  const tags = html.replaceAll(/<!--.*?-->/gsu, "").matchAll(/<(\/?)([a-z][\w-]*)[^>]*?(\/?)>/giu);
  for (const [, closing, tag, closed] of tags) {
    const name = tag.toLowerCase();
    if (!closing) {
      if (!closed && !VOID_TAGS.has(name)) open.push(name);
    } else if (open.includes(name)) {
      open.length = open.lastIndexOf(name);
    }
  }
  return open[0];
}

/** What the site would show as plain text, because Python-Markdown does not read it as GitHub does. */
function findPlainText(text, nodes, file) {
  const problems = [];
  for (const parent of nodes.filter(({ type }) => CONTAINERS.has(type) || type === "list")) {
    const { offset, line } = parent.position.start;
    const numbered = /^\d+\)/u.exec(text.slice(offset))?.[0];
    if (parent.type === "list" && numbered) {
      const number = numbered.slice(0, -1);
      problems.push(
        `${file}:${line}: a list numbered ${numbered} is plain text on the site; write ${number}.`,
      );
    }
    for (const [index, node] of parent.children.entries()) {
      const next = parent.children[index + 1];
      const tag = node.type === "html" ? openTag(node.value) : undefined;
      if (tag !== undefined && next !== undefined && next.type !== "html") {
        problems.push(
          `${file}:${next.position.start.line}: Markdown inside <${tag}> is plain text on the site`,
        );
      }
    }
  }
  return problems;
}

/** Whether the item, or the last item of the list it ends with, ends with a block after its text. */
function endsWithBlock(item) {
  const last = item.children.at(-1);
  return last?.type === "list" ? endsWithBlock(last.children.at(-1)) : item.children.length > 1;
}

/** Whether Python-Markdown reads a node as part of the one right above it. */
function needsBlankLine(node, previous, parent) {
  if (node.type === "table") return true;
  // The list right after the one-line text of a list item is read as nested.
  if (node.type === "list") {
    const { start, end } = previous.position;
    return parent.type !== "listItem" || start.line !== end.line;
  }
  return node.type === "listItem" && endsWithBlock(previous);
}

/**
 * The edits that write lists and tables the way Python-Markdown reads them. In a quote, where
 * every line starts with `>`, they are problems for the author instead.
 */
function fitBlocks(text, tree, file) {
  const lines = text.split("\n");
  const problems = [];
  /** The spaces to add to each line, and the lines that need a blank line before them. */
  const indents = lines.map(() => 0);
  const separated = new Set();

  const visit = (parent, isQuoted) => {
    for (const [index, node] of (parent.children ?? []).entries()) {
      const { start, end } = node.position;
      const previous = parent.children[index - 1];
      if (
        previous?.position.end.line === start.line - 1 &&
        needsBlankLine(node, previous, parent)
      ) {
        if (isQuoted) {
          problems.push(`${file}:${start.line}: in a quote, put an empty line before this`);
        } else {
          separated.add(start.line);
        }
      }
      if (
        isQuoted &&
        parent.type === "listItem" &&
        index > 0 &&
        start.column - parent.position.start.column !== LIST_INDENT
      ) {
        problems.push(
          `${file}:${start.line}: in a quote, indent what belongs to a list item by four spaces`,
        );
      }
      if (node.type === "listItem" && !isQuoted) {
        const marker = /^(?:[-*+]|\d+[.)]) */u.exec(text.slice(start.offset))[0];
        for (let line = start.line + 1; line <= end.line; line += 1) {
          if (lines[line - 1].trim() !== "") indents[line - 1] += LIST_INDENT - marker.length;
        }
      }
      visit(node, node.type === "blockquote" ? true : isQuoted);
    }
  };
  visit(tree, false);

  let offset = 0;
  const edits = lines.flatMap((line, index) => {
    const start = offset;
    offset += line.length + 1;
    const added = (separated.has(index + 1) ? "\n" : "") + " ".repeat(Math.max(0, indents[index]));
    return added === "" ? [] : [{ start, end: start, text: added }];
  });
  return { edits, problems };
}

/** The text with every edit applied; edits do not overlap. */
function apply(text, edits) {
  let result = text;
  for (const { start, end, text: replacement } of edits.toSorted((a, b) => b.start - a.start)) {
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
  const tree = fromMarkdown(text, {
    extensions: [gfm()],
    mdastExtensions: [gfmFromMarkdown()],
  });
  const nodes = nodesOf(tree);
  const links = checkLinks(text, nodes, file, site);
  const blocks = fitBlocks(text, tree, file);
  const edits = [
    ...links.edits,
    ...blocks.edits,
    ...raiseHeadings(text, nodes),
    ...nameDiagrams(text, nodes),
    ...numberTitle(nodes, file),
  ];
  return {
    text: apply(text, edits),
    problems: [...links.problems, ...blocks.problems, ...findPlainText(text, nodes, file)],
  };
}
