/**
 * The page outline (docs/architecture.md, *Page outline*): the one structure of a page,
 * built once by `readPage` from the Format's structure and the line scan, alike in both
 * Formats. Sections nest by heading level and each holds its blocks in page order. It is
 * purely structural: it knows no Entry, chapter or Label.
 */
import { isMarkupLine } from "./inline.js";
import { isFieldBlock } from "./lines.js";
import type {
  Format,
  Heading,
  Outline,
  OutlineBlock,
  OutlineSection,
  PageStructure,
  Row,
} from "./page.js";

/** A line of help text that holds a word, not only delimiters. */
const WORD = /[\p{L}\p{N}]/u;

/** The line of a table row: the line of its first cell. */
const rowLine = (row: Row): number => row.cells[0]?.line ?? 0;

/** The last line of the `index`-th row: the line before the next row, else its last cell's. */
function rowEnd(rows: readonly Row[], index: number): number {
  const next = rows[index + 1];
  const cells = rows[index]?.cells ?? [];
  return next === undefined ? Math.max(...cells.map((c) => c.line)) : rowLine(next) - 1;
}

const span = (start: number, end: number): number[] =>
  Array.from({ length: Math.max(0, end - start + 1) }, (_, i) => start + i);

/** What the outline is built from: the Format's structure and the line scan. */
type Source = Pick<
  PageStructure,
  | "headings"
  | "regions"
  | "sourceBlocks"
  | "tables"
  | "includes"
  | "images"
  | "blockMacros"
  | "descriptionItems"
> & {
  readonly format: Format;
  readonly lines: readonly string[];
  readonly content: readonly number[];
  /** The lines the scan reads a field name on (`Name: value`, `Name:: value`). */
  readonly fieldLines: ReadonlySet<number>;
};

interface Building {
  heading: Heading | null;
  level: number;
  start: number;
  end: number;
  sections: Building[];
  blocks: OutlineBlock[];
}

/**
 * The sections of a page, nested by heading level. A section runs from its heading's line
 * to its last non-blank line before the next heading of the same or a higher level, or
 * before the page's end: the one section end.
 */
function sectionsOf(headings: readonly Heading[], lines: readonly string[]): Building {
  const lastNonBlank: number[] = [0];
  for (const [index, text] of lines.entries())
    lastNonBlank.push(text.trim() === "" ? (lastNonBlank[index] ?? 0) : index + 1);
  const endBefore = (limit: number, start: number): number =>
    Math.max(start, lastNonBlank[Math.min(limit, lines.length)] ?? 0);
  const page: Building = {
    heading: null,
    level: 0,
    start: 1,
    end: endBefore(lines.length, 1),
    sections: [],
    blocks: [],
  };
  const open: Building[] = [page];
  for (const [index, heading] of headings.entries()) {
    while ((open.at(-1)?.level ?? 0) >= heading.level) open.pop();
    const next = headings.slice(index + 1).find((other) => other.level <= heading.level);
    const limit = next === undefined ? lines.length : next.line - 1;
    const section: Building = {
      heading,
      level: heading.level,
      start: heading.line,
      end: endBefore(limit, heading.line),
      sections: [],
      blocks: [],
    };
    (open.at(-1) ?? page).sections.push(section);
    open.push(section);
  }
  return page;
}

/** The help paragraphs of a page: the lines of each help block between its first and last. */
function helpBlocks(source: Source): OutlineBlock[] {
  const found: OutlineBlock[] = [];
  for (const { kind, start, end } of source.regions) {
    if (kind !== "help") continue;
    let open: { start: number; end: number; lines: string[] } | null = null;
    for (const line of span(start + 1, end - 1)) {
      const text = (source.lines[line - 1] ?? "").trim();
      if (text === "" || isMarkupLine(text) || !WORD.test(text)) {
        if (open !== null) found.push({ kind: "help", ...open });
        open = null;
      } else if (open === null) {
        open = { start: line, end: line, lines: [text] };
      } else {
        open.end = line;
        open.lines.push(text);
      }
    }
    if (open !== null) found.push({ kind: "help", ...open });
  }
  return found;
}

