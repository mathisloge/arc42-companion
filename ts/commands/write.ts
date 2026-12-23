/**
 * What one write changed, file by file (`changesInWrite`): each file's two versions, from the
 * index or its proposed copy, read in the units that hold them and compared by the domain.
 * The versions are read first, then compared without waiting for anything. What a reader need
 * not know is settled here: which setup the old pages are read under (`oldSide`), which files
 * are adopted D2 files (`adopted.ts`), and that a diagram of such a file is said once.
 * Internal to `changes.ts`.
 */
import { readFile } from "node:fs/promises";
import path from "node:path";

import { isD2File } from "../diagrams/index.js";
import { formatOf } from "../document/index.js";
import {
  adoptedChangesOf,
  changesOf,
  fileChangesOf,
  oldSide,
  placeLine,
  type FileSummary,
  type PageAt,
} from "../domain/index.js";
import {
  indexVersion,
  OnDisk,
  pageVersion,
  unitOf,
  type DocumentationUnit,
  type Workspace,
} from "../workspace/index.js";
import { adoptedIn, type Adopted } from "./adopted.js";
import { openFor, relativeTo, UsageError, type Io } from "./io.js";

/** One file of a write: its two versions as texts, and where they come from. */
export interface Versions {
  /** Absolute. */
  readonly file: string;
  /** Relative to the working directory, POSIX. */
  readonly shown: string;
  /** The text before the write; null where the file was not there. */
  readonly before: string | null;
  /** The text after the write; null where the file is gone. */
  readonly after: string | null;
  /** The proposed copy, absolute; null when the file is compared with the index. */
  readonly proposed: string | null;
  /** The top folder of its git repository; null outside one. */
  readonly root: string | null;
}

/** Where the diagrams of a file of the write are read and drawn. */
export interface DiagramsAt {
  /** The unit whose style they are read with; undefined when the file is in no unit. */
  readonly read: DocumentationUnit | undefined;
  /** The unit they are sketched in, that of the new side; undefined when it is in none. */
  readonly sketched: DocumentationUnit | undefined;
  /**
   * Whether the file is an adopted D2 file: its own diagram is sketched as `<key>-file`, so it
   * never overwrites the sketch of its owning page's item when the write changes both.
   */
  readonly adopted: boolean;
}

/** What changed in one file of a write. */
export interface FileChange {
  readonly versions: Versions;
  /** Its place header; null when it did not change. */
  readonly header: string | null;
  readonly summary: FileSummary;
  readonly diagramsAt: DiagramsAt;
}

/** A file of the write as it is reviewed: a file of its own, or an adopted D2 file. */
type WrittenFile = { readonly versions: Versions } & (
  | { readonly adopted: Adopted }
  | { readonly adopted: null; readonly old: PageAt; readonly now: PageAt }
);

const readText = (file: string): Promise<string | null> => readFile(file, "utf8").catch(() => null);

/** The two versions of each file, from the index or from its proposed copy. */
async function versionsOf(
  files: readonly string[],
  proposed: readonly string[],
  io: Io,
): Promise<Versions[]> {
  if (proposed.length > 0 && proposed.length !== files.length) {
    throw new UsageError("give --proposed once per file, in the order of the files");
  }
  const versions: Versions[] = [];
  for (const [index, given] of files.entries()) {
    const file = path.resolve(io.cwd, given);
    const shown = relativeTo(io.cwd, file);
    const copy = proposed[index];
    const staged = await indexVersion(file);
    if (copy !== undefined) {
      const at = path.resolve(io.cwd, copy);
      const [before, after] = [await readText(file), await readText(at)];
      versions.push({ file, shown, before, after, proposed: at, root: staged?.root ?? null });
    } else if (staged === null) {
      throw new UsageError(`${given} is not in a git repository; give its --proposed copy`);
    } else {
      const after = await readText(file);
      versions.push({ file, shown, before: staged.text, after, proposed: null, root: staged.root });
    }
  }
  return versions;
}

/** A file's version in a workspace: its unit, its name there (else its file name), its page. */
async function placeIn(workspace: Workspace, file: string, text: string | null): Promise<PageAt> {
  const unit = unitOf(workspace.units, file);
  const name = unit === undefined ? path.basename(file) : relativeTo(unit.folder, file);
  const page = unit?.page(name) ?? (await pageVersion(file, text));
  return { unit, name, page };
}

