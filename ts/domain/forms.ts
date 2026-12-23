/**
 * The strict forms of the chapters Check rules parse, as CR-SET-06 recognises them.
 *
 * A chapter is in plugin form when its section holds the fixed elements its form is read
 * from: a table whose header cells are all Labels of the form with the required ones
 * present, field names, or an id anchor. Texts are the unit's Labels (English plus its
 * `labels:`), so a form in another language is recognised once its Labels are recorded.
 * Recognising a form is not parsing it; the readers of the forms decide what is wrong
 * with a form that is recognised. Both compare written texts with Labels through
 * `labelForm`, and the table forms are declared here once: the check and every reader match
 * a table through `formColumns`, so a header the check recognises is one the readers read.
 * A reader takes a table's rows as `FormRow`s (`formTables`, `formRows`): cells by the form's
 * column names, type-checked, and `text` as the one form a compared cell is read in.
 */
import {
  rowLine,
  type Cell,
  type Page,
  type Row,
  type Section,
  type Table,
} from "../document/index.js";
import {
  contains,
  type ChapterKey,
  type ChapterSection,
  type DocumentationUnit,
} from "../workspace/index.js";
import type { Labels } from "../labels/index.js";
import { ENTRY, entryKindIn, entryKindOf, type EntryKind } from "../entries/index.js";
import { body, fieldsBetween, headerLine, type Columns, type Field, type Span } from "./readers.js";
import { compared, labelForm } from "./text.js";

/**
 * A table of a strict form, the one declaration both CR-SET-06 and the form's reader use.
 * `columns` maps each column's name to its Label key, required columns first; `required`
 * names the columns that must all be there, the others may be. A leading table starts with
 * its required columns, in order, and may go on with any cells.
 */
export interface TableForm<Name extends string = string> {
  readonly columns: Readonly<Record<Name, string>>;
  /** The column names, in the order `columns` declares them. */
  readonly names: readonly Name[];
  readonly required: readonly Name[];
  readonly leading?: true;
  /** The Entry kind of its rows; absent for a table whose rows are no Entries. */
  readonly entry?: EntryKind;
}

/** A table form whose columns are all required except `optional`. */
function tableForm<const Shape extends Record<string, string>>(
  columns: Shape,
  {
    optional = [],
    leading,
    entry,
  }: { optional?: readonly (keyof Shape & string)[]; leading?: true; entry?: EntryKind } = {},
): TableForm<keyof Shape & string> {
  const names = Object.keys(columns) as (keyof Shape & string)[];
  const required = names.filter((name) => !optional.includes(name));
  return {
    columns,
    names,
    required,
    ...(leading === true ? { leading } : {}),
    ...(entry === undefined ? {} : { entry }),
  };
}

/**
 * The fields of a strict form, the one declaration both CR-SET-06 and the form's reader use.
 * `syntax` is how the form writes them (documentation-structure.md section 12, *Field
 * syntax*): `block`, a field table (Markdown) or a description list (AsciiDoc); `line`, Label
 * lines, never a table. `fields` maps each field's name to its Label key, in the order of the form;
 * `required` names the fields CR-SET-06 recognises the form by.
 */
export interface FieldForm<Name extends string = string> {
  readonly syntax: "block" | "line";
  readonly fields: Readonly<Record<Name, string>>;
  readonly names: readonly Name[];
  readonly required: readonly Name[];
}

function fieldForm<const Shape extends Record<string, string>>(
  syntax: FieldForm["syntax"],
  fields: Shape,
  required: readonly (keyof Shape & string)[] = [],
): FieldForm<keyof Shape & string> {
  const names = Object.keys(fields) as (keyof Shape & string)[];
  return { syntax, fields, names, required };
}

/** The fields of an ADR (chapter 9 or an ADR page). */
export const ADR_FIELDS = fieldForm(
  "block",
  {
    status: "adr.status",
    supersededBy: "adr.superseded-by",
    date: "adr.date",
    winningGoal: "adr.winning-goal",
    deviatesFrom: "adr.deviates-from",
    workItems: "adr.work-items",
  },
  ["status"],
);

/**
 * The ADR fields a custom ADR template file must write (CR-SET-10): all but the optional
 * Work items.
 */
