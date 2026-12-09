/**
 * The gap forms of documentation-structure.md section 9 as they are written: a marker
 * (`arc42:not-yet-written`, `arc42:not-applicable`, `arc42:todo`) as a comment of its own
 * line, and the visible line under it, which opens with the marker's Label. The visible
 * line is the first non-blank line after the marker; for Not applicable and an Open point
 * it holds the Label, a colon and a reason. An Open point may also stand in an Entry's field
 * or table cell: its marker then sits inline before it (Markdown) or on the line above
 * (AsciiDoc), and its text follows the Label on the field's line. An Open point marker on a
 * line of its own reads the first line of its field, row, item or paragraph that carries the
 * Label, so a marker above a field whose Open point is a later line reads that line. Markup
 * wrapping the Label or the whole line is no part of an Open point's text; markup inside it
 * stays as written.
 */
import {
  afterInlineComment,
  isCommentLine,
  plainText,
  toCellEnd,
  withoutWrappers,
} from "../document/index.js";
import type { DocumentationUnit, Page } from "../workspace/index.js";
import { perUnit } from "./memo.js";
import { textOf } from "./readers.js";

const GAP_KINDS = ["not-yet-written", "not-applicable", "todo"] as const;
export type GapKind = (typeof GAP_KINDS)[number];

/** The Label each gap form's visible line opens with. */
const LEADS: Readonly<Record<GapKind, string>> = {
  "not-yet-written": "chapter.not-yet-written",
  "not-applicable": "chapter.not-applicable",
  todo: "open-point.lead",
};

/** The visible line under a marker. */
export interface VisibleLine {
  readonly line: number;
  /** The text after the Label and its colon, as read; empty for "Not yet written.". */
  readonly reason: string;
}

/** A gap marker in a page. */
export interface GapMarker {
  readonly kind: GapKind;
  /** The page, relative to the unit folder. */
  readonly page: string;
  readonly line: number;
  /** Its visible line; null when the line under the marker is not one. */
  readonly visible: VisibleLine | null;
  /**
   * What the marker says, as `todos` lists it: the text after the Label and its colon, or the
   * whole first non-blank line below the marker when it does not open with the Label.
   */
  readonly text: string;
}

const KINDS = new Map(GAP_KINDS.map((kind) => [`arc42:${kind}`, kind]));

/** A written text read against a gap form's Label: whether it opens with it, and the rest. */
function afterLead(unit: DocumentationUnit, kind: GapKind, written: string) {
  const text = textOf(plainText(written)).trim();
  const lead = textOf(plainText(unit.labels.text(LEADS[kind]))).toLowerCase();
  const opens = text.toLowerCase().startsWith(lead);
  const rest = opens ? text.slice(lead.length).trim() : "";
  const reason = rest.startsWith(":") ? rest.slice(1).trim() : "";
  return { opens, rest, reason, said: rest.startsWith(":") ? reason : text };
}

/**
 * The text of an Open point that stands in a field's or a table cell's place: what follows
 * the first lead and colon on the line, up to the end of its cell; the whole line without one.
 * Such a line is the Entry's own field, so it is never a visible line.
 */
function inPlaceText(unit: DocumentationUnit, written: string): string {
  const text = unwrapped(unit, written);
  const found = openPointLead(unit).exec(text);
  return (found?.[1] === undefined ? text : toCellEnd(found[1])).trim();
}

/**
 * A line as written, without markup that wraps the whole of it or its Open-point Label
 * (`[.x]#Open point:# …`, `*Open point:* …`), its whitespace runs one space.
 */
function unwrapped(unit: DocumentationUnit, written: string): string {
  const lead = textOf(plainText(unit.labels.text(LEADS.todo))).toLowerCase();
  return withoutWrappers(written, (inner) => textOf(inner).toLowerCase().startsWith(lead))
    .replace(/\s+/gu, " ")
    .trim();
}

/** The Open-point Label and its colon as a word in a read text; the rest of the text is captured. */
function openPointLead(unit: DocumentationUnit): RegExp {
  const lead = RegExp.escape(textOf(plainText(unit.labels.text(LEADS.todo))));
  return new RegExp(`(?:^|[^\\p{L}])${lead}\\s*:\\s*(.*)`, "iu");
}

