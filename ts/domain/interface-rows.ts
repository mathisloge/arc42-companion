/**
 * The rows of the interface tables, as every reader takes them (documentation-structure.md
 * section 12, *Chapter 3 interface* and *Chapter 5 level-1 interfaces*; check-rules.md, VIEW):
 * chapter 3's interface table, the level-1 *Interfaces* table and the 3.2 table, each in its
 * present and its former form. The one place that says what a Partner or an Interface cell
 * names, so the rules, the Shared elements and the Entry decoration (`namingCell`) agree.
 *
 * A row's **interface key** and **partner key** are the `key` of its `interface` and `partner`
 * cell; a row whose interface key is null is **unnamed**.
 */
import { anchorsIn, linksIn, linkTarget, type Cell, type Format } from "../document/index.js";
import { ENTRY, entryKindOf, keyOf, type EntryKind } from "../entries/index.js";
import type { ChapterSection, DocumentationUnit } from "../workspace/index.js";
import {
  CONTEXT_TABLE,
  FORMER_INTERFACE_TABLE,
  FORMER_TECHNICAL_TABLE,
  formTables,
  INTERFACE_TABLE,
  TECHNICAL_TABLE,
  type FormRow,
  type FormTable,
  type TableForm,
} from "./forms.js";
import { holdsOpenPoint } from "./gaps.js";
import { systemOf } from "./system.js";
import { compared } from "./text.js";

/** What a cell holds when there is nothing: no named interface, no data in that direction. */
export const NOTHING = "—";

/** A cell as rules compare it. */
export interface TextCell {
  /** Its text in the *compared* form; empty when it says nothing or the table lacks the column. */
  readonly text: string;
  /** Whether it holds an Open point. */
  readonly openPoint: boolean;
}

/** A Partner or an Interface cell: the element it names. */
export interface ElementCell extends TextCell {
  /** The key of its first anchor of the kind, else of its first such link; null when it has neither. */
  readonly key: string | null;
  /** What a message calls the element: its text, or its key when a link has no text of its own. */
  readonly shownName: string;
  /** The anchor that key is read from; null when it has none. */
  readonly anchor: string | null;
  /** Every anchor of the kind it holds, the fixed one and its aliases; for a link, the anchor it names. */
  readonly anchors: readonly string[];
  /**
   * How it names the element: it holds its `anchor`, a `link` to it, or a `home-link` from a
   * Subsystem documentation to its System documentation, reached or not. Null without a key.
   */
  readonly by: "anchor" | "link" | "home-link" | null;
}

/** A cell that names a building block by a link. */
export interface BlockCell extends TextCell {
  /** The key of its first link to a `bb-` anchor of the unit; null when it has none. */
  readonly key: string | null;
}

/** A row of chapter 3's interface table: one interface with a Communication partner. */
export interface InterfaceRow {
  readonly line: number;
  /** Whether its table is in the former form, without the column Started by. */
  readonly former: boolean;
  readonly partner: ElementCell;
  readonly interface: ElementCell;
  readonly startedBy: TextCell;
  readonly input: TextCell;
  readonly output: TextCell;
  /** Who starts the interaction, by the name in Started by; null when it is not decided. */
  readonly starter: "partner" | "system" | null;
  /** The partner's name in the row that holds the anchor its Partner cell links in the unit; null for none. */
  readonly partnerName: string | null;
  /** Whether rows of other partners stand between it and the partner's rows before it. */
  readonly apart: boolean;
}

/** A row of an *Interfaces* table: one interface between two building blocks. */
export interface BlockInterfaceRow {
  readonly line: number;
  /** Whether its table is in the former form, with From and To; both block cells are empty then. */
  readonly former: boolean;
  readonly interface: ElementCell;
  readonly startedBy: BlockCell;
  readonly with: BlockCell;
}

/** A row of the 3.2 table: the channel of one interface. */
export interface TechnicalRow {
  readonly line: number;
  /** The key of the interface its first cell links; null when it links none. */
  readonly interfaceKey: string | null;
  /** The partner key of that interface's row, or of the partner the cell links itself; null for none. */
  readonly partnerKey: string | null;
}

/** The interface tables of a chapter. */
export interface InterfaceTables<Row> {
  readonly rows: readonly Row[];
  /** The rows of the tables in the present form: those that decide something about a diagram. */
  readonly present: readonly Row[];
  /** The header line of each table in the former form. */
  readonly formerHeaders: readonly number[];
}

/** The element a cell names by one of its anchors or links. */
interface Named {
  readonly kind: EntryKind;
  readonly key: string;
  readonly anchor: string;
  readonly by: "anchor" | "link";
  /** The text of the link; null for an anchor. */
  readonly label: string | null;
}

/** What a Partner cell may link: a partner, or a sibling subsystem's block. */
const PARTNER_LINKS: readonly EntryKind[] = [ENTRY.partner, ENTRY.block];

