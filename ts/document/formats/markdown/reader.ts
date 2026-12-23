/**
 * The Markdown reader: the mdast tree that Sätteri parses, with GFM tables and front matter.
 * mdast gives every node its position, so headings, tables, fences, HTML comments and front
 * matter need no line counting; an inline anchor is an `html` node and a `{#id}` is a `text`
 * node.
 *
 * Front matter (YAML between `---` lines, TOML between `+++` lines, only at the very start
 * of the page; tool-package.md, Markdown front matter) is a region of its own: the parser
 * takes it out of the page, so it is no heading, no paragraph and no thematic break, and
 * every node after it keeps its source line. Nothing reads its keys.
 */
import type { Code, Nodes, Root, RootContent, Table as MdTable } from "mdast";
import { markdownToMdast } from "satteri";

import type {
  Anchor,
  PageLine,
  PageStructure,
  Region,
  Row,
  SourceBlock,
  Table,
} from "../../page.js";

/** `{#id}` at the end of a heading: the heading's own id, not part of its text. */
const HEADING_ID = /\s*\{#[^}]*\}\s*$/u;
/** The ways to write an explicit anchor: `<a id="x">`, `<a name="x">` and `{#x}`. */
const ANCHORS = [/<a\s+(?:id|name)="([^"]+)"/gu, /\{#([\p{L}\p{N}_:.-]+)\}/gu];
/** A line that holds only an anchor: it names the heading below it. */
const ANCHOR_LINE = /^\s*<a\s[^>]*(?:\/>|>\s*<\/a>)\s*$/u;
const COMMENT = /^\s*<!--([\s\S]*?)-->\s*$/u;
const COMMENT_START = /^\s*<!--/u;
const FENCE = /^\s*(?:```|~~~)/u;
/** The run of fence characters that opens or closes a fence. */
const FENCE_RUN = /(`{3,}|~{3,})/u;
const BRIDGE_BEGIN = /^arc42:d2 begin\s+id=(\S+)/u;
const BRIDGE_END = /^arc42:d2 end\b/u;
/** A comment that fills a line of its own. */
const LINE_COMMENT = /^\s*<!--(.*?)-->\s*$/u;

/** Front matter at the page's very start, from its fence to the same fence on a line of its own. */
const FRONT_MATTER =
  /^\uFEFF?(---|\+\+\+)[ \t]*(?:\r\n|\r|\n)(?:[^]*?(?:\r\n|\r|\n))?\1[ \t]*(?:\r|\n|$)/u;
/** The node types of front matter (mdast names only `yaml`). */
const FRONT_MATTER_NODES = new Set<string>(["yaml", "toml"]);
/** Nodes that hold blocks: an `html` node directly inside one is an HTML block, not inline HTML. */
const BLOCK_CONTAINERS = new Set<string>(["root", "blockquote", "listItem", "footnoteDefinition"]);

/**
 * The mdast tree of a page: CommonMark with GFM and front matter, every other feature of the
 * parser off. The parser also ends YAML at a `...` line, which is no fence here, so it is asked
 * for front matter only where the opening fence is repeated.
 */
function parse(text: string): Root {
  return markdownToMdast(text, { features: { gfm: true, frontmatter: FRONT_MATTER.test(text) } });
}

/** Every node of the tree in document order, with whether it is a block of its container. */
function* walk(node: Nodes, block = true): Generator<[Nodes, boolean]> {
  yield [node, block];
  if ("children" in node) {
    const holdsBlocks = BLOCK_CONTAINERS.has(node.type);
    for (const child of node.children) yield* walk(child, holdsBlocks);
  }
}

/** The lines a node runs over. */
function region(kind: Region["kind"], node: Nodes): Region {
  return {
    kind,
    start: node.position?.start.line ?? 0,
    end: node.position?.end.line ?? 0,
  };
}

class MarkdownPage {
  readonly page: PageStructure = {
    headings: [],
    anchors: [],
    stackedAnchors: [],
    tables: [],
    descriptionItems: [],
    sourceBlocks: [],
    images: [],
    blockMacros: [],
    comments: [],
    links: [],
    crossReferences: [],
    includes: [],
    headerAttributes: new Map(),
    regions: [],
  };
  readonly #text: string;
  /** The page's lines as written; a final empty element is the last newline, not a line. */
  readonly #lines: readonly string[];
  /** Anchors written on lines of their own just above the block being read. */
  #pending: string[] = [];
  /** The id of the `arc42:d2` markers the walk is between. */
  #bridge: string | null = null;

  constructor(text: string) {
    this.#text = text;
    const lines = text.split(/\r\n|\r|\n/u);
    this.#lines = lines.at(-1) === "" ? lines.slice(0, -1) : lines;
  }

  read(): PageStructure {
    for (const block of parse(this.#text).children) {
      if (FRONT_MATTER_NODES.has(block.type)) {
        this.page.regions.push(region("front-matter", block));
      } else {
        for (const [node, isBlock] of walk(block)) this.#visit(node, isBlock);
      }
      this.#trackAnchorLines(block);
    }
    return this.page;
  }

  /**
   * Collect the anchors that name the next heading: lines that hold only an anchor. A
   * line of a paragraph counts, whatever text sits above it; any other block ends them.
   */
  #trackAnchorLines(block: RootContent): void {
    if (block.type !== "paragraph") {
      this.#pending = [];
      return;
    }
    const line = block.position?.start.line ?? 0;
    for (const [index, text] of this.#slice(block, block).split("\n").entries()) {
      if (ANCHOR_LINE.test(text)) {
        this.#pending.push(...anchorsIn(text, line + index).map((anchor) => anchor.id));
      } else {
        this.#pending = [];
      }
    }
  }

