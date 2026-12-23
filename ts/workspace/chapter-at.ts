/**
 * Which chapter of a unit's map holds a line, for a page, an ADR page and an adopted D2 file
 * alike, and the order of the unit's `d2::` macros that follows from it.
 */
import type { DiagramSourceFile } from "../diagrams/index.js";
import { contains } from "../document/index.js";
import { pageLineOf } from "./comment-files.js";
import { CHAPTER_KEYS, type ChapterKey } from "./setup-record.js";
import type { DocumentationUnit, ResolvedUnit } from "./unit.js";

/**
 * The innermost chapter of the unit's map that holds `file:line`: the one whose section starts
 * last. An ADR page belongs to chapter 9 whole, and an adopted D2 file (one a `d2::` macro
 * names) to the chapter of the macro's line.
 */
export function chapterAt(unit: ResolvedUnit, file: string, line: number): ChapterKey | null {
  const at = pageLineOf(unit, file, line);
  return at === null ? null : chapterOfPageLine(unit, at.page, at.line);
}

/** The innermost chapter of the unit's map that holds line `line` of the page `page`. */
function chapterOfPageLine(
  unit: Pick<DocumentationUnit, "chapter" | "adrPages">,
  page: string,
  line: number,
): ChapterKey | null {
  if (unit.adrPages.some((adr) => adr.file === page)) return "9";
  let best: { start: number; key: ChapterKey } | null = null;
  for (const key of CHAPTER_KEYS) {
    const chapter = unit.chapter(key);
    if (chapter?.pageName !== page || !contains(chapter.section, line)) continue;
    if (best === null || chapter.section.start > best.start) {
      best = { start: chapter.section.start, key };
    }
  }
  return best?.key ?? null;
}

/**
 * The `d2::` macros in chapter-map order (a macro outside every chapter last), page order
 * within a chapter: the first one that names an adopted D2 file is where that file sits.
 */
export function inChapterMapOrder(
  unit: Pick<DocumentationUnit, "chapter" | "adrPages">,
  sources: readonly DiagramSourceFile[],
): DiagramSourceFile[] {
  const rank = ({ page, line }: DiagramSourceFile): number => {
    const key = chapterOfPageLine(unit, page, line);
    return key === null ? CHAPTER_KEYS.length : CHAPTER_KEYS.indexOf(key);
  };
  return sources.toSorted((a, b) => rank(a) - rank(b));
}