export const ADR_TEMPLATE_FIELDS = ADR_FIELDS.names.filter((name) => name !== "workItems");

/** The name of a field of the field form `Wanted` (`FieldOf<typeof ADR_FIELDS>`). */
export type FieldOf<Wanted> = Wanted extends FieldForm<infer Name> ? Name : never;

/** The fields of a quality scenario (chapter 10). */
export const SCENARIO_FIELDS = fieldForm(
  "block",
  {
    goal: "scenario.goal",
    q42: "scenario.q42",
    kind: "scenario.kind",
    headline: "scenario.headline",
    source: "scenario.source",
    stimulus: "scenario.stimulus",
    environment: "scenario.environment",
    artifact: "scenario.artifact",
    response: "scenario.response",
    measure: "scenario.measure",
    target: "scenario.target",
    floor: "scenario.floor",
    state: "scenario.state",
    see: "scenario.see",
    replacedBy: "scenario.replaced-by",
  },
  ["goal", "state"],
);

/** The fields of a quality goal's block (1.2, and a further goal in chapter 10). */
export const GOAL_BLOCK_FIELDS = fieldForm("block", {
  rank: "quality-goals.rank",
  statement: "quality-goals.statement",
  why: "quality-goals.why",
  serves: "quality-goals.serves",
  q42: "quality-goals.q42",
  floor: "quality-goals.floor",
  "not-this-goal": "quality-goals.not-this-goal",
  scenarios: "quality-goals.scenarios",
});

/** The fields of a Risk item (chapter 11). */
export const RISK_FIELDS = fieldForm("block", {
  kind: "risk.kind",
  priority: "risk.priority",
  status: "risk.status",
  source: "risk.source",
  workItems: "risk.work-items",
});

/** The fields of a block entry (chapter 5). */
export const BLOCK_FIELDS = fieldForm("block", {
  responsibility: "building-block.responsibility",
  interfaces: "building-block.interfaces",
  code: "building-block.code",
  whyRefined: "building-block.why-refined",
});

/** The field of a runtime scenario (chapter 6). */
export const RUNTIME_FIELDS = fieldForm("block", { whyKept: "runtime.why-kept" });

/** The fields of a constraint's detail block (chapter 2). */
export const CONSTRAINT_FIELDS = fieldForm("line", {
  background: "constraints.background",
  consequence: "constraints.consequence",
});

/**
 * The fields of a form an Entry or a section writes, by name, in the form's syntax; a field it
 * does not write is left out. CR-SET-06 recognises the form through the same reading.
 */
export function formFields<Name extends string>(
  span: Span,
  { syntax, fields, names }: FieldForm<Name>,
  labels: Labels,
): Partial<Record<Name, Field>> {
  const written = fieldsBetween(span, syntax);
  const found: Partial<Record<Name, Field>> = {};
  for (const name of names) {
    const field = written.get(labelForm(labels.text(fields[name])));
    if (field !== undefined) found[name] = field;
  }
  return found;
}

/** 1.1's Success line, by which a System or Single-repo documentation's 1.1 is recognised. */
const PURPOSE_SUCCESS_LINE = fieldForm("line", { success: "purpose.success" }, ["success"]);

/** A subsystem's 1.1 line linking its system's purpose. */
const PURPOSE_SYSTEM_LINE = fieldForm("line", { system: "purpose.system" }, ["system"]);

/** A subsystem's chapter 5 up-link to its level-1 entry in the System documentation. */
const LEVEL_ONE_UP_LINK = fieldForm("line", { entry: "building-block.level-1-entry" }, ["entry"]);

/** What a chapter's section holds when it is in its strict form. */
interface Form {
  /** One table for each table form. */
  tables?: readonly TableForm[];
  /** A field form whose required fields the section writes. */
  fields?: FieldForm;
  /** The Entry kind whose anchor an entry carries. */
  anchor?: EntryKind;
  /** Instead of `anchor`, a link to such an anchor elsewhere (a subsystem linking system concepts). */
  orLinkTo?: EntryKind;
  /** The Label key a content line of the section opens with, read as text (a lead-in line). */
  leadIn?: string;
}