  #visit(node: Nodes, isBlock: boolean): void {
    const line = node.position?.start.line ?? 0;
    switch (node.type) {
      case "heading": {
        const own = anchorsIn(this.#slice(node, node), line).map((anchor) => anchor.id);
        const anchors = [...this.#pending, ...own];
        this.page.headings.push({
          level: node.depth,
          text: this.#slice(node.children[0], node.children.at(-1)).replace(HEADING_ID, ""),
          line,
          anchor: anchors[0] ?? null,
          anchors,
          // Markdown renders every anchor line above a heading.
          blockAnchors: [],
          idTitle: null,
          pageTitle: false,
          reftext: null,
        });
        this.#pending = [];
        break;
      }
      case "table":
        this.page.tables.push(this.#table(node));
        break;
      case "code":
        // An indented code block is code too, but no source block: it names no language.
        this.page.regions.push(region("code", node));
        if (FENCE.test(this.#slice(node, node))) {
          this.page.sourceBlocks.push(this.#sourceBlock(node, line));
        }
        break;
      case "html":
        this.#html(node.value, line);
        if (isBlock && COMMENT_START.test(node.value) && region("comment", node).end > line) {
          this.page.regions.push(region("comment", node));
        }
        break;
      case "image":
        this.page.images.push({ target: node.url, line });
        break;
      case "link":
        // `[text](target)` only: an autolink (`<https://…>` or a bare URL) is not a written link.
        if (this.#slice(node, node).startsWith("[")) {
          this.page.links.push({ target: node.url, line });
        }
        break;
      case "text":
        this.page.anchors.push(...anchorsIn(node.value, line));
        break;
      default:
        break;
    }
  }

  /** An HTML comment is a comment; any other HTML may hold an anchor. */
  #html(value: string, line: number): void {
    const comment = COMMENT.exec(value);
    if (comment !== null) {
      this.#comment(comment[1] ?? "", line);
      return;
    }
    this.page.anchors.push(...anchorsIn(value, line));
    // An HTML block may hold a comment line below other HTML: `</details>` above a bridge's end marker.
    for (const [index, text] of value.split("\n").entries()) {
      const own = LINE_COMMENT.exec(text);
      if (own !== null) this.#comment(own[1] ?? "", line + index);
    }
  }

  #comment(text: string, line: number): void {
    const trimmed = text.trim();
    this.page.comments.push({ text: trimmed, line });
    const begin = BRIDGE_BEGIN.exec(trimmed);
    if (begin !== null) this.#bridge = begin[1] ?? null;
    else if (BRIDGE_END.test(trimmed)) this.#bridge = null;
  }

  #sourceBlock(node: Code, line: number): SourceBlock {
    const style = (node.lang ?? "").toLowerCase();
    // An open fence runs to the end of its container; mdast may count the final newline as a line.
    const last = Math.min(node.position?.end.line ?? line, this.#lines.length);
    const opening = FENCE_RUN.exec(this.#lines[line - 1] ?? "")?.[1] ?? "```";
    const closing = (this.#lines[last - 1] ?? "").trim();
    const closed = last > line && closing.startsWith(opening) && new Set(closing).size === 1;
    const content: PageLine[] = [];
    for (let number = line + 1; number <= (closed ? last - 1 : last); number += 1) {
      content.push({ number, text: this.#lines[number - 1] ?? "" });
    }
    return {
      style,
      blockStyle: style,
      id: style === "d2" ? this.#bridge : null,
      line,
      start: line,
      end: last,
      text: node.value,
      content,
      includes: [],
    };
  }

  #table(node: MdTable): Table {
    const [header, ...rows] = node.children.map((row): Row => ({
      cells: row.children.map((cell) => ({
        text: this.#slice(cell.children[0], cell.children.at(-1)).replace(/\\\|/gu, "|").trim(),
        line: cell.position?.start.line ?? 0,
      })),
    }));
    return { header: header ?? { cells: [] }, rows };
  }

  /** The source text from the start of one node to the end of another. */
  #slice(first: Nodes | undefined, last: Nodes | undefined): string {
    const start = first?.position?.start.offset;
    const end = last?.position?.end.offset;
    return start === undefined || end === undefined ? "" : this.#text.slice(start, end);
  }
}

/** The explicit anchors written in a text that starts at `line`. */
export function anchorsIn(text: string, line = 1): Anchor[] {
  return ANCHORS.flatMap((regex) =>
    [...text.matchAll(regex)].map((match) => ({
      id: match[1] ?? "",
      line: line + (text.slice(0, match.index).match(/\n/gu)?.length ?? 0),
    })),
  );
}

/** Read a Markdown page's text into its structure. */
export function readMarkdown(text: string): Promise<PageStructure> {
  return Promise.resolve(new MarkdownPage(text).read());
}
