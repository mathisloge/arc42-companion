/**
 * Whether a built page of the documentation site shows what GitHub shows for its source.
 *
 * Python-Markdown and GitHub's Markdown differ in more cases than rules can list, and
 * Python-Markdown reports none: what it does not read becomes text of the block above. So both
 * are read as one sequence, every visible character with the blocks it stands in.
 */
import { JSDOM } from "jsdom";

import { parseMarkdown } from "./markdown.mjs";

/** The blocks that are compared, by their element or by their node in the Markdown tree. */
const BLOCKS = new Map([
  ["UL", "ul"],
  ["OL", "ol"],
  ["LI", "li"],
  ["listItem", "li"],
  ["BLOCKQUOTE", "quote"],
  ["blockquote", "quote"],
  ["PRE", "code"],
  ["code", "code"],
  ["TABLE", "table"],
  ["table", "table"],
  ["TR", "row"],
  ["tableRow", "row"],
  ["TH", "cell"],
  ["TD", "cell"],
  ["tableCell", "cell"],
  ...["heading", "H1", "H2", "H3", "H4", "H5", "H6"].map((name) => [name, "heading"]),
]);

/** Reads a tree into its characters. `read` gives a node's block, own text, line and children. */
function charactersOf(root, read) {
  const characters = [];
  const visit = (node, path, count) => {
    const { block, text = "", line, children } = read(node);
    let inner = { path, count };
    if (block !== undefined) {
      count.blocks += 1;
      inner = { path: `${path}/${block}${count.blocks}`, count: { blocks: 0 } };
    }
    for (const character of text.replaceAll(/\s/gu, "")) {
      characters.push({ character, path: inner.path, line });
    }
    for (const child of children) visit(child, inner.path, inner.count);
  };
  visit(root, "", { blocks: 0 });
  return characters;
}

const readSource = (node) => ({
  block: node.type === "list" ? (node.ordered ? "ol" : "ul") : BLOCKS.get(node.type),
  text: node.type === "html" ? node.value.replaceAll(/<!--.*?-->|<[^>]*>/gsu, "") : node.value,
  line: node.position.start.line,
  // A diagram is a picture on the site.
  children: (node.children ?? []).filter(({ type, lang }) => type !== "code" || lang !== "d2"),
});

const readElement = (node) => ({
  block: BLOCKS.get(node.nodeName),
  text: node.nodeName === "#text" ? node.nodeValue : "",
  children: node.childNodes,
});

/** The line of the source from which on the built page differs; undefined when it does not. */
export function firstDifference(text, html) {
  const article = JSDOM.fragment(html).querySelector("article");
  for (const added of article.querySelectorAll(".headerlink, .d2")) added.remove();
  const expected = charactersOf(parseMarkdown(text), readSource);
  const shown = charactersOf(article, readElement);
  const index = Array.from({ length: Math.max(expected.length, shown.length) }).findIndex(
    (_, at) =>
      expected[at]?.character !== shown[at]?.character || expected[at]?.path !== shown[at]?.path,
  );
  return index === -1 ? undefined : ((expected[index] ?? expected.at(-1))?.line ?? 1);
}