type FormKey =
  "1.1" | "1.2" | "1.3" | "2" | "3" | "4" | "5" | "6" | "7" | "8" | "9" | "10" | "11" | "12";

/** The summary table of each category of chapter 2. */
export const CONSTRAINT_TABLE = tableForm(
  {
    id: "constraints.id",
    constraint: "constraints.constraint",
    imposedBy: "constraints.imposed-by",
    shapes: "constraints.shapes",
  },
  { entry: ENTRY.constraint },
);

/** The 1.3 table that defines stakeholders. */
export const ROLE_TABLE = tableForm(
  {
    id: "stakeholders.id",
    role: "stakeholders.role",
    concerns: "stakeholders.concerns",
    expectations: "stakeholders.expectations",
    contact: "stakeholders.contact",
    approval: "stakeholders.approval-relevance",
  },
  { optional: ["contact", "approval"], entry: ENTRY.stakeholder },
);

/** A subsystem's 1.3 table that refers to its system's stakeholders. */
export const SYSTEM_STAKEHOLDER_TABLE = tableForm(
  {
    stakeholder: "stakeholders.stakeholder",
    concerns: "stakeholders.concerns-here",
    expectations: "stakeholders.expectations-here",
  },
  { entry: ENTRY.stakeholder },
);

/** The 1.2 overview of the ranked goals. */
export const OVERVIEW_TABLE = tableForm(
  {
    rank: "quality-goals.rank",
    goal: "quality-goals.goal",
    statement: "quality-goals.statement",
    measure: "quality-goals.headline-measure",
  },
  { entry: ENTRY.goal },
);

/** A subsystem's 1.2 table of how it helps its system's goals. */
export const HELPS_TABLE = tableForm(
  { goal: "quality-goals.goal", how: "quality-goals.how" },
  { entry: ENTRY.goal },
);

/**
 * The chapter 3 interface table; a subsystem's rows link the home of each Shared element.
 * Without the column Started by it is in its former form, one row per partner. A row whose
 * Interface cell names no interface is the Entry of its partner (`outline.ts`).
 */
export const CONTEXT_TABLE = tableForm(
  {
    partner: "context.partner",
    input: "context.input",
    output: "context.output",
    interface: "context.interface",
    startedBy: "context.started-by",
  },
  { optional: ["interface", "startedBy"], entry: ENTRY.partner },
);

/** The chapter 7 node table, one per environment. */
export const NODE_TABLE = tableForm(
  {
    node: "deployment.node",
    runs: "deployment.runs",
    why: "deployment.why",
  },
  { entry: ENTRY.node },
);

/** A chapter 12 term table: Term and Definition first, Avoid anywhere after, other columns kept. */
export const TERM_TABLE = tableForm(
  { term: "glossary.term", definition: "glossary.definition", avoid: "glossary.avoid" },
  { optional: ["avoid"], leading: true, entry: ENTRY.term },
);

/*
 * Tables the readers take rows from that no chapter's recognition asks for: the check does
 * not require them, but a reader still matches them through `formColumns`.
 */

/** The 1.2 table of pairwise trade-offs between the ranked goals. */
export const PAIR_TABLE = tableForm({
  pair: "quality-goals.pair",
  "trade-off": "quality-goals.trade-off",
  winner: "quality-goals.winner",
  guarantee: "quality-goals.guarantee",
});

/** The 3.2 table of the technical context. */
export const TECHNICAL_TABLE = tableForm({
  interface: "context.interface",
  channel: "context.channel",
});

/** The former 3.2 table, by partner. */
export const FORMER_TECHNICAL_TABLE = tableForm({
  partner: "context.partner",
  channel: "context.channel",
});

/** The level-1 *Interfaces* table of chapter 5. */
export const INTERFACE_TABLE = tableForm(
  {
    interface: "interfaces.interface",
    startedBy: "interfaces.started-by",
    with: "interfaces.with",
    data: "interfaces.data",
  },
  { entry: ENTRY.interface },
);

/** The former *Interfaces* table: From named the block that sends, not the one that starts. */
export const FORMER_INTERFACE_TABLE = tableForm(
  {
    interface: "interfaces.interface",
    from: "interfaces.from",
    to: "interfaces.to",
    data: "interfaces.data",
  },
  { entry: ENTRY.interface },
);

