/**
 * The files of a unit a user writes in: its pages and its adopted D2 files (the files its
 * `d2::` macros name). An adopted D2 file sits on the page of its macro, so the chapter and
 * the owner of the page follow the macro; it holds D2 line comments, so `arc42:ignore` is
 * read and written there in D2's form (check-rules.md section 4).
 */
import { d2Comment, d2Comments, type Diagram, type DiagramSourceFile } from "../diagrams/index.js";
import { formatOf, type Comment, type Page } from "../document/index.js";
import type { DocumentationUnit } from "./unit.js";

/** What a unit's files are read from. */
type Written = Pick<DocumentationUnit, "page" | "diagramSources">;

/** The macro that names the adopted D2 file `file`, or undefined for any other file. */
function macroOf(unit: Written, file: string): DiagramSourceFile | undefined {
  return unit.diagramSources.find(({ read }) => "file" in read && read.file === file);
}

/**
 * The page line that holds `file:line`: the line itself on a page, the macro's line for an
 * adopted D2 file; null for any other file (the Setup record, a playbook).
 */
export function pageLineOf(
  unit: Written,
  file: string,
  line: number,
): { readonly page: string; readonly line: number } | null {
  if (unit.page(file) !== null) return { page: file, line };
  const macro = macroOf(unit, file);
  return macro === undefined ? null : { page: macro.page, line: macro.line };
}

/**
 * Whether the diagram stands where its source sits: a diagram of an adopted D2 file only at
 * the first macro that names the file, any other always.
 */
export function atItsSource(unit: Written, diagram: Diagram): boolean {
  const { source, page, line } = diagram;
  if (!source.adopted) return true;
  const first = pageLineOf(unit, source.file, source.line);
  return first?.page === page && first.line === line;
}

/** A file of the unit a user's comment can sit in, and its comments. */
export interface CommentFile {
  /** The path relative to the unit folder. */
  readonly file: string;
  /** The page; null for an adopted D2 file, which has no sections. */
  readonly page: Page | null;
  readonly comments: readonly Comment[];
}

/** The unit's pages, then its adopted D2 files, each once. */
export function commentFiles(unit: DocumentationUnit): CommentFile[] {
  const pages = [...unit.pages].map(([file, page]) => ({ file, page, comments: page.comments }));
  const adopted = new Map<string, CommentFile>();
  for (const { read } of unit.diagramSources) {
    if ("file" in read && !adopted.has(read.file) && unit.page(read.file) === null) {
      adopted.set(read.file, { file: read.file, page: null, comments: d2Comments(read.text) });
    }
  }
  return [...pages, ...adopted.values()];
}

/**
 * A line comment holding `text` in the comment form of `file`: a page's Format, D2's for an
 * adopted D2 file; null for a file no comment can sit in.
 */
export function commentIn(unit: DocumentationUnit, file: string, text: string): string | null {
  const format = formatOf(file);
  if (format !== null) return format.comment(text);
  return macroOf(unit, file) === undefined ? null : d2Comment(text);
}
