/**
 * The Open points of a unit (documentation-structure.md, Open point): every `arc42:todo`
 * marker with its visible line, and every field whose form allows `open` and holds it: a 1.2
 * Headline measure or Floor, a scenario State `open: …`. `todos` lists them and CR-BP-09
 * counts them, so both read this one view.
 *
 * An Open point belongs to the innermost chapter-map section it sits in; a marker outside
 * every mapped section belongs to no chapter (an empty key) and is listed after every chapter,
 * by page and line. Fields are read only from a chapter that is `readable`: a chapter Not yet
 * written or not in plugin form adds none. A risk item's Status `open` is a lifecycle value
 * and is never read here.
 */
import { plainText, sectionAt, type Page } from "../document/index.js";
import {
  CHAPTER_KEYS,
  chapterAt,
  type ChapterKey,
  type DocumentationUnit,
} from "../workspace/index.js";
import { chapter } from "./chapters.js";
import { gapMarkers } from "./gaps.js";
import { perUnit } from "./memo.js";
import { qualityGoals } from "./quality-goals.js";
import { textOf } from "./readers.js";
import { scenarios } from "./scenarios.js";

const OPEN = "open";

/** One Open point of a unit; `todos --json` writes it as it is, after its unit. */
export interface OpenPoint {
  /** The page, relative to the unit folder. */
  readonly file: string;
  /** The line of the marker or of the field. */
  readonly line: number;
  /** The chapter-map key of the innermost mapped section it sits in; empty outside every one. */
  readonly chapter: ChapterKey | "";
  /** The text of the heading of the section the Open point sits in; empty above the first heading. */
  readonly section: string;
  readonly kind: "marker" | "field";
  /** A marker's visible line after the Open point lead, or the field's value. */
  readonly text: string;
}

/** The chapter-map key of the innermost mapped section holding a page's line; empty for none. */
function chapterOf(unit: DocumentationUnit, file: string, line: number): ChapterKey | "" {
  return chapterAt(unit, file, line) ?? "";
}

/** The text of the heading of the innermost section holding a line; empty above the first heading. */
function headingAbove(page: Page, line: number): string {
  const { heading } = sectionAt(page, line);
  return heading === null ? "" : plainText(heading.text);
}

function markers(unit: DocumentationUnit): OpenPoint[] {
  return gapMarkers(unit).flatMap(({ kind, page: file, line, text }): OpenPoint[] => {
    const page = unit.page(file);
    if (kind !== "todo" || page === null) return [];
    const key = chapterOf(unit, file, line);
    return [{ file, line, chapter: key, section: headingAbove(page, line), kind: "marker", text }];
  });
}

/** Whether a value is `open`, as a whole or after its measure (`measure: open`). */
function isOpen(text: string): boolean {
  const value = text.slice(text.lastIndexOf(": ") + 1).trim();
  return value.toLowerCase() === OPEN;
}

/** The open fields of 1.2 and chapter 10 while each is readable, as page, line and value. */
function openFields(unit: DocumentationUnit): { file: string; line: number; text: string }[] {
  const found: { file: string; line: number; text: string }[] = [];
  const goals = qualityGoals(unit);
  if (goals.section !== null && chapter(unit, "1.2").availability === "readable") {
    const { file } = goals.section;
    for (const goal of goals.ranked) {
      if (goal.row !== null && isOpen(textOf(goal.row.headlineMeasure))) {
        found.push({ file, line: goal.row.line, text: textOf(goal.row.headlineMeasure) });
      }
      if (goal.floor !== null && isOpen(goal.floor.text)) {
        found.push({ file, line: goal.floor.line, text: goal.floor.text });
      }
    }
  }
  const chapter10 = scenarios(unit);
  if (chapter10 !== null && chapter(unit, "10").availability === "readable") {
    for (const scenario of chapter10.scenarios) {
      const state = scenario.fields.state;
      if (scenario.state?.kind === OPEN && state !== undefined) {
        found.push({ file: chapter10.file, line: state.line, text: scenario.state.text });
      }
    }
  }
  return found;
}

function fields(unit: DocumentationUnit): OpenPoint[] {
  return openFields(unit).flatMap(({ file, line, text }): OpenPoint[] => {
    const page = unit.page(file);
    if (page === null) return [];
    const key = chapterOf(unit, file, line);
    return [{ file, line, chapter: key, section: headingAbove(page, line), kind: "field", text }];
  });
}

/** The place of a chapter key in chapter-map order; no chapter comes last. */
function rank(key: ChapterKey | ""): number {
  return key === "" ? CHAPTER_KEYS.length : CHAPTER_KEYS.indexOf(key);
}

/** Every Open point of the unit, in chapter-map order (no chapter last), then by page and line. */
export const openPoints = perUnit((unit: DocumentationUnit): readonly OpenPoint[] =>
  [...markers(unit), ...fields(unit)].toSorted(
    (a, b) =>
      rank(a.chapter) - rank(b.chapter) ||
      Number(a.file > b.file) - Number(a.file < b.file) ||
      a.line - b.line,
  ),
);
