/**
 * The page outline: the one structure of a page, built once by `readPage` from the Format's
 * structure and the line scan, alike in both Formats. Sections nest by heading level and each
 * holds its blocks in page order. It is purely structural: it knows no Entry, chapter or Label
 * (`domain` decorates it), nor which source block is a diagram (`diagrams` does).
 */
import { isMarkupLine } from "./inline.js";
import { isFieldBlock } from "./lines.js";
import type {
  Brought,
  FieldName,
  Format,
  Heading,
  Outline,
  OutlineBlock,
  PageStructure,
  Row,
  Section,
} from "./page.js";

/** A line of help text that holds a word, not only delimiters. */
const WORD = /[\p{L}\p{N}]/u;

/** What separates the fields of one field line. */
const FIELD_SEPARATOR = /\s+·\s+/u;

/** The line of a table row: the line of its first cell. */
export const rowLine = (row: Row): number => row.cells[0]?.line ?? 0;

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
  /** The field names the scan reads on content lines (`Name: value`, `Name:: value`). */
  readonly fields: readonly FieldName[];
};

interface Building {
  heading: Heading | null;
  level: number;
  start: number;
  end: number;
  parent: Building | null;
  title: boolean;
  sections: Building[];
  blocks: OutlineBlock[];
}

/**
 * The sections of a page, nested by heading level. A section runs from its heading's line
 * to its last non-blank line before the next heading of the same or a higher level, or
 * before the page's end: the one section end, kept exclusive (the line after it).
 */
function sectionsOf(headings: readonly Heading[], lines: readonly string[]): Building {
  const lastNonBlank: number[] = [0];
  for (const [index, text] of lines.entries())
    lastNonBlank.push(text.trim() === "" ? (lastNonBlank[index] ?? 0) : index + 1);
  const endBefore = (limit: number, start: number): number =>
    Math.max(start, lastNonBlank[Math.min(limit, lines.length)] ?? 0) + 1;
  const page: Building = {
    heading: null,
    level: 0,
    start: 1,
    end: endBefore(lines.length, 1),
    parent: null,
    title: false,
    sections: [],
    blocks: [],
  };
  const open: Building[] = [page];
  for (const [index, heading] of headings.entries()) {
    while ((open.at(-1)?.level ?? 0) >= heading.level) open.pop();
    const next = headings.slice(index + 1).find((other) => other.level <= heading.level);
    const limit = next === undefined ? lines.length : next.line - 1;
    const parent = open.at(-1) ?? page;
    const section: Building = {
      heading,
      level: heading.level,
      start: heading.line,
      end: endBefore(limit, heading.line),
      parent,
      // The page's title is its first heading.
      title: index === 0,
      sections: [],
      blocks: [],
    };
    parent.sections.push(section);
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

/** What each line that brings something in brings, by line. */
function broughtBy(source: Source): Map<number, Brought> {
  const found = new Map<number, Brought>();
  const add = (line: number, brought: Brought): void => {
    if (!found.has(line)) found.set(line, brought);
  };
  for (const include of source.includes) add(include.line, { kind: "include", include });
  for (const image of source.images) add(image.line, { kind: "image", image });
  for (const macro of source.blockMacros) add(macro.line, { kind: "macro", macro });
  return found;
}

/**
 * The fields of a field line: the field the scan reads on it, then one more for each part
 * after a ` · ` that names a field; a part that names none stays in the value before it.
 */
function fieldsOn(field: FieldName, format: Format): { name: string; value: string }[] {
  const [first = "", ...rest] = field.value.split(FIELD_SEPARATOR);
  const found = [{ name: field.name, value: first }];
  for (const part of rest) {
    const named = format.lines.fieldName(part);
    const last = found.at(-1);
    if (named !== null) found.push({ name: named.name, value: named.value });
    else if (last !== undefined) last.value = `${last.value} · ${part}`;
  }
  return found;
}

/**
 * The blocks of a page in page order: rows, fields, lines that bring something in,
 * paragraphs, help paragraphs and source blocks.
 */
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
        blocks.push({ kind: "field", start, end, written: "table", name: name ?? "", values, row });
      } else {
        blocks.push({ kind: "row", start, end, table, row });
      }
    }
  }
  const content = new Set(source.content);
  for (const [line, brought] of broughtBy(source)) {
    if (used.has(line) || !content.has(line)) continue;
    used.add(line);
    blocks.push({ kind: "brought", start: line, end: line, brought });
  }
  const free = (line: number): boolean =>
    content.has(line) && !used.has(line) && !isMarkupLine((source.lines[line - 1] ?? "").trim());
  const fields = new Map(source.fields.map((field) => [field.line, field]));
  const terms = new Set(source.descriptionItems.map(({ line }) => line));
  let open: { start: number; end: number; lines: string[] } | null = null;
  const close = (): void => {
    if (open === null) return;
    const [, ...rest] = open.lines;
    const field = fields.get(open.start);
    if (field === undefined) {
      blocks.push({ kind: "paragraph", ...open });
    } else {
      const written = terms.has(open.start) ? "description" : "label";
      const found = fieldsOn(field, source.format);
      for (const [index, { name, value }] of found.entries()) {
        // The lines a field line continues on belong to its last field.
        const last = index === found.length - 1;
        const values = last ? [value, ...rest] : [value];
        const end = last ? open.end : open.start;
        blocks.push({ kind: "field", start: open.start, end, written, name, values, row: null });
      }
    }
    open = null;
  };
  for (const line of source.content) {
    if (!free(line)) {
      close();
      continue;
    }
    const prose = source.format.lines.proseLine(source.lines[line - 1] ?? "");
    if (open !== null && !fields.has(line) && free(line - 1) && !prose.opens) {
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
    ({ start, end }) => start <= block.start && block.start < end,
  );
  if (inner === undefined) section.blocks.push(block);
  else place(inner, block);
}

/** The outline of a page. */
export function outlineOf(source: Source): Outline {
  const page = sectionsOf(source.headings, source.lines);
  for (const block of blocksOf(source)) place(page, block);
  return page satisfies Section;
}

/** A section's shape as the walks below need it, so they serve a decorated section too. */
interface Nested<S> {
  readonly start: number;
  readonly end: number;
  readonly sections: readonly S[];
}

/** The innermost section holding `line`, then the sections around it, innermost first. */
export function sectionsAt<S extends Nested<S>>(outline: S, line: number): S[] {
  const found: S[] = [outline];
  for (;;) {
    const inner = found[0]?.sections.find(({ start, end }) => start <= line && line < end);
    if (inner === undefined) return found;
    found.unshift(inner);
  }
}

/** The sections below a section, at every depth, in page order. */
export function sectionsBelow<S extends Nested<S>>(section: S): S[] {
  return section.sections.flatMap((inner) => [inner, ...sectionsBelow(inner)]);
}

/** The section of the page's title, its first heading; null for a page without a heading. */
export function titleOf<S extends Nested<S> & { readonly title: boolean }>(outline: S): S | null {
  return sectionsBelow(outline).find(({ title }) => title) ?? null;
}

/** The blocks of a section and of every section below it, in page order. */
export function blocksIn(section: Section): OutlineBlock[] {
  return [section, ...sectionsBelow(section)]
    .flatMap(({ blocks }) => blocks)
    .toSorted((a, b) => a.start - b.start);
}
