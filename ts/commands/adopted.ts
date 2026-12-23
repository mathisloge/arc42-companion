/**
 * Adopted D2 files in a write (tool-package.md, *The model*, Adopted D2 files): a file of the
 * write that a `d2::` macro of a unit's page names is reviewed as a diagram of its owning
 * page, not as a file. Its owning page is the first page that names it, units in report
 * order and pages in chapter-map order (conventions-and-diagrams.md section 5, One file,
 * several pages), decided on the new side. Its sides are those of `d2 preview`: before is
 * the file in the index (with `--proposed`, the file itself), after is the file as it is (or
 * its copy). Internal to `write.ts`.
 */
import { readFile } from "node:fs/promises";
import path from "node:path";

import {
  diagramKey,
  extractDiagrams,
  matchBefore,
  type Diagram,
  type DiagramSourceFile,
} from "../diagrams/index.js";
import { diagramSides, type DiagramSides, type PageAt } from "../domain/index.js";
import type { DocumentationUnit, Units } from "../workspace/index.js";
import { relativeTo } from "./io.js";

/** A file of the write as its two texts; `file` is absolute, a text null where it is not there. */
interface Texts {
  readonly file: string;
  readonly before: string | null;
  readonly after: string | null;
}

/** An adopted D2 file of the write: its owning page and the diagram its macro draws there. */
export interface Adopted {
  /** The owning page, as a version of it: its unit, its name there, the page now. */
  readonly owner: PageAt & { readonly unit: DocumentationUnit };
  /** The owning page's path, relative to the working directory. */
  readonly shown: string;
  /** The line of the macro that names the file on its owning page. */
  readonly line: number;
  /** The diagram's key, as `d2 preview` gives that macro's diagram on that page. */
  readonly key: string;
  readonly sides: DiagramSides;
}

const onDisk = (file: string): Promise<string | null> => readFile(file, "utf8").catch(() => null);

/** The files read as on disk, except the adopted file, read as `text`. */
function versionWith(file: string, text: string | null) {
  return {
    text: (other: string) => (other === file ? Promise.resolve(text) : onDisk(other)),
    lacks: "is not in this version of the write",
  };
}

/** The macros of a unit's page, each with its file read in a version of the write. */
async function macrosOf(
  unit: DocumentationUnit,
  name: string,
  version: ReturnType<typeof versionWith>,
): Promise<{ files: DiagramSourceFile[]; diagrams: Diagram[] } | null> {
  const page = unit.page(name);
  if (page === null) return null;
  const files = await unit.macroFiles(name, page, version);
  return { files, diagrams: extractDiagrams(name, page, unit.styleTarget, files).diagrams };
}

/**
 * The owning page of a file of the write, when a `d2::` macro of a unit's page names it: the
 * first macro that does, units in report order, macros in chapter-map order. Each macro is
 * resolved with the file there as the write has it, so a file the write adds or removes is
 * found too.
 */
async function ownerOf(units: readonly DocumentationUnit[], texts: Texts) {
  const version = versionWith(texts.file, texts.after ?? texts.before);
  for (const unit of units) {
    const file = relativeTo(unit.folder, texts.file);
    const pages = new Map<string, Promise<DiagramSourceFile[]>>();
    for (const { page, line } of unit.diagramSources) {
      const resolved =
        pages.get(page) ?? macrosOf(unit, page, version).then((found) => found?.files ?? []);
      pages.set(page, resolved);
      const macro = (await resolved).find((each) => each.line === line);
      if (macro !== undefined && "file" in macro.read && macro.read.file === file) {
        return { unit, page, line };
      }
    }
  }
  return null;
}

/** The diagram the macro at `line` draws, in a version of the write. */
async function drawnAt(
  unit: DocumentationUnit,
  page: string,
  line: number,
  version: ReturnType<typeof versionWith>,
): Promise<{ diagram: Diagram | null; all: readonly Diagram[] }> {
  const all = (await macrosOf(unit, page, version))?.diagrams ?? [];
  const diagram = all.find(
    (each) => each.kind === "d2" && each.source.adopted && each.line === line,
  );
  return { diagram: diagram ?? null, all };
}

/**
 * A file of the write as an adopted D2 file, with its owning page and the diagram its macro
 * draws there before and after; null when no page names it.
 */
export async function adoptedIn(units: Units, texts: Texts, cwd: string): Promise<Adopted | null> {
  const found = await ownerOf(await units.naming(texts.file), texts);
  if (found === null) return null;
  const { unit, page, line } = found;
  const after = await drawnAt(unit, page, line, versionWith(texts.file, texts.after));
  const before = await drawnAt(unit, page, line, versionWith(texts.file, texts.before));
  const keyed = after.diagram ?? before.diagram;
  if (keyed === null) return null;
  const key = diagramKey(after.diagram === null ? before.all : after.all, keyed);
  const matched =
    after.diagram === null
      ? before.diagram
      : (matchBefore(after.all, before.all).get(after.diagram) ?? null);
  const sides = diagramSides(
    texts.before === null ? null : matched,
    texts.after === null ? null : after.diagram,
  );
  if (sides === null) return null;
  return {
    sides,
    owner: { unit, name: page, page: unit.page(page) },
    shown: relativeTo(cwd, path.join(unit.folder, page)),
    line,
    key,
  };
}
