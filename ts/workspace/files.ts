/**
 * The files of one version of the working directory: on disk, but for those given as a text
 * (`changes`: the files of a write as they were, or as their proposed copies hold them). The
 * load phase reads every file that a write can change through here, so a workspace never mixes
 * two versions of a write, such as an old page read under the new Setup record.
 *
 * What stays on disk:
 * - the D2 file a `d2::` macro names, read as it is on both sides of a write (tool-package.md,
 *   Adopted D2 files); `diagram-sources.ts` takes a version of its own;
 * - which folders exist, and the globs of a playbook, so a folder that only a proposed copy
 *   brings is not found by them;
 * - what git tracks (`repository.ts`).
 */
import type { Dirent } from "node:fs";
import path from "node:path";

import { formatOf, MachineFailure, readPage, type Page } from "../document/index.js";
import { entriesAt, statAt, textAt } from "./disk.js";
import { isBelow, isFile } from "./paths.js";
import { Repositories } from "./repository.js";

/**
 * `text` read as the page at `file`, a version of it that need not be on disk (the one in
 * the git index, a proposed copy); null for no text, or a file that is no page.
 */
export function pageVersion(file: string, text: string | null): Promise<Page | null> {
  return text === null || formatOf(file) === null ? Promise.resolve(null) : readPage(file, text);
}

/** What a folder holds: the names of its files and of its folders, each sorted. */
export interface Entries {
  readonly files: readonly string[];
  readonly folders: readonly string[];
}

/** Whether a directory entry is a folder (`true`), a file (`false`), or neither (`null`). */
async function kindOf(folder: string, entry: Dirent): Promise<boolean | null> {
  if (entry.isDirectory()) return true;
  if (entry.isFile()) return false;
  if (!entry.isSymbolicLink()) return null;
  // A link to a folder is not followed; a link to a file is a file.
  const target = await statAt(path.join(folder, entry.name));
  if (target === null) return null;
  return target.isDirectory() ? null : false;
}

async function entriesOf(folder: string): Promise<Entries> {
  const files: string[] = [];
  const folders: string[] = [];
  for (const entry of await entriesAt(folder)) {
    const kind = await kindOf(folder, entry);
    if (kind !== null) (kind ? folders : files).push(entry.name);
  }
  return { files: files.toSorted(), folders: folders.toSorted() };
}

/**
 * The texts, folders and pages read from disk and what git answers, each once. The versions of a write
 * (`changes`) share one `OnDisk`, and differ only in `UnitsOptions.files`.
 */
export class OnDisk {
  readonly #entries = new Map<string, Promise<Entries>>();
  readonly #texts = new Map<string, Promise<string | null>>();
  readonly #pages = new Map<string, Promise<Page | null>>();
  readonly repositories = new Repositories();

  /** The file's text, or null when it is not there or cannot be read. */
  text(file: string): Promise<string | null> {
    let text = this.#texts.get(file);
    if (text === undefined) {
      text = textAt(file);
      this.#texts.set(file, text);
    }
    return text;
  }

  /** What `folder` holds; nothing when it is not there. A link to a folder is left out. */
  entries(folder: string): Promise<Entries> {
    let entries = this.#entries.get(folder);
    if (entries === undefined) {
      entries = entriesOf(folder);
      this.#entries.set(folder, entries);
    }
    return entries;
  }

  /** The page at `file`, or null when it is no page file. */
  page(file: string): Promise<Page | null> {
    let page = this.#pages.get(file);
    if (page === undefined) {
      page =
        formatOf(file) === null
          ? Promise.resolve(null)
          : this.text(file)
              .then((text) => pageVersion(file, text))
              .catch((error: unknown) => {
                // A page its parser cannot read is none.
                if (error instanceof MachineFailure) throw error;
                return null;
              });
      this.#pages.set(file, page);
    }
    return page;
  }
}

/** The files of one version. Every path is absolute. */
export class Files {
  readonly #given: ReadonlyMap<string, string | null>;
  /** The pages read from a given text, each parsed once. */
  readonly #pages = new Map<string, Promise<Page | null>>();
  readonly #entries = new Map<string, Promise<Entries>>();
  readonly #disk: OnDisk;

  /** `given` holds the files that are not as on disk: by path their text, null for none there. */
  constructor(given: ReadonlyMap<string, string | null>, disk: OnDisk) {
    this.#given = given;
    this.#disk = disk;
  }

  /** The file's text, or null when it is not there or cannot be read. */
  text(file: string): Promise<string | null> {
    const text = this.#given.get(file);
    return text === undefined ? this.#disk.text(file) : Promise.resolve(text);
  }

  /** The page at `file`, or null when it is no page file; parsed once, however many ask. */
  page(file: string): Promise<Page | null> {
    const text = this.#given.get(file);
    if (text === undefined) return this.#disk.page(file);
    let page = this.#pages.get(file);
    if (page === undefined) {
      page = pageVersion(file, text);
      this.#pages.set(file, page);
    }
    return page;
  }

  /** Whether the file is there (a link to one counts). */
  isFile(file: string): Promise<boolean> {
    const text = this.#given.get(file);
    return text === undefined ? isFile(file) : Promise.resolve(text !== null);
  }

  /**
   * What `folder` holds; nothing when it is not there. A link to a folder is left out,
   * unless a file given as a text lies below it.
   */
  entries(folder: string): Promise<Entries> {
    let entries = this.#entries.get(folder);
    if (entries === undefined) {
      entries = this.#disk.entries(folder).then((onDisk) => this.#withGiven(folder, onDisk));
      this.#entries.set(folder, entries);
    }
    return entries;
  }

  /** The entries of `folder` with the files given as a text, and without those given as gone. */
  #withGiven(folder: string, onDisk: Entries): Entries {
    const given = [...this.#given].filter(([file]) => isBelow(file, folder));
    if (given.length === 0) return onDisk;
    const files = new Set(onDisk.files);
    const folders = new Set(onDisk.folders);
    for (const [file, text] of given) {
      const [name = "", ...below] = path.relative(folder, file).split(path.sep);
      if (below.length === 0) {
        if (text === null) files.delete(name);
        else files.add(name);
      } else if (text !== null) folders.add(name);
    }
    return { files: [...files].toSorted(), folders: [...folders].toSorted() };
  }
}