/** A Fitness functions table of chapter 10. */
export const FITNESS_TABLE = tableForm({
  function: "quality-scenarios.fitness-function",
  scenarios: "quality-scenarios.scenarios",
  runs: "quality-scenarios.runs",
  "failure-path": "quality-scenarios.failure-path",
});

/** The 1.4 legend of the Diagram guide: Class and Meaning first, any cells after. */
export const LEGEND_TABLE = tableForm(
  { class: "diagram-guide.class", meaning: "diagram-guide.meaning" },
  { leading: true },
);

/** The 1.4 avoid table of the Writing guide: Word and Replacement first, any cells after. */
export const AVOID_TABLE = tableForm(
  { word: "writing.avoid.word", replacement: "writing.avoid.replacement" },
  { leading: true },
);

/** The chapter 12 table that maps the unit's own quality tags to Q42 tags. */
export const TAGS_TABLE = tableForm({
  own: "q42-tags.own-tag",
  q42: "q42-tags.q42-tag",
  page: "q42-tags.q42-page",
});

/**
 * Per chapter key: the form of a System or Single-repo documentation, then the form of a
 * Subsystem documentation. Chapters 1.1 (purpose skill), 1.2 (quality-goals skill), 1.3
 * (stakeholders skill), 2 (constraints skill), 3, 6 and 7 (views skill, 6 read from its
 * scenarios' `rs-<n>` anchors), 4 (decisions skill, read from its Approaches' `sa-<n>`
 * anchors), 8 (concepts skill, read from its concepts' `concept-` anchors; a subsystem's
 * chapter 8 may hold only links to its system's concepts), 10 (quality-scenarios skill),
 * 11 (risks skill, read from its items' `risk-<n>` anchors) and 12 (glossary skill) are the
 * plugin's own; 5 and 9 are user-owned forms (documentation-structure.md
 * section 12). 1.1 is read from its required Label: Success, or in a subsystem the line
 * linking the system's purpose. A subsystem's chapter 2 opens with its inherits line and may
 * hold no local constraint.
 */
const FORMS: Readonly<Record<FormKey, readonly [system: Form, subsystem: Form]>> = {
  "1.1": [{ fields: PURPOSE_SUCCESS_LINE }, { fields: PURPOSE_SYSTEM_LINE }],
  "2": [{ tables: [CONSTRAINT_TABLE] }, { leadIn: "constraints.inherits" }],
  "1.2": [{ tables: [OVERVIEW_TABLE] }, { tables: [HELPS_TABLE] }],
  "1.3": [{ tables: [ROLE_TABLE] }, { tables: [SYSTEM_STAKEHOLDER_TABLE, ROLE_TABLE] }],
  "3": [{ tables: [CONTEXT_TABLE] }, { tables: [CONTEXT_TABLE] }],
  "4": [{ anchor: ENTRY.approach }, { anchor: ENTRY.approach }],
  "5": [{ anchor: ENTRY.block }, { fields: LEVEL_ONE_UP_LINK }],
  "6": [{ anchor: ENTRY.runtime }, { anchor: ENTRY.runtime }],
  "7": [{ tables: [NODE_TABLE] }, { tables: [NODE_TABLE] }],
  "8": [{ anchor: ENTRY.concept }, { anchor: ENTRY.concept, orLinkTo: ENTRY.concept }],
  "9": [{ fields: ADR_FIELDS }, { fields: ADR_FIELDS }],
  "10": [{ fields: SCENARIO_FIELDS }, { fields: SCENARIO_FIELDS }],
  "11": [{ anchor: ENTRY.risk }, { anchor: ENTRY.risk }],
  "12": [{ tables: [TERM_TABLE] }, { tables: [TERM_TABLE] }],
};

function hasForm(key: ChapterKey): key is FormKey {
  return Object.hasOwn(FORMS, key);
}

/**
 * Whether a written chapter's section is in the strict form of its chapter; null when the
 * chapter has no strict form. `chapters.ts` asks this only of written chapters.
 */
export function recognised(
  key: ChapterKey,
  located: ChapterSection,
  unit: DocumentationUnit,
): boolean | null {
  return hasForm(key) ? holdsForm(key, located, unit) : null;
}

