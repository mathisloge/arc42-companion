/**
 * The load phase: `unitsUnder` gives the documentation units under the working directory, each
 * opened when it is asked for, by a file it holds, by its folder, by a D2 file it names, or
 * all of them (`Units`). An opened unit is an immutable snapshot that everything after it reads
 * synchronously, and the same whatever opened it.
 *
 * A folder with an `arc42.yml` is a unit and uses its Setup record. A folder without one
 * that the detection procedure recognises as arc42 (documentation-structure.md section 3)
 * is a unit too, and the check runs on its detected values. A unit whose record breaks
 * the schema also runs on detected values. Which folders are units is `discovery.ts`'s.
 *
 * The other units a unit links to, and the System documentation of a Subsystem
 * documentation, are resolved here too (check-rules.md section 2), each through the unit's
 * Site (`site.ts`): the same repository, a local checkout, an Antora content source, then
 * a read-only shallow fetch, which `--offline` skips. What the fetch brought is read
 * before the load phase ends and dropped with it.
 *
 * Every file that a write can change is read through `files.ts`, in one version of it.
 *
 * Only another version of a page is read later (`macroFiles`, `diagramsOf`, `pageVersion`).
 *
 * Other modules ask `Units` and `chapterAt` which unit and which chapter hold a location,
 * and work out neither themselves. Which skill owns a chapter is not known here.
 */
import { extractDiagrams, type Diagram } from "../diagrams/index.js";
import { anchorAt, contains, readPage, sectionAt, type Page } from "../document/index.js";
import { gitFetcher, type Fetcher } from "./fetcher.js";
import { CHAPTER_KEYS, RECORD_NAME, type ChapterKey } from "./setup-record.js";
import type { Adopter, DocumentationUnit, FileVersion } from "./unit.js";

export { CHAPTER_KEYS, RECORD_NAME, type ChapterKey };
export {
  atItsSource,
  commentFiles,
  commentIn,
  pageLineOf,
  type CommentFile,
} from "./comment-files.js";
export { anchorAt, contains, sectionAt, type Page };
export { chapterAt } from "./chapter-at.js";
export { chapterAnchor, type ChapterSection } from "./chapters.js";
export { notDecided, type DiagramStyle, type StyleUnread } from "./diagram-style.js";
export { IN_INDEX } from "./diagram-sources.js";
export type { EntryFile, EntryStylesheet } from "./entry-stylesheet.js";
export { textAt } from "./disk.js";
export { OnDisk, pageVersion } from "./files.js";
export { indexText, indexVersion } from "./repository.js";
export { unitsUnder, type Units, type UnitsOptions } from "./units.js";
export { gitFetcher, type Fetcher };
export type {
  Adopter,
  AdrPage,
  AdrTemplateFile,
  CrossLink,
  DocumentationUnit,
  Location,
} from "./unit.js";

/**
 * The diagrams of `text` read as the unit's page `name` (relative to the unit folder), in
 * page order: another version of that page, such as git's index holds or a proposed copy.
 * Each `d2::` macro names the file its target resolves to on that page through the unit's
 * Site, read in `version` (on disk without one).
 */
export async function diagramsOf(
  unit: DocumentationUnit,
  name: string,
  text: string,
  version?: FileVersion,
): Promise<readonly Diagram[]> {
  const page = await readPage(name, text);
  const files = await unit.macroFiles(name, page, version);
  return extractDiagrams(name, page, unit.styleTarget, files).diagrams;
}

/**
 * The units that reference the adopted D2 file `file` of the unit, when their effective styles
 * differ, so the file cannot carry both (conventions-and-diagrams.md section 5, One file,
 * several pages); null when they agree, or while one of them is not decided.
 */
export function differingStyles(unit: DocumentationUnit, file: string): readonly Adopter[] | null {
  const adopters = unit.adopters(file);
  // Compared as CR-STY-09 compares a block: line for line, line endings aside.
  const texts = adopters.map(({ effective }) => effective?.lines.join("\n") ?? null);
  if (texts.includes(null)) return null;
  return new Set(texts).size > 1 ? adopters : null;
}
