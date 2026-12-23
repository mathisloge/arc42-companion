/**
 * The entry stylesheet of a unit (ADR 0025, conventions-and-diagrams.md section 9): the
 * `arc42-entries.css` and `arc42-entries.js` it holds where its style file sits, and the
 * build file that should reference the stylesheet. Where the files sit and which build file
 * is readable is the Site's (`sites/plain.ts`, `sites/antora.ts`); this module holds what
 * both Sites give.
 */
import { realpath } from "node:fs/promises";
import path from "node:path";

import { isSeq, parseDocument } from "yaml";

import type { Files } from "./files.js";
import { posix } from "./paths.js";
import type { Repositories } from "./repository.js";

/** The file names of the entry stylesheet and its Markdown script. */
export const ENTRY_FILES = ["arc42-entries.css", "arc42-entries.js"] as const;
export const ENTRY_STYLESHEET = ENTRY_FILES[0];

/** One entry stylesheet file a unit holds. */
export interface EntryFile {
  /** The file, relative to the unit folder, POSIX. */
  readonly file: string;
  /** Its lines, LF-normalised. */
  readonly lines: readonly string[];
}

/** A build file the check can read, and whether it references the entry stylesheet. */
export interface BuildFile {
  /** The file as a message names it: relative to the working directory, POSIX. */
  readonly shown: string;
  /** The field that should list the stylesheet (`extra_css`, `ui.supplemental_files`). */
  readonly field: string;
  readonly references: boolean;
}

/** The entry stylesheet side of a unit, read once when the workspace opens. */
export interface EntryStylesheet {
  /** The entry stylesheet files the unit holds where its style file sits, in `ENTRY_FILES` order. */
  readonly files: readonly EntryFile[];
  /** The unit's readable build file; null when there is none the check can read. */
  readonly buildFile: BuildFile | null;
}

/** The entry stylesheet files in `folder`'s `entryFolder` (relative to `folder`). */
export async function readEntryFiles(
  all: Files,
  folder: string,
  entryFolder: string,
): Promise<EntryFile[]> {
  const files: EntryFile[] = [];
  for (const name of ENTRY_FILES) {
    const file = path.posix.join(entryFolder, name);
    const text = await all.text(path.join(folder, file));
    if (text !== null) files.push({ file, lines: text.replaceAll("\r\n", "\n").split("\n") });
  }
  return files;
}

/** Whether a value names the entry stylesheet: a path or text that holds its file name. */
export function namesStylesheet(value: unknown): boolean {
  return typeof value === "string" && value.includes(ENTRY_STYLESHEET);
}

const MKDOCS = "mkdocs.yml";

/**
 * The nearest `mkdocs.yml` from `folder` up to the repository root (git's top level), read
 * for its `extra_css`; null when there is none or it cannot be parsed. Outside a git
 * repository the walk stops at the working directory `root` when `folder` lies in it.
 * MkDocs' own tags (`!!python/name:…`) are read as plain values.
 */
export async function nearestMkdocs(
  files: Files,
  folder: string,
  root: string,
  repositories: Repositories,
): Promise<BuildFile | null> {
  const top = await repositories.top(folder);
  const isTop = async (here: string): Promise<boolean> =>
    top === null ? here === root : (await realpath(here).catch(() => here)) === top;
  for (let here = folder; ; here = path.dirname(here)) {
    const file = path.join(here, MKDOCS);
    const text = await files.text(file);
    if (text !== null) {
      const document = parseDocument(text, { logLevel: "silent" });
      if (document.errors.length > 0) return null;
      const extra: unknown = document.get("extra_css");
      const listed = isSeq(extra) ? extra.toJSON() : [];
      return {
        shown: posix(path.relative(root, file)),
        field: "extra_css",
        references: Array.isArray(listed) && listed.some(namesStylesheet),
      };
    }
    if ((await isTop(here)) || path.dirname(here) === here) return null;
  }
}