/** The blocks of a page in page order: rows, fields, paragraphs, help paragraphs, source blocks. */
function blocksOf(source: Source): OutlineBlock[] {
  const blocks = helpBlocks(source);
  const used = new Set<number>(source.headings.map(({ line }) => line));
  for (const region of source.regions)
    for (const line of span(region.start, region.end)) used.add(line);
  for (const block of source.sourceBlocks) {
    for (const line of span(block.start, block.end)) used.add(line);
    blocks.push({ kind: "source", start: block.start, end: block.end, block });
  }
  for (const table of source.tables) {
    const { header, rows } = table;
    for (const cell of header.cells) used.add(cell.line);
    const fieldBlock = isFieldBlock(table);
    for (const [index, row] of rows.entries()) {
      const [start, end] = [rowLine(row), rowEnd(rows, index)];
      for (const line of span(start, end)) used.add(line);
      if (fieldBlock) {
        const [name, ...values] = row.cells.map(({ text }) => text);
        blocks.push({ kind: "field", start, end, name: name ?? "", values, row });
      } else {
        blocks.push({ kind: "row", start, end, table, row });
      }
    }
  }
  // A line that brings something in (an include, an image, a block macro) is a paragraph of its own.
  const content = new Set(source.content);
  const brought = [...source.includes, ...source.images, ...source.blockMacros].map(
    ({ line }) => line,
  );
  for (const line of brought) {
    if (used.has(line) || !content.has(line)) continue;
    used.add(line);
    const text = source.format.lines.proseLine(source.lines[line - 1] ?? "").text;
    blocks.push({ kind: "paragraph", start: line, end: line, lines: [text] });
  }
  const free = (line: number): boolean =>
    content.has(line) && !used.has(line) && !isMarkupLine((source.lines[line - 1] ?? "").trim());
  const terms = new Set(source.descriptionItems.map(({ line }) => line));
  let open: { start: number; end: number; lines: string[] } | null = null;
  const close = (): void => {
    if (open === null) return;
    const [, ...rest] = open.lines;
    const field = terms.has(open.start)
      ? source.format.lines.fieldName(source.lines[open.start - 1] ?? "")
      : null;
    if (field !== null) {
      const values = [field.value, ...rest];
      blocks.push({ kind: "field", ...open, name: field.name, values, row: null });
    } else {
      blocks.push({ kind: "paragraph", ...open });
    }
    open = null;
  };
  for (const line of source.content) {
    if (!free(line)) {
      close();
      continue;
    }
    const prose = source.format.lines.proseLine(source.lines[line - 1] ?? "");
    if (open !== null && !source.fieldLines.has(line) && free(line - 1) && !prose.opens) {
      open.end = line;
      open.lines.push(prose.text);
    } else {
      close();
      open = { start: line, end: line, lines: [prose.text] };
    }
  }
  close();
  return blocks.toSorted((a, b) => a.start - b.start);
}

/** Put each block into the innermost section that holds its first line. */
function place(section: Building, block: OutlineBlock): void {
  const inner = section.sections.find(
    ({ start, end }) => start <= block.start && block.start <= end,
  );
  if (inner === undefined) section.blocks.push(block);
  else place(inner, block);
}

/** The outline of a page. */
export function outlineOf(source: Source): Outline {
  const page = sectionsOf(source.headings, source.lines);
  for (const block of blocksOf(source)) place(page, block);
  return page satisfies OutlineSection;
}

/** The innermost section holding `line`, then its ancestors, innermost first. */
export function sectionsAt(outline: Outline, line: number): OutlineSection[] {
  const found: OutlineSection[] = [outline];
  for (;;) {
    const inner = found[0]?.sections.find(({ start, end }) => start <= line && line <= end);
    if (inner === undefined) return found;
    found.unshift(inner);
  }
}
