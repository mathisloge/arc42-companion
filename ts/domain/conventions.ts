/**
 * The Documentation conventions of a unit as the style rules read them: the Diagram guide's
 * legend, and where the prose of its pages uses a word the Writing guide's avoid list or a
 * chapter 12 Avoid cell lists. Both 1.4 tables sit in the unit's 1.4 section and are found
 * by their header, which is written with Labels so that a script can read them in any
 * language (conventions-and-diagrams.md sections 2 and 3).
 */
import type { DocumentationUnit, Page } from "../workspace/index.js";
import { isCommentLine, wordsOf } from "../document/index.js";
import { glossary } from "./glossary.js";
import { perUnit } from "./memo.js";
import { AVOID_TABLE, formTables, LEGEND_TABLE, type FormRow, type TableForm } from "./forms.js";
import { rowLine, type LineRange } from "./readers.js";
import { systemOf } from "./system.js";

/** A class of the legend: its name without the code font, and the line of its row. */
export interface LegendEntry {
  readonly name: string;
  readonly line: number;
}

/** The Diagram guide's legend table. */
export interface Legend {
  /** The page holding the table, relative to the unit folder. */
  readonly page: string;
  readonly entries: readonly LegendEntry[];
}

/** A word the unit's prose does not use, with its replacement. */
interface AvoidEntry {
  readonly word: string;
  readonly replacement: string;
  /** Whether prose is searched for it with case: a casing variant of a chapter 12 term. */
  readonly withCase: boolean;
}

/** The Writing guide's avoid-list table. */
interface AvoidList {
  readonly page: string;
  /** The lines from the header row to the last row. */
  readonly lines: LineRange;
  /** Its rows without a qualifier. */
  readonly entries: readonly AvoidEntry[];
}

/** An avoided word found in prose. */
export interface Occurrence {
  /** The page, relative to the unit folder. */
  readonly file: string;
  readonly line: number;
  /** The word as listed. */
  readonly word: string;
  readonly replacement: string;
}

export interface Conventions {
  /** Whether the unit has a 1.4 section at all: a Diagram guide to hold a legend. */
  readonly guide: boolean;
  /** The legend table of 1.4; null when it has none. */
  readonly legend: Legend | null;
  /**
   * Each place where the unit's prose uses an avoided word, in page and text order. The
   * avoided words are the Writing guide's avoid list without its qualified rows (one list per
   * system: a Subsystem documentation reads its System documentation's once reached, else
   * its own), the Avoid cells of the unit's chapter 12 term tables and, in a Subsystem
   * documentation whose System documentation is reached, those of the system's chapter 12,
   * except a word the subsystem defines as its own term. A word is found as a whole word, a
   * casing variant with case and every other word in any case. Where listed words match
   * overlapping text, the place holds one occurrence, of the longest match. Code, comments,
   * link targets, the unit's avoid-list table and its chapter 12 term tables are not prose.
   */
  readonly occurrences: readonly Occurrence[];
}

/**
 * A trailing qualifier: a non-empty parenthetical after a space, `should (in a requirement)`;
 * `init()` and `f(x)` are words.
 */
const QUALIFIED = /\s\([^()]+\)\s*$/u;

/** A legend cell without its code font. */
function className(cell: string): string {
  return cell.trim().replace(/^`+|`+$/gu, "");
}

interface Found<Name extends string> {
  readonly page: string;
  readonly rows: readonly FormRow<Name>[];
  readonly lines: LineRange;
}

/** The first table of the 1.4 section in the leading table form, or null. */
function tableIn14<Name extends string>(
  unit: DocumentationUnit,
  form: TableForm<Name>,
): Found<Name> | null {
  const located = unit.chapter("1.4");
  if (located === null) return null;
  const [found] = formTables(located.page, located.section, form, unit.labels);
  if (found === undefined) return null;
  const last = found.table.rows.at(-1);
  return {
    page: located.pageName,
    rows: found.rows,
    lines: { first: found.header, last: last === undefined ? found.header : rowLine(last) },
  };
}

function legendOf(unit: DocumentationUnit): Legend | null {
  const found = tableIn14(unit, LEGEND_TABLE);
  if (found === null) return null;
  return {
    page: found.page,
    entries: found.rows.map((row) => ({
      name: className(row.cell("class")),
      line: row.line,
    })),
  };
}

function avoidListOf(unit: DocumentationUnit): AvoidList | null {
  const found = tableIn14(unit, AVOID_TABLE);
  if (found === null) return null;
  const entries = found.rows.flatMap((row) => {
    const word = className(row.cell("word")).trim();
    // A qualified row applies only where its qualifier says, which no script can tell.
    if (word === "" || QUALIFIED.test(word)) return [];
    return [{ word, replacement: row.cell("replacement"), withCase: false }];
  });
  return { page: found.page, lines: found.lines, entries };
}

