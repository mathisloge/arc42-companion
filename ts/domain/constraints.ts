/**
 * Chapter 2 Architecture Constraints of a unit, read from either format.
 *
 * The form is in skill-arc42-constraints.md section 4. One sub-section per category, each
 * with a summary table (`ID | Constraint | Imposed by | Shapes`) and one detail block per
 * constraint: its `con-<nn>` anchor, a line `CON-nn <constraint>`, then the fields Background
 * and Consequence. The sub-section headed by the Lifted constraints Label lists lifted
 * constraints, one list item each, starting with the id. Headings, column headers and field
 * names are Labels of the unit.
 *
 * A summary row and a detail block of one sub-section with the same CON id are one
 * constraint. CON ids are compared by number: `CON-2` and `CON-02` are the same id
 * (documentation-structure.md section 6).
 */
import { listItemText, plainText, sectionsBelow } from "../document/index.js";
import { contains, type DocumentationUnit } from "../workspace/index.js";
import { chapter } from "./chapters.js";
import { idsIn, type AdrId } from "./decisions.js";
import { CONSTRAINT_FIELDS, CONSTRAINT_TABLE, formFields, formRowOf } from "./forms.js";
import { goalsIn } from "./goal-blocks.js";
import { ENTRY, idOf } from "../entries/index.js";
import { perUnit } from "./memo.js";
import { chapterOutline, entriesIn, sectionOf, type Detail } from "./outline.js";
import { systemOf } from "./system.js";
import { says, type Field } from "./readers.js";
import { compared } from "./text.js";

/** The first word of an Imposed by cell; it stays English in every language. */
const IMPOSITION = /^(fixed|negotiable)(?![\p{L}\p{N}])/iu;

const CATEGORIES = [
  ["technical", "constraints.technical"],
  ["organisational", "constraints.organisational"],
  ["legal", "constraints.legal"],
  ["conventions", "constraints.conventions"],
] as const;

type Category = (typeof CATEGORIES)[number][0];

/** A constraint's row in its category's summary table. */
export interface SummaryRow {
  readonly line: number;
  /** The Imposed by cell as text. */
  readonly imposedBy: string;
  /** The word the Imposed by cell starts with; null when it is neither `fixed` nor `negotiable`. */
  readonly imposition: "fixed" | "negotiable" | null;
  /** The ADR ids the Shapes cell cites, each once. */
  readonly adrs: readonly AdrId[];
  /** The QG ids the Shapes cell cites, each once. */
  readonly goals: readonly { readonly id: string; readonly number: number }[];
}

/** A constraint's detail block. */
export interface DetailBlock {
  /** The line of its anchor. */
  readonly line: number;
  readonly background: Field | null;
  readonly consequence: Field | null;
}

/** A constraint of chapter 2: a row and its detail block, or a line of the Lifted constraints list. */
export interface Constraint {
  /** As written, for example `CON-01`. */
  readonly id: string;
  readonly number: number;
  /** The line of its row, else of its block or its Lifted line. */
  readonly line: number;
  /** The category its sub-section is headed by; null for a lifted constraint or another heading. */
  readonly category: Category | null;
  readonly title: string;
  readonly lifted: boolean;
  /** Null when it has no summary row (always for a lifted constraint). */
  readonly row: SummaryRow | null;
  /** Null when it has no detail block (always for a lifted constraint). */
  readonly block: DetailBlock | null;
}

/** The unit's chapter 2. */
export interface Constraints {
  /** The page holding chapter 2, relative to the unit folder. */
  readonly file: string;
  /** Every constraint in document order, lifted ones included. */
  readonly constraints: readonly Constraint[];
}

/** The CON id at the start of a text read as plain text, and the text after it. */
function conId(text: string): { id: string; number: number; rest: string } | null {
  const plain = plainText(text);
  const match = ENTRY.constraint.id.cited.exec(plain);
  if (match === null) return null;
  const rest = plain.slice(match.index + match[0].length);
  return {
    id: idOf(ENTRY.constraint.id, match[1] ?? ""),
    number: Number(match[1]),
    rest: compared(rest),
  };
}

