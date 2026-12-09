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
import type { ResolvedTarget } from "./reach.js";
import type { UnitSite } from "./site.js";

/** Read a resolved target's file; `folder` is the unit folder its path is given relative to. */
async function readTarget(folder: string, resolved: ResolvedTarget): Promise<DiagramFile> {
  if (resolved.state === "missing") return { reason: resolved.reason };
  if (resolved.state === "unverified") return { reason: `${resolved.target} ${resolved.reason}` };
  const text = await readFile(resolved.file, "utf8").catch(() => null);
  const file = posix(path.relative(folder, resolved.file));
  return text === null ? { reason: `${file} cannot be read` } : { file, text };
}

/** Every `d2::` macro of the unit's pages, in page and line order, with the file it names. */
export async function readDiagramSources(
  folder: string,
  pages: ReadonlyMap<string, Page>,
  site: UnitSite,
): Promise<DiagramSourceFile[]> {
  const found: DiagramSourceFile[] = [];
  for (const [page, parsed] of pages) {
    for (const { line, target } of d2Macros(parsed)) {
      const read = await readTarget(folder, await site.resolveTarget(page, target));
      found.push({ page, line, target, read });
    }
  }
  return found;
}