/** Whether the chapter's section is in the strict form of its chapter. */
function holdsForm(
  key: FormKey,
  { page, section }: ChapterSection,
  unit: DocumentationUnit,
): boolean {
  const [system, subsystem] = FORMS[key];
  const form = unit.record.mode === "subsystem" ? subsystem : system;
  const tables = page.tables.filter((table) => contains(section, headerLine(table)));
  const holdsFields = (wanted: FieldForm): boolean => {
    const found = formFields(section, wanted, unit.labels);
    return wanted.required.every((name) => found[name] !== undefined);
  };
  const holdsTables = (form.tables ?? []).every((wanted) =>
    tables.some((table) => formColumns(table, wanted, unit.labels) !== null),
  );
  const leadIn = form.leadIn === undefined ? null : labelForm(unit.labels.text(form.leadIn));
  const holdsLeadIn =
    leadIn === null ||
    page.content.some(
      (line) => contains(section, line) && labelForm(page.lines[line - 1] ?? "").startsWith(leadIn),
    );
  return (
    holdsTables &&
    (form.fields === undefined || holdsFields(form.fields)) &&
    (holdsAnchor(form, page.anchors, section) || linksTo(form, page.links, section)) &&
    holdsLeadIn
  );
}

/**
 * The columns of a table in the table form, the one test both CR-SET-06 and the readers
 * apply; null when the table is not in it. A leading form's header starts with its required
 * columns, in order, and may hold each other column of the form anywhere after them, among
 * any cells. Any other form's header cells are all columns of the form, with each required
 * one there; a column written twice is read from its first cell. A reader that needs fewer
 * columns than the form asks for passes the form with fewer `required`.
 */
export function formColumns<Name extends string>(
  table: Table,
  { columns, names, required, leading }: TableForm<Name>,
  labels: Labels,
): Columns<Name> | null {
  const header = table.header.cells.map(({ text }) => labelForm(text));
  const named = names.map((name): [name: Name, text: string] => [
    name,
    labelForm(labels.text(columns[name])),
  ]);
  const found = new Map<Name, number>();
  if (leading === true) {
    const lead = named.filter(([name]) => required.includes(name));
    if (lead.some(([, text], index) => header[index] !== text)) return null;
    for (const [index, [name]] of lead.entries()) found.set(name, index);
    for (const [name, text] of named) {
      if (found.has(name)) continue;
      const index = header.indexOf(text, lead.length);
      if (index !== -1) found.set(name, index);
    }
    return found;
  }
  const nameOf = new Map(named.map(([name, text]) => [text, name]));
  for (const [index, text] of header.entries()) {
    const name = nameOf.get(text);
    if (name === undefined) return null;
    if (!found.has(name)) found.set(name, index);
  }
  return required.every((name) => found.has(name)) ? found : null;
}

/** A row of a table in a table form, its cells by the form's column names. */
export interface FormRow<Name extends string = string> {
  /** Every cell of the row, as written, in table order. */
  readonly cells: readonly Cell[];
  /** The line of its first cell. */
  readonly line: number;
  /** The cell in the column, with its line; null when the table lacks the column. */
  at(name: Name): Cell | null;
  /** Whether the table has the column (an optional column may be left out). */
  has(name: Name): boolean;
  /** The cell in the column, trimmed, as written; empty when the table lacks the column. */
  cell(name: Name): string;
  /**
   * The cell as rules compare it: links read as their text, then as `Field.text`. Empty
   * when the cell says nothing or the table lacks the column.
   */
  text(name: Name): string;
}

/** A row of a table in the table form `Form` (`RowOf<typeof ROLE_TABLE>`). */
export type RowOf<Wanted> = Wanted extends TableForm<infer Name> ? FormRow<Name> : never;

/** The rows of a table in a table form that hold text, read through its columns. */
export function formRows<Name extends string>(
  table: Table,
  columns: Columns<Name>,
): FormRow<Name>[] {
  return body(table).map((row) => formRow(row, columns));
}