/** The element of `kind` a cell names: by its first anchor of the kind, else by its first link to one of `linked`. */
function namedIn(
  written: string,
  format: Format,
  kind: EntryKind,
  linked: readonly EntryKind[] = [kind],
): Named | null {
  for (const anchor of anchorsIn(written, format)) {
    const key = keyOf(kind, anchor);
    if (key !== null) return { kind, key, anchor, by: "anchor", label: null };
  }
  for (const { target, label } of linksIn(written, format)) {
    const { anchor } = linkTarget(target);
    const to = anchor === null ? null : entryKindOf(anchor);
    const key = anchor === null || to === null ? null : keyOf(to, anchor);
    if (anchor !== null && to !== null && key !== null && linked.includes(to))
      return { kind: to, key, anchor, by: "link", label };
  }
  return null;
}

/** The cell that names a chapter 3 row, with the Entry kind and the anchors it gives the row. */
export interface NamingCell {
  readonly cell: Cell;
  readonly kind: EntryKind;
  /** What the row is paired by: the cell's anchors, or the interface it links; empty for neither. */
  readonly anchors: readonly string[];
}

/**
 * What a row of chapter 3's interface table is named, typed and paired by
 * (documentation-structure.md section 6, *Kind of a chapter 3 row*): its Interface cell when
 * that anchors or links an interface, else its Partner cell. Null for a row without them.
 */
export function namingCell(
  row: Pick<FormRow<"partner" | "interface">, "at">,
  format: Format,
): NamingCell | null {
  const cell = row.at("interface");
  const named = cell === null ? null : namedIn(cell.text, format, ENTRY.interface);
  if (cell !== null && named !== null) {
    const anchors = named.by === "anchor" ? anchorsIn(cell.text, format) : [named.anchor];
    return { cell, kind: ENTRY.interface, anchors };
  }
  const partner = row.at("partner");
  return partner === null
    ? null
    : { cell: partner, kind: ENTRY.partner, anchors: anchorsIn(partner.text, format) };
}

/**
 * Whether a cell's link to `anchor` leads to the System documentation of a Subsystem
 * documentation; while that is not reached, any link to another unit is taken for one.
 */
function linksHome(
  unit: DocumentationUnit,
  { pageName }: ChapterSection,
  cell: Cell,
  anchor: string,
): boolean {
  if (unit.record.mode !== "subsystem") return false;
  const last = cell.line + cell.text.split("\n").length - 1;
  const system = systemOf(unit);
  return unit.crossLinks.some(
    ({ file, line, anchor: to, reach }) =>
      file === pageName &&
      cell.line <= line &&
      line <= last &&
      to === anchor &&
      (system === null || reach.state !== "reached" || reach.folder === system.folder),
  );
}

function textCell(unit: DocumentationUnit, cell: Cell | null): TextCell {
  const written = cell?.text ?? "";
  return { text: compared(written), openPoint: holdsOpenPoint(unit, written) };
}

/** A Partner or an Interface cell read; `text` is empty for a link without a text of its own. */
function elementCell(
  unit: DocumentationUnit,
  located: ChapterSection,
  cell: Cell | null,
  kind: EntryKind,
  linked?: readonly EntryKind[],
): ElementCell {
  const read = textCell(unit, cell);
  const named = cell === null ? null : namedIn(cell.text, located.page.format, kind, linked);
  if (cell === null || named === null) {
    return { ...read, key: null, shownName: read.text, anchor: null, anchors: [], by: null };
  }
  const { key, anchor } = named;
  const by = named.by === "link" && linksHome(unit, located, cell, anchor) ? "home-link" : named.by;
  const anchors =
    named.by === "link"
      ? [anchor]
      : anchorsIn(cell.text, located.page.format).filter((id) => keyOf(kind, id) !== null);
  const text = named.label === "" ? "" : read.text;
  return { ...read, text, key, shownName: text === "" ? key : text, anchor, anchors, by };
}

/**
 * The rows of chapter 3's interface tables. `system` is the system's name, the first line of
 * the subject's label; null leaves undecided every row that the partner does not start.
 */
