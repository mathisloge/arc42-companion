/**
 * Chapter 1.3 Stakeholders of a unit, read from either format.
 *
 * The form is in skill-arc42-stakeholders.md section 4. The view finds 1.3 through the
 * unit's chapter map and reads its tables and its Major stakeholders line. Column headers
 * are the Labels of the unit (English plus its `labels:`), so a table in another language
 * parses when its Labels are recorded.
 *
 * A table is read only when it is in the strict form: every header cell is a Label of the
 * form, and the required columns are there. Anything else in 1.3 is a chapter not in plugin
 * form, which the rules that parse it skip (check-rules.md section 5).
 */
import { firstLinkText, withoutAnchors } from "../document/index.js";
import { contains, type DocumentationUnit, type Page } from "../workspace/index.js";
import { backticked, stakeholderAnchorIds } from "./text.js";
import { perUnit } from "./memo.js";
import {
  formColumns,
  formRows,
  ROLE_TABLE,
  SYSTEM_STAKEHOLDER_TABLE,
  type RowOf,
} from "./forms.js";
import { headerLine, labelForm } from "./readers.js";

/** The literal Approval relevance of a Major stakeholder. */
const MAJOR_APPROVAL = "high";
/** Block languages that draw a diagram. */
const DIAGRAM_LANGUAGES = new Set(["d2", "plantuml", "puml", "mermaid", "dot", "graphviz"]);

/** A row of a stakeholder table that defines a stakeholder. */
export interface Stakeholder {
  readonly line: number;
  /** As written, without anchor markup and backticks; empty when missing. */
  readonly id: string;
  readonly role: string;
  readonly concerns: string;
  readonly expectations: string;
  /** Null when the table has no Contact column. */
  readonly contact: string | null;
  /** Null when the table has no Approval relevance column. */
  readonly approvalRelevance: string | null;
  /** Every cell of the row, as written. */
  readonly cells: readonly string[];
}

/** A row of a subsystem's System stakeholders table: a reference to a role. */
export interface SystemStakeholder {
  readonly line: number;
  /** The link text, normally the system role's id. */
  readonly stakeholder: string;
  readonly concernsHere: string;
  readonly expectationsHere: string;
  readonly cells: readonly string[];
}

/** The Major stakeholders line under the table. */
export interface MajorLine {
  readonly line: number;
  readonly ids: readonly string[];
}

/** Where an influence/interest grid is published. */
export interface PublishedGrid {
  readonly kind: "table" | "diagram";
  readonly file: string;
  readonly line: number;
}

/** The stakeholders of one unit, as chapter 1.3 records them. */
export interface Stakeholders {
  /** The page and heading line of 1.3; null when the unit maps no 1.3 or its page lacks it. */
  readonly section: { readonly file: string; readonly line: number } | null;
  /** The stakeholders the unit defines. */
  readonly rows: readonly Stakeholder[];
  /** A subsystem's references to the system's roles. */
  readonly systemRows: readonly SystemStakeholder[];
  /** Whether a table has the Approval relevance column. */
  readonly approvalColumn: boolean;
  readonly majorLine: MajorLine | null;
  /** Whether the unit records its Major stakeholders: the column or the line. */
  readonly majorRecorded: boolean;
  /** The Major stakeholders: Approval relevance `High`, or the Major line. */
  readonly majorIds: readonly string[];
  /** Every table or diagram of the unit with both an influence and an interest axis. */
  readonly grids: readonly PublishedGrid[];
}

function stripTicks(text: string): string {
  return text
    .trim()
    .replace(/^`+|`+$/gu, "")
    .trim();
}

function definition(row: RowOf<typeof ROLE_TABLE>, format: Page["format"]): Stakeholder {
  return {
    line: row.line,
    id: stripTicks(withoutAnchors(row.cell("id"), format)),
    role: row.cell("role"),
    concerns: row.cell("concerns"),
    expectations: row.cell("expectations"),
    contact: row.has("contact") ? row.cell("contact") : null,
    approvalRelevance: row.has("approval") ? row.cell("approval") : null,
    cells: row.cells.map(({ text: cellText }) => cellText.trim()),
  };
}