/** A row of a table read through its columns. */
function formRow<Name extends string>(row: Row, columns: Columns<Name>): FormRow<Name> {
  const at = (name: Name): Cell | null => {
    const index = columns.get(name);
    return index === undefined ? null : (row.cells[index] ?? null);
  };
  const cell = (name: Name): string => at(name)?.text.trim() ?? "";
  return {
    cells: row.cells,
    line: rowLine(row),
    at,
    has: (name) => columns.has(name),
    cell,
    text: (name) => compared(cell(name)),
  };
}

/**
 * A table row Entry's row read in a table form, through its table's columns; null when its
 * table is not in the form.
 */
export function formRowOf<Name extends string>(
  { table, row }: { readonly table: Table; readonly row: Row },
  form: TableForm<Name>,
  labels: Labels,
): FormRow<Name> | null {
  const columns = formColumns(table, form, labels);
  return columns === null ? null : formRow(row, columns);
}

/** A table of a page in a table form: its header line, its columns and the rows that hold text. */
export interface FormTable<Name extends string = string> {
  readonly table: Table;
  readonly header: number;
  readonly columns: Columns<Name>;
  readonly rows: readonly FormRow<Name>[];
}

/** The tables of a page whose header row sits in `region` and that are in the form (`formColumns`). */
export function formTables<Name extends string>(
  page: Page,
  region: Section,
  form: TableForm<Name>,
  labels: Labels,
): FormTable<Name>[] {
  return page.tables.flatMap((table) => {
    const header = headerLine(table);
    const found = contains(region, header) ? formColumns(table, form, labels) : null;
    return found === null ? [] : [{ table, header, columns: found, rows: formRows(table, found) }];
  });
}

/** Whether the section links an anchor `orLinkTo` names (the fragment after `#`). */
function linksTo(
  { orLinkTo }: Form,
  links: readonly { target: string; line: number }[],
  section: ChapterSection["section"],
): boolean {
  if (orLinkTo === undefined) return false;
  return links.some(({ target, line }) => {
    const hash = target.indexOf("#");
    return (
      hash !== -1 && entryKindOf(target.slice(hash + 1)) === orLinkTo && contains(section, line)
    );
  });
}

/** Whether the section holds an id anchor of the form's entries (the first line of each id counts). */
function holdsAnchor(
  form: Form,
  anchors: readonly { id: string; line: number }[],
  section: ChapterSection["section"],
): boolean {
  const { anchor } = form;
  if (anchor === undefined) return true;
  const firstLines = new Map<string, number>();
  for (const { id, line } of anchors)
    firstLines.set(id, Math.min(line, firstLines.get(id) ?? line));
  return [...firstLines].some(
    ([id, line]) => entryKindOf(id) === anchor && contains(section, line),
  );
}

/**
 * Every table form, those whose rows are Entries first. The rows of a form missing here would
 * get the one kind of their chapter (`rowKindOf`).
 */
const TABLE_FORMS: readonly TableForm[] = [
  CONSTRAINT_TABLE,
  ROLE_TABLE,
  SYSTEM_STAKEHOLDER_TABLE,
  OVERVIEW_TABLE,
  HELPS_TABLE,
  CONTEXT_TABLE,
  NODE_TABLE,
  TERM_TABLE,
  INTERFACE_TABLE,
  FORMER_INTERFACE_TABLE,
  PAIR_TABLE,
  TECHNICAL_TABLE,
  FORMER_TECHNICAL_TABLE,
  FITNESS_TABLE,
  LEGEND_TABLE,
  AVOID_TABLE,
  TAGS_TABLE,
];

/**
 * The Entry kind of a table's anchorless rows (documentation-structure.md section 6, *Kind of
 * an anchorless Entry*): the kind of the table form that holds them, matched on the unit's
 * Labels; else the one kind of the chapter that holds the table. A form whose rows are no
 * Entries gives none, and so does a table outside a unit. A column header never names a kind.
 */
export function rowKindOf(
  table: Table,
  chapter: string | null,
  labels: Labels | null,
): EntryKind | null {
  const form =
    labels === null
      ? undefined
      : TABLE_FORMS.find((each) => formColumns(table, each, labels) !== null);
  if (form !== undefined) return form.entry ?? null;
  return chapter === null ? null : entryKindIn(chapter);
}