export function interfaceRows(
  unit: DocumentationUnit,
  located: ChapterSection,
  system: string | null,
): InterfaceTables<InterfaceRow> {
  const { page, section } = located;
  const tables = formTables(page, section, CONTEXT_TABLE, unit.labels);
  const read = tables.flatMap(({ columns, rows }) =>
    rows.map((row) => ({
      row,
      former: !columns.has("startedBy"),
      partner: elementCell(unit, located, row.at("partner"), ENTRY.partner, PARTNER_LINKS),
    })),
  );
  const names = new Map(
    read.flatMap(({ row, partner }) =>
      partner.by === "anchor"
        ? anchorsIn(row.cell("partner"), page.format).map((id): [string, string] => [
            id,
            partner.text,
          ])
        : [],
    ),
  );
  const rows = read.map(({ row, former, partner: written }, index): InterfaceRow => {
    const partnerName = written.by === "link" ? (names.get(written.anchor ?? "") ?? null) : null;
    // A link without a text of its own shows the partner's name.
    const partner = written.text === "" ? { ...written, text: partnerName ?? "" } : written;
    const startedBy = textCell(unit, row.at("startedBy"));
    const byPartner = startedBy.text !== "" && startedBy.text === partner.text;
    const bySystem = startedBy.text !== "" && startedBy.text === system;
    const samePartner = (at: number): boolean =>
      written.key !== null && read[at]?.partner.key === written.key;
    return {
      line: row.line,
      former,
      partner,
      interface: elementCell(unit, located, row.at("interface"), ENTRY.interface),
      startedBy,
      input: textCell(unit, row.at("input")),
      output: textCell(unit, row.at("output")),
      starter: byPartner === bySystem ? null : byPartner ? "partner" : "system",
      partnerName,
      apart: !samePartner(index - 1) && read.slice(0, index).some((_, at) => samePartner(at)),
    };
  });
  const formerHeaders = tables.flatMap(({ columns, header }) =>
    columns.has("startedBy") ? [] : [header],
  );
  return { rows, present: rows.filter(({ former }) => !former), formerHeaders };
}

/** The rows of chapter 5's *Interfaces* tables, in page order: of those whose header line `isIn` takes. */
export function blockInterfaceRows(
  unit: DocumentationUnit,
  located: ChapterSection,
  isIn: (line: number) => boolean = () => true,
): InterfaceTables<BlockInterfaceRow> {
  const { page, section } = located;
  const anchors = new Set(
    [...unit.pages.values()].flatMap((each) => each.anchors.map(({ id }) => id)),
  );
  const blockCell = (cell: Cell | null): BlockCell => {
    const key = linksIn(cell?.text ?? "", page.format)
      .map(({ target }) => linkTarget(target).anchor ?? "")
      .filter((anchor) => anchors.has(anchor))
      .map((anchor) => keyOf(ENTRY.block, anchor))
      .find((found) => found !== null);
    return { ...textCell(unit, cell), key: key ?? null };
  };
  const named = (row: FormRow<"interface">): Pick<BlockInterfaceRow, "line" | "interface"> => ({
    line: row.line,
    interface: elementCell(unit, located, row.at("interface"), ENTRY.interface),
  });
  const tablesIn = <Name extends string>(form: TableForm<Name>): FormTable<Name>[] =>
    formTables(page, section, form, unit.labels).filter(({ header }) => isIn(header));
  const present = tablesIn(INTERFACE_TABLE).flatMap(({ rows }) =>
    rows.map((row): BlockInterfaceRow => ({
      ...named(row),
      former: false,
      startedBy: blockCell(row.at("startedBy")),
      with: blockCell(row.at("with")),
    })),
  );
  const formerTables = tablesIn(FORMER_INTERFACE_TABLE);
  const former = formerTables.flatMap(({ rows }) =>
    rows.map((row): BlockInterfaceRow => ({
      ...named(row),
      former: true,
      startedBy: blockCell(null),
      with: blockCell(null),
    })),
  );
  return {
    rows: [...present, ...former].toSorted((a, b) => a.line - b.line),
    present,
    formerHeaders: formerTables.map(({ header }) => header),
  };
}

/** The rows of the 3.2 table of chapter 3, `region` its lines, by the interfaces in `rows`. */
export function technicalRows(
  unit: DocumentationUnit,
  { page }: ChapterSection,
  region: ChapterSection["section"],
  rows: readonly InterfaceRow[],
): TechnicalRow[] {
  const partnerIn = (written: string): string | null => {
    const named = namedIn(written, page.format, ENTRY.partner, PARTNER_LINKS);
    if (named === null) return null;
    // An alias names the partner of the row that holds it.
    const home = rows.find(
      ({ partner: { by, anchors } }) => by === "anchor" && anchors.includes(named.anchor),
    );
    return home?.partner.key ?? named.key;
  };
  const present = formTables(page, region, TECHNICAL_TABLE, unit.labels).flatMap((table) =>
    table.rows.map((row): TechnicalRow => {
      const written = row.cell("interface");
      const named = namedIn(written, page.format, ENTRY.interface);
      if (named === null)
        return { line: row.line, interfaceKey: null, partnerKey: partnerIn(written) };
      const home = rows.find(({ interface: { anchors } }) => anchors.includes(named.anchor));
      return {
        line: row.line,
        interfaceKey: home?.interface.key ?? named.key,
        partnerKey: home?.partner.key ?? null,
      };
    }),
  );
  const former = formTables(page, region, FORMER_TECHNICAL_TABLE, unit.labels).flatMap((table) =>
    table.rows.map((row): TechnicalRow => ({
      line: row.line,
      interfaceKey: null,
      partnerKey: partnerIn(row.cell("partner")),
    })),
  );
  return [...present, ...former].toSorted((a, b) => a.line - b.line);
}
