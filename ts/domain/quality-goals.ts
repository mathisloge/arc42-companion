/**
 * Chapter 1.2 Quality Goals of a unit, with the further goals and scenarios of chapter 10.
 *
 * The form is in skill-arc42-quality-goals.md section 5. The view finds 1.2 through the
 * unit's chapter map and reads its overview, pairwise table, per-goal blocks, reason lines
 * and withdrawn goals, or in a Subsystem documentation the "helps meet" list. Column
 * headers and field names are Labels of the unit, so a form in another language parses once
 * its Labels are recorded.
 *
 * A table is read only when every header cell is a Label of its form. Anything else in 1.2
 * is a chapter not in plugin form, which the content rules skip (check-rules.md section 5,
 * `chapters.ts`).
 *
 * The quality goal rules read this view, and the quality-scenario and ADR rules build on it:
 * `ranked` are the ranked goals, each with its overview row (Headline measure, Target) and
 * its block (Floor, Serves, Q42); `pairs`, `withdrawn`, `helpsMeet` and `reasons` are the
 * other parts of 1.2; `chapter10` is the `scenarios` view of chapter 10, from which the goal
 * rules read the further goals and the scenarios' Goal and Q42 fields; `defined` are the
 * numbers of the goals the unit defines.
 */
import { listItemText, plainText, sectionsBelow } from "../document/index.js";
import { contains, type ChapterSection, type DocumentationUnit } from "../workspace/index.js";
import { goalBlock, idHeadings, leadingNumber, type GoalBlock } from "./goal-blocks.js";
import { ENTRY, idOf, isSlug, numberIn } from "../entries/index.js";
import { chapter } from "./chapters.js";
import {
  formColumns,
  formRows,
  HELPS_TABLE,
  OVERVIEW_TABLE,
  PAIR_TABLE,
  type RowOf,
} from "./forms.js";
import { systemOf } from "./system.js";
import { backticked, compared, stakeholderAnchorIds, WITHDRAWN } from "./text.js";
import { perUnit } from "./memo.js";
import { chapterOutline } from "./outline.js";
import { headerLine, says, type Field } from "./readers.js";
import { scenarios, type ScenariosView } from "./scenarios.js";

export type { GoalBlock };

/** The ranks of the goals that decide conflicts: an open scenario under one is CR-QS-08, not CR-QS-09. */
export const TOP_RANKS = 2;

/** A row of the overview: a ranked goal with its Headline measure. */
export interface OverviewRow {
  readonly line: number;
  readonly id: string;
  readonly number: number;
  readonly name: string;
  readonly rank: number | null;
  readonly statement: string;
  /** The Headline measure cell in the *compared* form. */
  readonly headlineMeasure: string;
  /**
   * The Target at the end of the Headline measure (`measure: Target`) as rules compare it
   * (see `Field.text`); null when it has none.
   */
  readonly target: string | null;
}

/** A ranked goal: its overview row and its block. */
export interface RankedGoal {
  readonly id: string;
  readonly number: number;
  readonly name: string;
  readonly row: OverviewRow | null;
  readonly block: GoalBlock | null;
  /** The line of the overview row, or of the block when there is no row. */
  readonly line: number;
  /** The rank in the overview, else the one in the block. */
  readonly rank: number | null;
  /**
   * The Headline measure cell in the *compared* form; null when the goal has no overview row.
   */
  readonly headlineMeasure: string | null;
  /** The Floor field of the block; null when there is no such field. */
  readonly floor: Field | null;
  /** The stakeholder ids in Serves. */
  readonly serves: readonly string[];
  /** The Q42 tags. */
  readonly q42Tags: readonly string[];
}

/** A row of the pairwise table. */
export interface PairRow {
  readonly line: number;
  /** The numbers of the goals named in the Pair cell. */
  readonly pair: readonly number[];
  /** The number named in the Winner cell. */
  readonly winner: number | null;
  readonly winnerText: string;
  /** The Guarantee cell in the *compared* form; empty when it says nothing. */
  readonly guarantee: string;
}

/** A tombstone in the Withdrawn goals list. */
export interface Withdrawn {
  readonly line: number;
  readonly id: string;
  readonly number: number;
  readonly name: string;
  readonly reason: string;
  /** The id of the goal that replaces it, as `QG-<number>`. */
  readonly replacedBy: string | null;
}

/** A row of a Subsystem documentation's "helps meet" list. */
export interface HelpsMeet {
  readonly line: number;
  readonly id: string;
  readonly number: number;
  readonly how: string;
}

/** A line under the overview that names the stakeholders it gives a reason for. */
export interface Reason {
  readonly line: number;
  readonly text: string;
  readonly ids: readonly string[];
}