/** The text of a link in a cell, or the cell itself. */
function linkText(text: string): string {
  return stripTicks(firstLinkText(text) ?? text);
}

function reference(row: RowOf<typeof SYSTEM_STAKEHOLDER_TABLE>): SystemStakeholder {
  return {
    line: row.line,
    stakeholder: linkText(row.cell("stakeholder")),
    concernsHere: row.cell("concerns"),
    expectationsHere: row.cell("expectations"),
    cells: row.cells.map(({ text }) => text.trim()),
  };
}

/** The ids on a Major stakeholders line: from the `sh-` anchors of its links, else its names. */
function majorIds(listed: string): string[] {
  const anchors = stakeholderAnchorIds(listed);
  if (anchors.length > 0) return anchors;
  const ticked = backticked(listed);
  const names = ticked.length > 0 ? ticked : listed.split(",").map((part) => part.trim());
  return names.filter((name) => name !== "");
}

/** The `Major stakeholders: …` line in the section of 1.3. */
function majorLine(page: Page, start: number, end: number, label: string): MajorLine | null {
  const pattern = new RegExp(`^[*_]*${RegExp.escape(label.trim())}[*_]*\\s*:[*_]*\\s*(.*)$`, "iu");
  for (const line of page.prose) {
    if (line <= start || line >= end) continue;
    const match = pattern.exec((page.lines[line - 1] ?? "").trim());
    if (match !== null) return { line, ids: majorIds(match[1] ?? "") };
  }
  return null;
}

/** Whether `word` is in `text` as a word of its own. */
function mentions(text: string, word: string): boolean {
  return new RegExp(`(?<![\\p{L}\\p{N}_])${RegExp.escape(word)}(?![\\p{L}\\p{N}_])`, "u").test(
    text,
  );
}

function grids(unit: DocumentationUnit): PublishedGrid[] {
  const influence = labelForm(unit.labels.text("stakeholders.influence"));
  const interest = labelForm(unit.labels.text("stakeholders.interest"));
  return [...unit.pages].flatMap(([file, page]) => [
    ...page.tables.flatMap(({ header }) => {
      const headers = new Set(header.cells.map(({ text }) => labelForm(text)));
      return headers.has(influence) && headers.has(interest)
        ? [{ kind: "table" as const, file, line: header.cells[0]?.line ?? 0 }]
        : [];
    }),
    ...page.sourceBlocks.flatMap((block) => {
      const text = block.text.toLowerCase();
      return DIAGRAM_LANGUAGES.has(block.style) &&
        mentions(text, influence) &&
        mentions(text, interest)
        ? [{ kind: "diagram" as const, file, line: block.line }]
        : [];
    }),
  ]);
}

function read(unit: DocumentationUnit): Stakeholders {
  const located = unit.chapter("1.3");
  const rows: Stakeholder[] = [];
  const systemRows: SystemStakeholder[] = [];
  let approvalColumn = false;
  let line: MajorLine | null = null;
  if (located !== null) {
    const { page, section } = located;
    for (const table of page.tables) {
      if (!contains(section, headerLine(table))) continue;
      const defined = formColumns(table, ROLE_TABLE, unit.labels);
      const referred = formColumns(table, SYSTEM_STAKEHOLDER_TABLE, unit.labels);
      if (defined !== null) {
        approvalColumn ||= defined.has("approval");
        rows.push(...formRows(table, defined).map((row) => definition(row, page.format)));
      } else if (referred !== null) {
        systemRows.push(...formRows(table, referred).map(reference));
      }
    }
    line = majorLine(page, section.start, section.end, unit.labels.text("stakeholders.major"));
  }
  const majorIdsOfUnit = approvalColumn
    ? rows
        .filter((row) => (row.approvalRelevance ?? "").toLowerCase() === MAJOR_APPROVAL)
        .map((row) => row.id)
    : (line?.ids ?? []);
  return {
    section: located === null ? null : { file: located.pageName, line: located.heading.line },
    rows,
    systemRows,
    approvalColumn,
    majorLine: line,
    majorRecorded: approvalColumn || line !== null,
    majorIds: majorIdsOfUnit,
    grids: grids(unit),
  };
}

/** The unit's 1.3, and the influence/interest grids published anywhere in the unit. */
export const stakeholders = perUnit(read);
