/**
 * The line scan every page gets, in both formats: which lines are prose, which hold
 * content and which name a field. It reads the page's own lines, so a chapter's state
 * (Not yet written) and the strict forms agree with what the author sees.
 *
 * The scan finds no delimiters itself: the page's reader reports the regions that are not
 * prose (front matter, code blocks, comments over several lines, help blocks), and the
 * page's format reads each remaining line (`LineSyntax`). Prose is every line outside front
 * matter, code blocks and comments; a code block is content, a help block is not.
 */
import type { FieldName, LineSyntax, Page, Region, Table } from "./page.js";

/** What the scan reads from a page's lines. */
type LineScan = Pick<Page, "prose" | "markers" | "content"> & { fields: FieldName[] };

/** `Name: value`, also bold or italic (`**Name:** value`, `**Name**: value`, `_Name_: value`) and as a list item (`- **Name:** value`). */
const LEADING_LABEL = /^(?:[-*+]\s+)?[*_]*([^:|`<>[\](){}*_]{1,80}?)[*_]*:[*_]*(?:\s+(.*))?$/u;

/** The label before a colon at the start of a trimmed line and the text after it, in either format. */
export function leadingLabel(stripped: string): Omit<FieldName, "line"> | null {
  const match = LEADING_LABEL.exec(stripped);
  const name = match?.[1]?.trim();
  return name === undefined ? null : { name, value: match?.[2]?.trim() ?? "" };
}

/**
 * What `patterns` (each global) match on a line once its `codeSpans` (global) are blanked
 * out, in the order they stand: a format's page markup in a line of chat text.
 */
export function markupIn(text: string, codeSpans: RegExp, patterns: readonly RegExp[]): string[] {
  const prose = text.replace(codeSpans, (span) => " ".repeat(span.length));
  return patterns
    .flatMap((pattern) => [...prose.matchAll(pattern)])
    .toSorted((a, b) => a.index - b.index)
    .map(([found]) => found.trim());
}

/** The lines of the regions of the given kinds. */
function linesOf(regions: readonly Region[], kinds: readonly Region["kind"][]): Set<number> {
  return new Set(
    regions
      .filter(({ kind }) => kinds.includes(kind))
      .flatMap(({ start, end }) => Array.from({ length: end - start + 1 }, (_, i) => start + i)),
  );
}

/** Scan the lines of a page, given its regions and its format's reading of a line. */
export function scanLines(
  lines: readonly string[],
  regions: readonly Region[],
  syntax: LineSyntax,
): LineScan {
  const notProse = linesOf(regions, ["front-matter", "code", "comment"]);
  const help = linesOf(regions, ["help"]);
  const content = new Set([...linesOf(regions, ["code"])].filter((line) => !help.has(line)));
  const prose: number[] = [];
  const markers: number[] = [];
  const fields: FieldName[] = [];
  for (const [index, text] of lines.entries()) {
    const line = index + 1;
    if (notProse.has(line)) continue;
    prose.push(line);
    if (help.has(line)) continue;
    if (syntax.isMarker(text)) markers.push(line);
    else if (syntax.isContent(text)) {
      content.add(line);
      const field = syntax.fieldName(text);
      if (field !== null) fields.push({ ...field, line });
    }
  }
  return { prose, markers, content: [...content].toSorted((a, b) => a - b), fields };
}

/**
 * Every field name of a page: the scan's, plus the first column of each table whose
 * header is empty (the field table of an ADR or a scenario), by line and then by name.
 */
export function fieldNames(fields: readonly FieldName[], tables: readonly Table[]): FieldName[] {
  const firstColumns = tables
    .filter(isFieldBlock)
    .flatMap((table) => table.rows)
    .flatMap(({ cells }) =>
      cells[0] === undefined
        ? []
        : [{ name: cells[0].text, line: cells[0].line, value: cells[1]?.text.trim() ?? "" }],
    );
  return [...fields, ...firstColumns].toSorted(
    (a, b) => a.line - b.line || (a.name < b.name ? -1 : a.name > b.name ? 1 : 0),
  );
}

/**
 * Whether a table is a field block: its header row is empty, every header cell blank. The one
 * field-block test. The AsciiDoc reader always takes a table's first row as its header, so a
 * headerless AsciiDoc table is a field block only when its first row is empty. That meets only
 * adopted pages: the strict forms write an AsciiDoc field block as a description list.
 */
export function isFieldBlock(table: Table): boolean {
  return table.header.cells.every(({ text }) => text.trim() === "");
}