/**
 * Where a goal is defined: a ranked goal or a tombstone in 1.2, a further goal or a tombstone
 * in chapter 10.
 */
export interface GoalDefinition {
  /** As written, for example `QG-01`. */
  readonly id: string;
  readonly number: number;
  readonly name: string;
  readonly kind: "ranked" | "further" | "withdrawn";
  readonly file: string;
  readonly line: number;
  /**
   * The goal's block: a ranked goal's block in 1.2 (null when it has none), a further or
   * withdrawn goal's block in chapter 10; null for a tombstone in 1.2.
   */
  readonly block: GoalBlock | null;
}

/** The quality goals of one unit, as chapter 1.2 records them, and what chapter 10 adds. */
export interface QualityGoals {
  /** The page and heading line of 1.2; null when the unit maps no 1.2 or its page lacks it. */
  readonly section: { readonly file: string; readonly line: number } | null;
  /** The line of the overview's header row. */
  readonly overviewLine: number | null;
  /** The line of the pairwise table's header row. */
  readonly pairsLine: number | null;
  /** The ranked goals, in document order. */
  readonly ranked: readonly RankedGoal[];
  /** Every goal block of 1.2, also a duplicate's. */
  readonly blocks: readonly GoalBlock[];
  readonly pairs: readonly PairRow[];
  readonly reasons: readonly Reason[];
  readonly withdrawn: readonly Withdrawn[];
  readonly helpsMeet: readonly HelpsMeet[];
  /** The further goals and scenarios of chapter 10; null when the unit maps no chapter 10. */
  readonly chapter10: ScenariosView | null;
  /** The numbers of the goals the unit defines: ranked, and further goals that are not withdrawn. */
  readonly defined: ReadonlySet<number>;
  /**
   * Every goal definition a content rule may read: those of 1.2 by line while 1.2 is
   * readable, then those of chapter 10 while it is readable. A chapter that is Not yet
   * written or not in plugin form adds none, so a rule that reads both chapters needs no
   * `skipsOn` for either.
   */
  readonly definitions: readonly GoalDefinition[];
}

/** The definitions of a readable 1.2 and a readable chapter 10 (see `QualityGoals.definitions`). */
function definitionsOf(
  unit: DocumentationUnit,
  file: string | null,
  ranked: readonly RankedGoal[],
  withdrawn: readonly Withdrawn[],
  chapter10: ScenariosView | null,
): GoalDefinition[] {
  const define = (
    kind: GoalDefinition["kind"],
    where: string,
    { id, number, name, line }: Pick<GoalDefinition, "id" | "number" | "name" | "line">,
    block: GoalBlock | null,
  ): GoalDefinition => ({ id, number, name, kind, file: where, line, block });
  const in12 =
    file === null || chapter(unit, "1.2").availability !== "readable"
      ? []
      : [
          ...ranked.map((goal) => define("ranked", file, goal, goal.block)),
          ...withdrawn.map((goal) => define("withdrawn", file, goal, null)),
        ].toSorted((a, b) => a.line - b.line);
  const in10 =
    chapter10 === null || chapter(unit, "10").availability !== "readable"
      ? []
      : chapter10.goals.map((block) =>
          define(block.withdrawn ? "withdrawn" : "further", chapter10.file, block, block),
        );
  return [...in12, ...in10];
}

function overviewRow(row: RowOf<typeof OVERVIEW_TABLE>): OverviewRow | null {
  const goal = ENTRY.goal.id.title.exec(plainText(row.cell("goal")));
  if (goal === null) return null;
  const headlineMeasure = row.text("measure");
  const colon = headlineMeasure.lastIndexOf(": ");
  return {
    line: row.line,
    id: idOf(ENTRY.goal.id, goal[1] ?? ""),
    number: Number(goal[1]),
    name: goal[2] ?? "",
    rank: leadingNumber(row.cell("rank")),
    statement: row.cell("statement"),
    headlineMeasure,
    target: colon < 0 ? null : compared(headlineMeasure.slice(colon + 2)) || null,
  };
}

function pairRow(row: RowOf<typeof PAIR_TABLE>): PairRow {
  const named = plainText(row.cell("pair")).matchAll(ENTRY.goal.id.citedAll);
  const winnerText = plainText(row.cell("winner"));
  return {
    line: row.line,
    pair: [...named].map((id) => Number(id[1])),
    winner: numberIn(ENTRY.goal.id, winnerText),
    winnerText,
    guarantee: row.text("guarantee"),
  };
}

