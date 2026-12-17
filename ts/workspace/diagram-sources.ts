/**
 * The files the `d2::` diagram macros of a unit's pages name (conventions-and-diagrams.md
 * section 5, Adopted D2 files): each target resolved through the unit's Site and read in
 * the load phase, wherever the file sits, so the D2 rules read it as plain data. A target
 * that cannot be resolved keeps why (CR-STY-07).
 */
import { readFile } from "node:fs/promises";
import path from "node:path";

import { d2Macros, type DiagramFile, type DiagramSourceFile } from "../diagrams/index.js";
import type { Page } from "../document/index.js";
import { posix } from "./paths.js";
import { indexText } from "./repository.js";
import type { FileVersion } from "./unit.js";
import type { ResolvedTarget } from "./reach.js";
import type { UnitSite } from "./site.js";

/** The files as git's index holds them. */
export const IN_INDEX: FileVersion = { text: indexText, lacks: "is not in the git index" };

/** The files as they are on disk. */
const ON_DISK: FileVersion = {
  text: (file) => readFile(file, "utf8").catch(() => null),
  lacks: "cannot be read",
};

/** Read a resolved target's file; `folder` is the unit folder its path is given relative to. */
async function readTarget(
  folder: string,
  resolved: ResolvedTarget,
  version: FileVersion,
): Promise<DiagramFile> {
  if (resolved.state === "missing") return { reason: resolved.reason };
  if (resolved.state === "unverified") return { reason: `${resolved.target} ${resolved.reason}` };
  const text = await version.text(resolved.file);
  const file = posix(path.relative(folder, resolved.file));
  return text === null ? { reason: `${file} ${version.lacks}` } : { file, text };
}

/**
 * Every `d2::` macro of the page `name` (relative to the unit folder), in line order, with the
 * file its target resolves to through the unit's Site, read in `version` (on disk without one).
 */
export async function macroFiles(
  { folder, site }: { readonly folder: string; readonly site: UnitSite },
  name: string,
  page: Page,
  version: FileVersion = ON_DISK,
): Promise<DiagramSourceFile[]> {
  // Each file is read once: whether it is there and what it holds come from the same read.
  const texts = new Map<string, Promise<string | null>>();
  const once: FileVersion = {
    lacks: version.lacks,
    text(file) {
      const read = texts.get(file) ?? version.text(file);
      texts.set(file, read);
      return read;
    },
  };
  const isThere = async (file: string): Promise<boolean> => (await once.text(file)) !== null;
  const found: DiagramSourceFile[] = [];
  for (const { line, target } of d2Macros(page)) {
    const resolved = await site.resolveTarget(name, target, isThere);
    const read = await readTarget(folder, resolved, once);
    found.push({ page: name, line, target, read });
  }
  return found;
}

/** Every `d2::` macro of the unit's pages, in page and line order, with the file it names. */
export async function readDiagramSources(
  folder: string,
  pages: ReadonlyMap<string, Page>,
  site: UnitSite,
): Promise<DiagramSourceFile[]> {
  const found: DiagramSourceFile[] = [];
  for (const [name, page] of pages) found.push(...(await macroFiles({ folder, site }, name, page)));
  return found;
}