function read(unit: DocumentationUnit): Constraints | null {
  const located = unit.chapter("2");
  if (located === null) return null;
  const { page, pageName } = located;
  const outline = chapterOutline(unit, located);
  const below = sectionsBelow(outline);
  const lifted =
    below.find(({ heading }) => says(unit.labels, "constraints.lifted", heading?.text ?? "")) ??
    null;
  const inLifted = (line: number): boolean => lifted !== null && contains(lifted, line);
  /** The category the sub-section around a line is headed by. */
  const categoryOf = (line: number): Category | null => {
    const text = sectionOf(outline, line).heading?.text ?? "";
    return CATEGORIES.find(([, key]) => says(unit.labels, key, text))?.[0] ?? null;
  };
  /** A detail block's fields. */
  const blockOf = (detail: Detail): DetailBlock => {
    const fields = formFields(detail, CONSTRAINT_FIELDS, unit.labels);
    return {
      line: detail.line,
      background: fields.background ?? null,
      consequence: fields.consequence ?? null,
    };
  };

  const found: Constraint[] = [];
  // A constraint is one Entry: its summary row and its detail block (docs/architecture/05-building-block-view.md, *Decorated outline*).
  for (const entry of entriesIn(outline)) {
    const block = entry.row;
    if (block?.kind !== "row" || entry.kind !== ENTRY.constraint || inLifted(entry.line)) continue;
    const row = formRowOf(block, CONSTRAINT_TABLE, unit.labels);
    const id = row === null ? null : conId(row.cell("id"));
    if (row === null || id === null) continue;
    const { line } = row;
    const imposedBy = row.text("imposedBy");
    const shapes = row.cell("shapes");
    const word = IMPOSITION.exec(imposedBy)?.[1]?.toLowerCase();
    found.push({
      id: id.id,
      number: id.number,
      line,
      category: categoryOf(line),
      title: row.text("constraint"),
      lifted: false,
      row: {
        line,
        imposedBy,
        imposition: word === "fixed" || word === "negotiable" ? word : null,
        adrs: idsIn(shapes).filter(({ id: cited }) => !ENTRY.goal.id.cited.test(cited)),
        goals: goalsIn(shapes),
      },
      block: entry.detail === null ? null : blockOf(entry.detail),
    });
  }

  // A detail block joined to no summary row is a constraint of its own (CR-CON-02 reports it).
  const unjoined = [outline, ...below]
    .flatMap((each) => each.details)
    .filter(
      ({ kind, line, entry }) => kind === ENTRY.constraint && entry === null && !inLifted(line),
    );
  for (const detail of unjoined) {
    const id = detail.title === null ? null : conId(detail.title);
    if (id === null) continue;
    const { line } = detail;
    found.push({
      id: id.id,
      number: id.number,
      line,
      category: categoryOf(line),
      title: id.rest,
      lifted: false,
      row: null,
      block: blockOf(detail),
    });
  }

  if (lifted !== null) {
    for (const line of page.content) {
      if (!contains(lifted, line) || line === lifted.start) continue;
      const item = listItemText(page.lines[line - 1] ?? "");
      const id = item === null ? null : conId(item);
      if (id === null) continue;
      found.push({
        id: id.id,
        number: id.number,
        line,
        category: null,
        title: id.rest,
        lifted: true,
        row: null,
        block: null,
      });
    }
  }

  return {
    file: pageName,
    constraints: found.toSorted((a, b) => a.line - b.line),
  };
}

/** The unit's chapter 2: its constraints with their rows, detail blocks and the Lifted list. */
export const constraints = perUnit(read);

/**
 * Whether a constraint with this number, not lifted, is defined for the unit: in its own
 * chapter 2 or, for a Subsystem documentation, in its System documentation's. null when that
 * cannot be told: a chapter 2 it would be in is written but not in plugin form (CR-SET-06),
 * or the System documentation was not reached (CR-LNK-08).
 */
export function definesConstraint(unit: DocumentationUnit, number: number): boolean | null {
  const own = chapter(unit, "2").availability === "not-in-form" ? null : false;
  const listed = constraints(unit)?.constraints.some(
    (constraint) => constraint.number === number && !constraint.lifted,
  );
  if (listed === true) return true;
  if (own === null || unit.record.mode !== "subsystem") return own;
  const system = systemOf(unit);
  return system === null ? null : definesConstraint(system, number);
}