function helpsMeetRow(row: RowOf<typeof HELPS_TABLE>): HelpsMeet | null {
  const text = plainText(row.cell("goal"));
  const number = numberIn(ENTRY.goal.id, text);
  if (number === null) return null;
  const written = ENTRY.goal.id.cited.exec(text);
  return {
    line: row.line,
    id: idOf(ENTRY.goal.id, written?.[1] ?? ""),
    number,
    how: row.cell("how"),
  };
}

/** Pair each overview row with the block of the same number, in document order. */
function rankedGoals(rows: readonly OverviewRow[], blocks: readonly GoalBlock[]): RankedGoal[] {
  const byNumber = new Map<number, { rows: OverviewRow[]; blocks: GoalBlock[] }>();
  const entry = (number: number): { rows: OverviewRow[]; blocks: GoalBlock[] } => {
    const found = byNumber.get(number) ?? { rows: [], blocks: [] };
    byNumber.set(number, found);
    return found;
  };
  for (const row of rows) entry(row.number).rows.push(row);
  for (const block of blocks) entry(block.number).blocks.push(block);
  const goals: RankedGoal[] = [];
  for (const [number, found] of byNumber) {
    for (let index = 0; index < Math.max(found.rows.length, found.blocks.length); index += 1) {
      const row = found.rows[index] ?? null;
      const block = found.blocks[index] ?? null;
      const written = row ?? block;
      if (written === null) continue;
      goals.push({
        id: written.id,
        number,
        name: written.name,
        row,
        block,
        line: written.line,
        rank: row?.rank ?? block?.blockRank ?? null,
        headlineMeasure: row === null ? null : row.headlineMeasure,
        floor: block?.fields.floor ?? null,
        serves: block?.serves ?? [],
        q42Tags: block?.q42Tags ?? [],
      });
    }
  }
  return goals.toSorted((a, b) => a.line - b.line);
}

/** The stakeholder ids a line names: `sh-` anchors and backticked slugs. */
function stakeholderIds(text: string): string[] {
  const ids = [...stakeholderAnchorIds(text), ...backticked(text).filter(isSlug)];
  return [...new Set(ids)];
}

/**
 * The lines before the first goal block that name stakeholders: the lines of the paragraphs
 * and field lines of the chapter's sections up to the section of its first goal block.
 */
function reasonsIn(
  located: ChapterSection,
  unit: DocumentationUnit,
  blocks: readonly GoalBlock[],
): Reason[] {
  const { page } = located;
  const goalLines = new Set(blocks.map(({ line }) => line));
  const outline = chapterOutline(unit, located);
  const sections = [outline, ...sectionsBelow(outline)];
  const first = sections.findIndex(({ heading }) => goalLines.has(heading?.line ?? 0));
  const lines = new Set(
    sections
      .slice(0, first === -1 ? sections.length : first)
      .flatMap((section) => section.blocks)
      .filter(
        (block) => block.kind === "paragraph" || (block.kind === "field" && block.row === null),
      )
      .flatMap(({ start, end }) => Array.from({ length: end - start + 1 }, (_, i) => start + i)),
  );
  return [...lines].flatMap((number) => {
    const line = (page.lines[number - 1] ?? "").trim();
    if (line === "") return [];
    const ids = stakeholderIds(line);
    return ids.length === 0 ? [] : [{ line: number, text: line, ids }];
  });
}

/** The tombstones in the Withdrawn goals list. */
function withdrawnIn(located: ChapterSection, unit: DocumentationUnit): Withdrawn[] {
  const { page, section } = located;
  const list = sectionsBelow(section).find(({ heading }) =>
    says(unit.labels, "quality-goals.withdrawn-goals", heading?.text ?? ""),
  );
  if (list === undefined) return [];
  const { start, end } = list;
  const replaced = new RegExp(
    `\\s*${RegExp.escape(unit.labels.text("quality-goals.replaced-by").trim())}\\s*:\\s*(.*)$`,
    "iu",
  );
  return page.prose.flatMap((number): Withdrawn[] => {
    const item = start < number && number < end ? listItemText(page.lines[number - 1] ?? "") : null;
    const goal = item === null ? null : ENTRY.goal.id.title.exec(plainText(item));
    if (goal === null) return [];
    const [name = "", ...rest] = (goal[2] ?? "").split(":");
    const afterName = rest.join(":").trim();
    let reason = WITHDRAWN.exec(afterName)?.[1] ?? afterName;
    let replacedBy: string | null = null;
    const found = replaced.exec(reason);
    if (found !== null) {
      reason = reason.slice(0, found.index).replace(/[. ]+$/u, "");
      const successor = numberIn(ENTRY.goal.id, found[1] ?? "");
      replacedBy = successor === null ? null : idOf(ENTRY.goal.id, successor);
    }
    return [
      {
        line: number,
        id: idOf(ENTRY.goal.id, goal[1] ?? ""),
        number: Number(goal[1]),
        name: name.trim().replace(/^`+|`+$/gu, ""),
        reason,
        replacedBy,
      },
    ];
  });
}

