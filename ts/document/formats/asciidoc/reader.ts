import { load, NullLogger } from "@asciidoctor/core";

import type {
  DescriptionItem,
  Heading,
  PageLine,
  PageStructure,
  Row,
  SourceBlock,
  Table,
} from "../../page.js";
import { leadingAnchors } from "./anchors.js";
import { headerAttributes, includeTarget, regionsOf, scanLines } from "./raw-lines.js";

/** A block attribute line, `[d2,id]`; not a block anchor (`[[id]]`). */
const ATTRIBUTE_LINE = /^\[(?!\[)[^\]]*\]$/u;
/** The opening delimiter of a listing, literal or pass block, or a fence (its language left out). */
const DELIMITER = /^(-{4,}|\.{4,}|\+{4,}|`{3})/u;
/** Block titles between a block's attribute line and its delimiter, at most. */
const TITLE_LINES = 3;

/** The part of an Asciidoctor.js block this reader uses. */
interface Block {
  getContext(): string;
  getLineNumber(): number | undefined;
  getLevel(): number | null;
  getAttributes(): Record<string, unknown>;
  /** The id written for the block (a block anchor, or an inline anchor ending a section title); none with `sectids` off. */
  getId(): string | null | undefined;
  getBlocks(): Block[];
  getItems(): [Block[], Block | null][];
  getText(): string | null;
  /** A title as Asciidoctor converts it. */
  getTitle(): string | null;
  /** Listing, literal and pass blocks: the lines between the delimiters. */
  getSource(): string;
  /** Table only: the rows of the head, the body and the foot. */
  rows: Record<"head" | "body" | "foot", Block[][]>;
  /** Cell only: the text as written. */
  source(): string;
  /** Asciidoctor's own copy of a text before substitution: a title, a list item's text. */
  readonly rawTitle?: string | null;
  readonly _text?: string | null;
}

type Document = Block & { getHeader(): Block | null };

/** An `ifdef::`, `ifndef::`, `ifeval::` or `endif::` line, in the block or the one-line form. */
const CONDITIONAL = /^(?:ifdef|ifndef|ifeval|endif)::\S*\[.*\][ \t]*$/gmu;

async function parse(text: string): Promise<Document> {
  // The check reads a page as written, whatever attributes a build sets, so no
  // conditional is evaluated: each directive line becomes a comment line. Asciidoctor.js
  // 4.3.0 counts a paragraph, a section title or a list item one line too far when an
  // `endif::[]` follows it directly, and a comment keeps every other line number.
  // `secure`: no file is read, so an `include::` stays a link at its own line.
  // `sectids` off: a section id is one the author wrote.
  const options = {
    sourcemap: true,
    safe: "secure",
    // Unset hard, so a page header's `:sectids:` cannot set it again.
    attributes: { "sectids!": "" },
    logger: new NullLogger(),
  };
  // oxlint-disable-next-line typescript/no-unsafe-type-assertion -- `Document` is the part of Asciidoctor.js's own type this reader uses
  return (await load(text.replace(CONDITIONAL, "//"), options)) as unknown as Document;
}

/** The blocks directly below a block; a description list keeps term and description pairs. */
function children(block: Block): Block[] {
  switch (block.getContext()) {
    case "dlist":
      return block
        .getItems()
        .flatMap(([terms, description]) =>
          description === null ? terms : [...terms, description],
        );
    case "table":
      return [];
    default:
      return block.getBlocks();
  }
}

/** Every block of the tree, in document order. */
function* walk(block: Block): Generator<Block> {
  yield block;
  for (const child of children(block)) yield* walk(child);
}

/**
 * A heading with its aliases, the inline anchors at the start of its title, which are not
 * part of its text; `readAsciidoc` puts the block anchors from the line scan before them.
 */
function heading(block: Block, pageTitle = false): Heading {
  const title = leadingAnchors(block.rawTitle ?? "");
  return {
    level: (block.getLevel() ?? 0) + 1,
    text: title.text,
    line: block.getLineNumber() ?? 0,
    anchor: null,
    anchors: title.ids,
    blockAnchors: [],
    // A section whose id is written gets no generated id; any other title's is made from
    // its converted title. A page title's counts only where a page includes this one.
    idTitle: (block.getId() ?? null) !== null ? null : block.getTitle(),
    pageTitle,
    reftext:
      typeof block.getAttributes()["reftext"] === "string"
        ? String(block.getAttributes()["reftext"])
        : null,
  };
}

function row(cells: Block[]): Row {
  return { cells: cells.map((cell) => ({ text: cell.source(), line: cell.getLineNumber() ?? 0 })) };
}

/** The table, with its first row as the header, as the check reads it. */
function table(block: Block): Table | null {
  const [header, ...rows] = [...block.rows.head, ...block.rows.body, ...block.rows.foot].map(row);
  return header === undefined ? null : { header, rows };
}

/**
 * The attribute line above a block's opening delimiter (`[d2,id]`), over at most
 * `TITLE_LINES` block titles (`.Title`); the delimiter's own line when there is none.
 */
function startOf(lines: readonly string[], opening: number): number {
  let line = opening - 1;
  while (line >= opening - TITLE_LINES && (lines[line - 1] ?? "").trim().startsWith(".")) line -= 1;
  return ATTRIBUTE_LINE.test((lines[line - 1] ?? "").trim()) ? line : opening;
}

/**
 * The content lines of the block that starts at `line` and its last line. A delimited
 * block runs to the same delimiter, or to the page's last line when left open; a block
 * without delimiters (`[source]` over a paragraph) is the `count` lines from `line`.
 */
function bodyOf(
  lines: readonly string[],
  line: number,
  count: number,
): { first: number; last: number; end: number } {
  const delimiter = DELIMITER.exec((lines[line - 1] ?? "").trim())?.[1];
  if (delimiter === undefined)
    return { first: line, last: line + count - 1, end: line + count - 1 };
  const pageEnd = lines.at(-1) === "" ? lines.length - 1 : lines.length;
  for (let end = line + 1; end <= pageEnd; end += 1) {
    if ((lines[end - 1] ?? "").trim() === delimiter) return { first: line + 1, last: end - 1, end };
  }
  return { first: line + 1, last: pageEnd, end: pageEnd };
}

function sourceBlock(block: Block, lines: readonly string[]): SourceBlock {
  const attributes = block.getAttributes();
  const style = typeof attributes["style"] === "string" ? attributes["style"].toLowerCase() : "";
  const language = typeof attributes["language"] === "string" ? attributes["language"] : "";
  const first = attributes["1"];
  const second = attributes["2"];
  const line = block.getLineNumber() ?? 0;
  const source = block.getSource();
  const body = bodyOf(lines, line, source === "" ? 0 : source.split("\n").length);
  const content: PageLine[] = [];
  for (let number = body.first; number <= body.last; number += 1) {
    content.push({ number, text: lines[number - 1] ?? "" });
  }
  const end = Math.max(body.end, line);
  return {
    style: style === "source" ? language.toLowerCase() : "1" in attributes ? style : "",
    blockStyle: typeof first === "string" ? first.trim().toLowerCase() : "",
    id: style === "d2" && typeof second === "string" && second !== "" ? second : null,
    line,
    start: startOf(lines, line),
    end,
    text: source,
    content,
    includes: content.flatMap(({ number, text }) => {
      const target = includeTarget(text);
      return target === null ? [] : [{ line: number, target, resolvable: !target.includes("{") }];
    }),
  };
}

function descriptionItems(block: Block): DescriptionItem[] {
  return block.getItems().flatMap(([terms]) =>
    terms.map((term) => ({
      // oxlint-disable-next-line eslint/no-underscore-dangle -- Asciidoctor.js keeps the raw term only here
      term: term._text ?? term.getText() ?? "",
      line: term.getLineNumber() ?? 0,
    })),
  );
}

/** Read an AsciiDoc page's text into its structure. */
export async function readAsciidoc(text: string): Promise<PageStructure> {
  const document = await parse(text);
  const lines = text.split(/\r\n|\r|\n/u);
  const page: PageStructure = {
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
    headerAttributes: headerAttributes(lines),
    regions: regionsOf(lines),
  };
  const title = document.getHeader();
  if (title !== null) page.headings.push(heading(title, true));
  for (const block of walk(document)) {
    switch (block.getContext()) {
      case "section":
      case "floating_title":
        page.headings.push(heading(block));
        break;
      case "table": {
        const found = table(block);
        if (found !== null) page.tables.push(found);
        break;
      }
      case "dlist":
        page.descriptionItems.push(...descriptionItems(block));
        break;
      case "listing":
      case "literal":
      case "pass":
        page.sourceBlocks.push(sourceBlock(block, lines));
        break;
      default:
        break;
    }
  }
  const headingLines = new Set(page.headings.map((h) => h.line));
  // Literal paragraphs (indented lines) as Asciidoctor parsed them: their text is shown as written.
  const literal = new Set(
    [...walk(document)].flatMap((block) => {
      const start = block.getLineNumber();
      if (block.getContext() !== "literal" || start === undefined) return [];
      const count = block.getSource().split("\n").length;
      return Array.from({ length: count }, (_, index) => start + index);
    }),
  );
  const scan = scanLines(lines, headingLines, page.regions, literal);
  page.anchors = scan.anchors;
  page.comments = scan.comments;
  page.links = scan.links;
  page.crossReferences = scan.crossReferences;
  page.stackedAnchors = scan.stackedAnchors;
  page.includes = scan.includes;
  page.images = scan.images;
  page.blockMacros = scan.blockMacros;
  for (const h of page.headings) {
    h.blockAnchors = scan.blockAnchors.get(h.line) ?? [];
    h.anchors = [...h.blockAnchors.map(({ id }) => id), ...h.anchors];
    h.anchor = h.anchors[0] ?? null;
  }
  return page;
}
