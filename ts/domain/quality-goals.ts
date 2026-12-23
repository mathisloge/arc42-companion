/**
 * Chapter 1.2 Quality Goals of a unit, and the goals it defines there and in chapter 10.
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
 * other parts of 1.2. A goal is defined in 1.2 or, a further goal, in chapter 10:
 * `goalDefinitions`, `definedGoals`, `definesGoal` and `goalKind` answer over both.
 */
import { listItemText, plainText, sectionsBelow } from "../document/index.js";
import type { ChapterSection, DocumentationUnit } from "../workspace/index.js";
import { goalBlock, leadingNumber, type GoalBlock } from "./goal-blocks.js";
import { ENTRY, idOf, isSlug, numberIn } from "../entries/index.js";
import { chapterReader, undecided } from "./chapters.js";
import {
  formTables,
  HELPS_TABLE,
  OVERVIEW_TABLE,
  PAIR_TABLE,
  type RowOf,
  type TableForm,
} from "./forms.js";
import { systemOf } from "./system.js";
import { backticked, compared, stakeholderAnchorIds, WITHDRAWN } from "./text.js";
import { perUnit } from "./memo.js";
import { chapterOutline, idEntriesIn } from "./outline.js";
import { says, type Field } from "./readers.js";
import { scenarios } from "./scenarios.js";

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

/** The quality goals of one unit, as chapter 1.2 records them. */
export interface QualityGoals {
  /** The page holding 1.2, relative to the unit folder. */
  readonly file: string;
  /** The line of its heading. */
  readonly line: number;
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

function read(unit: DocumentationUnit, located: ChapterSection): QualityGoals {
  const { page, section } = located;
  const tablesOf = <Name extends string>(form: TableForm<Name>) =>
    formTables(page, section, form, unit.labels);
  const overviews = tablesOf(OVERVIEW_TABLE);
  const pairTables = tablesOf(PAIR_TABLE);
  const rows = overviews.flatMap((table) => table.rows.flatMap((row) => overviewRow(row) ?? []));
  const pairs = pairTables.flatMap((table) => table.rows.map(pairRow));
  const helpsMeet = tablesOf(HELPS_TABLE).flatMap((table) =>
    table.rows.flatMap((row) => helpsMeetRow(row) ?? []),
  );
  const overviewLine = overviews[0]?.header ?? null;
  const pairsLine = pairTables[0]?.header ?? null;
  const blocks = idEntriesIn(chapterOutline(unit, located), ENTRY.goal).map((entry) =>
    goalBlock(entry, unit, entry.titleId.rest),
  );
  return {
    file: located.pageName,
    line: located.heading.line,
    overviewLine,
    pairsLine,
    ranked: rankedGoals(rows, blocks),
    blocks,
    pairs,
    reasons: reasonsIn(located, unit, blocks),
    withdrawn: withdrawnIn(located, unit),
    helpsMeet,
  };
}

/** The unit's 1.2. */
export const qualityGoals = chapterReader("1.2", read);

/**
 * Every goal definition a content rule may read: those of 1.2 by line, then those of chapter
 * 10, each while its chapter is readable.
 */
export const goalDefinitions = perUnit((unit: DocumentationUnit): readonly GoalDefinition[] => {
  const goals = qualityGoals(unit);
  const chapter10 = scenarios(unit);
  const define = (
    kind: GoalDefinition["kind"],
    file: string,
    { id, number, name, line }: Pick<GoalDefinition, "id" | "number" | "name" | "line">,
    block: GoalBlock | null,
  ): GoalDefinition => ({ id, number, name, kind, file, line, block });
  const in12 =
    goals === null
      ? []
      : [
          ...goals.ranked.map((goal) => define("ranked", goals.file, goal, goal.block)),
          ...goals.withdrawn.map((goal) => define("withdrawn", goals.file, goal, null)),
        ].toSorted((a, b) => a.line - b.line);
  const in10 =
    chapter10 === null
      ? []
      : chapter10.goals.map((block) =>
          define(block.withdrawn ? "withdrawn" : "further", chapter10.file, block, block),
        );
  return [...in12, ...in10];
});

/**
 * The numbers of the goals the unit itself defines: ranked, and further goals that are not
 * withdrawn. A goal heading defines its goal whatever state its chapter is in.
 */
export const definedGoals = perUnit((unit: DocumentationUnit): ReadonlySet<number> => {
  const further = scenarios.asWritten(unit)?.goals.filter((goal) => !goal.withdrawn) ?? [];
  const ranked = qualityGoals.asWritten(unit)?.ranked ?? [];
  return new Set([...ranked, ...further].map(({ number }) => number));
});

/**
 * Whether a goal with this number is defined for the unit: in its own 1.2 or chapter 10 or,
 * for a Subsystem documentation, in its System documentation. null when that cannot be told:
 * the System documentation was not reached (CR-LNK-08 reports that), or the goal is in none of
 * the goal chapters and one of them is written but not in plugin form (CR-SET-06 reports that).
 * A goal chapter that is Not yet written defines no goal, so a missing goal is `false` then.
 */
export function definesGoal(unit: DocumentationUnit, number: number): boolean | null {
  if (definedGoals(unit).has(number)) return true;
  if (unit.record.mode === "subsystem") {
    const system = systemOf(unit);
    return system === null ? null : definesGoal(system, number);
  }
  return undecided(unit, "1.2") || undecided(unit, "10") ? null : false;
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
  const goal = qualityGoals.asWritten(unit)?.ranked.find((found) => found.number === number);
  if (goal !== undefined) return { kind: "ranked", rank: goal.rank };
  // No ranked goal has the number, so a goal defined with it is a further one.
  if (definedGoals(unit).has(number)) return { kind: "further" };
  const system = systemOf(unit);
  return system === null ? null : goalKind(system, number);
}