function read(unit: DocumentationUnit): QualityGoals {
  const chapter10 = scenarios(unit);
  const further = chapter10?.goals.filter((goal) => !goal.withdrawn) ?? [];
  const located = unit.chapter("1.2");
  if (located === null) {
    return {
      section: null,
      overviewLine: null,
      pairsLine: null,
      ranked: [],
      blocks: [],
      pairs: [],
      reasons: [],
      withdrawn: [],
      helpsMeet: [],
      chapter10,
      defined: new Set(further.map((goal) => goal.number)),
      definitions: definitionsOf(unit, null, [], [], chapter10),
    };
  }
  const { page, section } = located;
  const rows: OverviewRow[] = [];
  const pairs: PairRow[] = [];
  const helpsMeet: HelpsMeet[] = [];
  let overviewLine: number | null = null;
  let pairsLine: number | null = null;
  for (const table of page.tables) {
    const header = headerLine(table);
    if (!contains(section, header)) continue;
    const overview = formColumns(table, OVERVIEW_TABLE, unit.labels);
    const pairwise = formColumns(table, PAIR_TABLE, unit.labels);
    const helps = formColumns(table, HELPS_TABLE, unit.labels);
    if (overview !== null) {
      overviewLine ??= header;
      rows.push(...formRows(table, overview).flatMap((row) => overviewRow(row) ?? []));
    } else if (pairwise !== null) {
      pairsLine ??= header;
      pairs.push(...formRows(table, pairwise).map(pairRow));
    } else if (helps !== null) {
      helpsMeet.push(...formRows(table, helps).flatMap((row) => helpsMeetRow(row) ?? []));
    }
  }
  const blocks = idHeadings(located, ENTRY.goal.id.title).map(({ line, match }) =>
    goalBlock(located, unit, line, match, match[2] ?? ""),
  );
  const ranked = rankedGoals(rows, blocks);
  const withdrawn = withdrawnIn(located, unit);
  return {
    section: { file: located.pageName, line: located.heading.line },
    overviewLine,
    pairsLine,
    ranked,
    blocks,
    pairs,
    reasons: reasonsIn(located, unit, blocks),
    withdrawn,
    helpsMeet,
    chapter10,
    defined: new Set([...ranked, ...further].map((goal) => goal.number)),
    definitions: definitionsOf(unit, located.pageName, ranked, withdrawn, chapter10),
  };
}

/** The unit's 1.2 and the goals and scenarios of its chapter 10. */
export const qualityGoals = perUnit(read);

/**
 * Whether a goal with this number is defined for the unit: in its own 1.2 or chapter 10 or,
 * for a Subsystem documentation, in its System documentation. null when that cannot be told:
 * the System documentation was not reached (CR-LNK-08 reports that), or the goal is in none of
 * the goal chapters and one of them is written but not in plugin form (CR-SET-06 reports that).
 * A goal chapter that is Not yet written defines no goal, so a missing goal is `false` then.
 */
export function definesGoal(unit: DocumentationUnit, number: number): boolean | null {
  if (qualityGoals(unit).defined.has(number)) return true;
  if (unit.record.mode === "subsystem") {
    const system = systemOf(unit);
    return system === null ? null : definesGoal(system, number);
  }
  const notInForm = (key: "1.2" | "10") => chapter(unit, key).availability === "not-in-form";
  return notInForm("1.2") || notInForm("10") ? null : false;
}

/** What a goal is: ranked (with its rank, if it has one) or a further goal. */
export type GoalKind =
  { readonly kind: "ranked"; readonly rank: number | null } | { readonly kind: "further" };

/**
 * The goal with this number, as the unit defines it. A Subsystem documentation defines none,
 * so its goals are looked up in its System documentation; null when no goal has the number,
 * or the System documentation was not reached (CR-LNK-08 reports that).
 */
export function goalKind(unit: DocumentationUnit, number: number): GoalKind | null {
  const { ranked, chapter10 } = qualityGoals(unit);
  const goal = ranked.find((found) => found.number === number);
  if (goal !== undefined) return { kind: "ranked", rank: goal.rank };
  if (chapter10?.goals.some((found) => found.number === number && !found.withdrawn) === true) {
    return { kind: "further" };
  }
  const system = systemOf(unit);
  return system === null ? null : goalKind(system, number);
}
