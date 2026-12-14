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
import { listItemText, plainText } from "../document/index.js";
import { contains, sectionAt, type DocumentationUnit } from "../workspace/index.js";
import { chapter } from "./chapters.js";
import { idsIn, type AdrId } from "./decisions.js";
import { CONSTRAINT_FIELDS, CONSTRAINT_TABLE, formColumns, formFields, formRows } from "./forms.js";
import { ENTRY, idOf } from "../entries/index.js";
import { perUnit } from "./memo.js";
import { systemOf } from "./system.js";
import { headerLine, headingsBelow, rowLine, says, textOf, type Field } from "./readers.js";

/** `CON-02` anywhere in a text: group 1 is the number, group 2 the text after it. */
/** The first word of an Imposed by cell; it stays English in every language. */
const IMPOSITION = /^(fixed|negotiable)(?![\p{L}\p{N}])/iu;
/** How an ADR-id key of a Shapes cell opens when it names a goal: `QG-`. */
const GOAL_KEY = idOf(ENTRY.goal.id, "");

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
    rest: textOf(rest),
  };
}

function read(unit: DocumentationUnit): Constraints | null {
  const located = unit.chapter("2");
  if (located === null) return null;
  const { page, pageName, section } = located;
  const subHeadings = headingsBelow(located);
  /** The sub-heading a line sits under; null directly under the chapter heading. */
  const headingOf = (line: number) => subHeadings.findLast((heading) => heading.line < line);
  const liftedHeading = subHeadings.find((heading) =>
    says(unit.labels, "constraints.lifted", heading.text),
  );
  const lifted = liftedHeading === undefined ? null : sectionAt(page, liftedHeading.line);
  const inLifted = (line: number): boolean => lifted !== null && contains(lifted, line);
  const categoryOf = (line: number): Category | null => {
    const text = headingOf(line)?.text ?? "";
    return CATEGORIES.find(([, key]) => says(unit.labels, key, text))?.[0] ?? null;
  };

  const found: (Constraint & { group: number })[] = [];
  const tableLines = new Set<number>();
  for (const table of page.tables) {
    const header = headerLine(table);
    if (!contains(section, header) || inLifted(header)) continue;
    for (const row of table.rows) tableLines.add(rowLine(row));
    const columns = formColumns(table, CONSTRAINT_TABLE, unit.labels);
    if (columns === null) continue;
    for (const row of formRows(table, columns)) {
      const id = conId(row.cell("id"));
      if (id === null) continue;
      const { line } = row;
      const imposedBy = row.text("imposedBy");
      const shapes = idsIn(row.cell("shapes"));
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
          adrs: shapes.filter(({ key }) => !key.startsWith(GOAL_KEY)),
          goals: shapes
            .filter(({ key }) => key.startsWith(GOAL_KEY))
            .map(({ id: goal, key }) => ({
              id: goal.toUpperCase(),
              number: Number(key.slice(GOAL_KEY.length)),
            })),
        },
        block: null,
        group: headingOf(line)?.line ?? 0,
      });
    }
  }

  const anchors = page.anchors
    .filter(
      ({ id, line }) =>
        ENTRY.constraint.id.anchor.test(id) &&
        contains(section, line) &&
        !inLifted(line) &&
        !tableLines.has(line),
    )
    .map(({ line }) => line)
    .toSorted((a, b) => a - b);
  for (const [index, line] of anchors.entries()) {
    const next = [anchors[index + 1], ...subHeadings.map((heading) => heading.line)].filter(
      (start): start is number => start !== undefined && start > line,
    );
    const end = Math.min(section.end, ...next);
    const titleLine = page.content.find((number) => number >= line && number < end);
    const id = conId(page.lines[(titleLine ?? line) - 1] ?? "");
    if (id === null) continue;
    const fields = formFields(page, line, end, CONSTRAINT_FIELDS, unit.labels);
    const block = {
      line,
      background: fields.background ?? null,
      consequence: fields.consequence ?? null,
    };
    const group = headingOf(line)?.line ?? 0;
    const row = found.find(
      (other) => other.group === group && other.number === id.number && other.block === null,
    );
    if (row === undefined) {
      found.push({
        id: id.id,
        number: id.number,
        line,
        category: categoryOf(line),
        title: id.rest,
        lifted: false,
        row: null,
        block,
        group,
      });
    } else {
      found.splice(found.indexOf(row), 1, { ...row, block });
    }
  }

  if (lifted !== null) {
    for (const line of page.content) {
      if (!contains(lifted, line) || line === liftedHeading?.line) continue;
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
        group: liftedHeading?.line ?? 0,
      });
    }
  }

  return {
    file: pageName,
    constraints: found
      .toSorted((a, b) => a.line - b.line)
      .map(({ group: _group, ...constraint }) => constraint),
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