/** Whether a written field or table cell holds an Open point: the Open-point Label and a colon. */
export function holdsOpenPoint(unit: DocumentationUnit, written: string): boolean {
  return openPointLead(unit).test(textOf(plainText(written)));
}

/**
 * The lines that start a new field entry or table row: an Open point's search ends there.
 * An `Open point:` line is a field name of its own, so it never ends the search.
 */
function entryStarts(unit: DocumentationUnit, page: Page): Set<number> {
  const lead = textOf(plainText(unit.labels.text(LEADS.todo))).toLowerCase();
  return new Set([
    ...page.tables.flatMap(({ header, rows }) =>
      [header, ...rows].flatMap(({ cells }) => cells.slice(0, 1).map((cell) => cell.line)),
    ),
    ...page.descriptionItems.map((item) => item.line),
    ...page.fieldNames
      .filter((field) => textOf(plainText(field.name)).toLowerCase() !== lead)
      .map((field) => field.line),
  ]);
}

/**
 * The visible line of an Open point marker on a line of its own: the first line from `first`
 * (the first non-blank line after the marker) to the end of its block that carries the Label.
 * The block ends at a blank line, the next `arc42:todo` marker, or the next field entry or
 * table row after `first`. Without such a line, `first`.
 */
function openPointLine(unit: DocumentationUnit, page: Page, first: number): number {
  const starts = entryStarts(unit, page);
  const markers = new Set(
    page.comments.filter(({ text }) => KINDS.get(text) === "todo").map(({ line }) => line),
  );
  for (let number = first; number <= page.lines.length; number += 1) {
    const written = page.lines[number - 1] ?? "";
    if (written.trim() === "" || markers.has(number)) break;
    if (number > first && starts.has(number)) break;
    if (holdsOpenPoint(unit, unwrapped(unit, written))) return number;
  }
  return first;
}

/** The visible line and the text of a marker at `line`, from the first non-blank line after it. */
function readBelow(
  unit: DocumentationUnit,
  page: Page,
  kind: GapKind,
  line: number,
): Pick<GapMarker, "visible" | "text"> {
  const first = page.lines.findIndex((text, index) => index >= line && text.trim() !== "") + 1;
  if (first === 0) return { visible: null, text: "" };
  // An Open point reads the Label line of its block, without the markup that wraps it.
  const isOpenPoint = kind === "todo";
  const next = isOpenPoint ? openPointLine(unit, page, first) : first;
  const lineText = page.lines[next - 1] ?? "";
  const written = isOpenPoint ? unwrapped(unit, lineText) : lineText;
  const { opens, rest, reason, said } = afterLead(unit, kind, written);
  if (!opens && isOpenPoint) return { visible: null, text: inPlaceText(unit, written) };
  if (!opens || !page.content.includes(next)) return { visible: null, text: said };
  if (kind === "not-yet-written") {
    const plain = rest === "" || rest === ".";
    return { visible: plain ? { line: next, reason: "" } : null, text: said };
  }
  return { visible: reason === "" ? null : { line: next, reason }, text: said };
}

/** Every gap marker of the unit's pages, in page and line order. */
export const gapMarkers = perUnit((unit: DocumentationUnit): readonly GapMarker[] =>
  [...unit.pages].flatMap(([name, page]) => markersIn(unit, name, page)),
);

/**
 * The gap markers of one page of the unit: each marker that is a comment of its own line,
 * and an Open point marker inside a Markdown line (a field or a table cell), whose text
 * follows it on that line.
 */
export function markersIn(unit: DocumentationUnit, name: string, page: Page): GapMarker[] {
  return page.comments.flatMap(({ text, line }): GapMarker[] => {
    const kind = KINDS.get(text);
    const written = page.lines[line - 1] ?? "";
    if (kind === undefined) return [];
    if (isCommentLine(written)) {
      return [{ kind, page: name, line, ...readBelow(unit, page, kind, line) }];
    }
    const after = kind === "todo" ? afterInlineComment(written) : null;
    if (after === null) return [];
    return [{ kind, page: name, line, visible: null, text: inPlaceText(unit, after) }];
  });
}