/**
 * Whether a file can change how a unit's pages are read: a Setup record or a Site's file. A
 * playbook may have any name, so every file that is neither a page nor D2 counts.
 */
const isSetup = (file: string): boolean => formatOf(file) === null && !isD2File(file);

/** The files of the write, each read in the units that hold it before and after. */
async function load(all: readonly Versions[], io: Io): Promise<WrittenFile[]> {
  // A file is reviewed in the unit that holds it, but a `d2::` macro of any unit may name a D2 file.
  const files = all.map(({ file }) => file);
  const holding = files.some(isD2File) ? undefined : files;
  const disk = new OnDisk();
  const open = (textOf: (versions: Versions) => string | null): Promise<Workspace> =>
    openFor(io, { files: new Map(all.map((each) => [each.file, textOf(each)])), holding, disk });
  const [earlier, later, caughtUp] = await Promise.all([
    open(({ before }) => before),
    open(({ after }) => after),
    // A write that changes the setup too: its old pages, with the setup as it is after the write.
    files.some(isSetup)
      ? open(({ file, before, after }) => (isSetup(file) ? after : before))
      : null,
  ]);
  const written: WrittenFile[] = [];
  for (const versions of all) {
    const { file, before, after } = versions;
    // A file that is no page is an adopted D2 file when a page's `d2::` macro names it.
    const adopted = formatOf(file) === null ? await adoptedIn(later, versions, io.cwd) : null;
    if (adopted !== null) {
      written.push({ versions, adopted });
      continue;
    }
    const own = await placeIn(earlier, file, before);
    const old = caughtUp === null ? own : oldSide(own, await placeIn(caughtUp, file, before));
    written.push({ versions, adopted, old, now: await placeIn(later, file, after) });
  }
  return written;
}

/**
 * A file's place header: that of its first item's line in the version `at`, or, for an item on
 * the old side, of the new-side line it lands on; null when nothing changed.
 */
function headerOf({ items: [first] }: FileSummary, at: PageAt, shown: string): string | null {
  return first === undefined
    ? null
    : placeLine(at, first.old ? first.order : first.line, { shown });
}

/**
 * What changed in a file of the write; `reviewedElsewhere` are the adopted D2 files whose own
 * item says their diagram.
 */
function changeOf(file: WrittenFile, reviewedElsewhere: ReadonlySet<string>): FileChange {
  const { versions } = file;
  if (file.adopted !== null) {
    // Reviewed as its owning page's diagram, its header that of the macro naming it.
    const { owner, shown, line, key } = file.adopted;
    const summary = adoptedChangesOf(key, versions, file.adopted);
    return {
      versions,
      header: summary.items.length === 0 ? null : placeLine(owner, line, { shown }),
      summary,
      diagramsAt: { read: owner.unit, sketched: owner.unit, adopted: true },
    };
  }
  const { old, now } = file;
  const summary =
    old.page === null && now.page === null
      ? fileChangesOf(path.basename(versions.file), versions.before, versions.after)
      : changesOf(old, now, { reviewedElsewhere });
  return {
    versions,
    header: headerOf(summary, now.page === null ? old : now, versions.shown),
    summary,
    diagramsAt: { read: now.unit ?? old.unit, sketched: now.unit, adopted: false },
  };
}

/**
 * What the write of `files` changed, one per file in the order given: each file as the git
 * index holds it against the working tree, or, with `proposed`, as it is against its proposed
 * copy. A usage error when the copies do not match the files, or a file without a copy is in
 * no git repository.
 */
export async function changesInWrite(
  { files, proposed }: { files: readonly string[]; proposed: readonly string[] },
  io: Io,
): Promise<FileChange[]> {
  const written = await load(await versionsOf(files, proposed, io), io);
  // A page's diagram of an adopted file the write adds or removes: the file's item says it.
  const reviewedElsewhere = new Set(
    written
      .filter(
        ({ adopted, versions: { before, after } }) =>
          adopted !== null && (before === null || after === null),
      )
      .map(({ versions }) => versions.file),
  );
  return written.map((file) => changeOf(file, reviewedElsewhere));
}