/**
 * The words of a unit's chapter 12 Avoid cells, each with its row's term as replacement,
 * except the words whose key is in `except`.
 */
function glossaryAvoids(
  unit: DocumentationUnit,
  except: ReadonlyMap<string, unknown> = new Map(),
): AvoidEntry[] {
  return (glossary(unit)?.terms ?? []).flatMap(({ word: term, avoid }) =>
    avoid
      .filter(({ key }) => !except.has(key))
      .map(({ text, casingVariant }) => ({
        word: text,
        replacement: term.text,
        withCase: casingVariant,
      })),
  );
}

function avoidedOf(unit: DocumentationUnit): AvoidEntry[] {
  const system = systemOf(unit);
  const ownTerms = glossary(unit)?.firstRow;
  return [
    ...(avoidListOf(system ?? unit)?.entries ?? []),
    ...glossaryAvoids(unit),
    ...(system === null ? [] : glossaryAvoids(system, ownTerms)),
  ];
}

/** Per page, the line ranges that are not prose: the 1.4 avoid table and the term tables. */
export function notProse(unit: DocumentationUnit): Map<string, LineRange[]> {
  const ranges = new Map<string, LineRange[]>();
  const add = (page: string, range: LineRange): void => {
    ranges.set(page, [...(ranges.get(page) ?? []), range]);
  };
  const avoidList = avoidListOf(unit);
  if (avoidList !== null) add(avoidList.page, avoidList.lines);
  const own = glossary(unit);
  for (const table of own?.tables ?? []) add(own?.file ?? "", table);
  return ranges;
}

/** A line of prose, without code and markup. */
interface ProseLine {
  readonly file: string;
  readonly line: number;
  readonly text: string;
}

/** The lines of a page outside code blocks, comments, inline code, link targets and `skip`. */
function proseOf(name: string, page: Page, skip: readonly LineRange[]): ProseLine[] {
  return page.prose.flatMap((line) => {
    const text = page.lines[line - 1] ?? "";
    if (isCommentLine(text) || skip.some(({ first, last }) => first <= line && line <= last)) {
      return [];
    }
    return [{ file: name, line, text: wordsOf(text) }];
  });
}

/** A listed word or phrase as whole words, with or without case. */
function patternOf({ word, withCase }: AvoidEntry): RegExp {
  const parts = word
    .split(/\s+/u)
    .filter(Boolean)
    .map((part) => RegExp.escape(part));
  return new RegExp(
    String.raw`(?<![\p{L}\p{N}_])${parts.join(String.raw`\s+`)}(?![\p{L}\p{N}_])`,
    withCase ? "gu" : "giu",
  );
}

interface Match {
  readonly entry: AvoidEntry;
  readonly start: number;
  readonly end: number;
}

/**
 * The matches of `text` that stand for themselves: the longest wins where matches overlap,
 * the earlier listed word where they are as long; in text order.
 */
function occurrencesIn(text: string, avoided: readonly (readonly [AvoidEntry, RegExp])[]): Match[] {
  const matches = avoided.flatMap(([entry, pattern]) =>
    [...text.matchAll(pattern)].map(({ index, 0: found }) => ({
      entry,
      start: index,
      end: index + found.length,
    })),
  );
  const kept: Match[] = [];
  for (const match of matches.toSorted((a, b) => b.end - b.start - (a.end - a.start))) {
    if (kept.every(({ start, end }) => match.end <= start || end <= match.start)) kept.push(match);
  }
  return kept.toSorted((a, b) => a.start - b.start);
}

function occurrencesOf(unit: DocumentationUnit): Occurrence[] {
  const avoided = avoidedOf(unit).map((entry) => [entry, patternOf(entry)] as const);
  if (avoided.length === 0) return [];
  const skip = notProse(unit);
  return [...unit.pages].flatMap(([name, page]) =>
    proseOf(name, page, skip.get(name) ?? []).flatMap(({ file, line, text }) =>
      occurrencesIn(text, avoided).map(({ entry: { word, replacement } }) => ({
        file,
        line,
        word,
        replacement,
      })),
    ),
  );
}

/** The Documentation conventions of a unit. */
export const conventions = perUnit((unit: DocumentationUnit): Conventions => ({
  guide: unit.chapter("1.4") !== null,
  legend: legendOf(unit),
  get occurrences() {
    return occurrencesOf(unit);
  },
}));
