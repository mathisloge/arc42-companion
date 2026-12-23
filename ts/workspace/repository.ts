/**
 * The git repository that holds a unit, read in the load phase: the files git tracks, and
 * which of the unit's code blocks equal one of them (CR-BP-07). Outside a git repository,
 * or without git, a unit has none, and the rules that read it decide nothing.
 */
import { lstat, realpath } from "node:fs/promises";
import path from "node:path";

import { x } from "tinyexec";

import { MachineFailure } from "../document/index.js";
import { statAt, textAt } from "./disk.js";
import { isDirectory, posix } from "./paths.js";

/** The repository that holds a unit. */
export interface Repository {
  /** Its top folder, absolute. */
  readonly root: string;
  /** Every file git tracks, relative to `root`, POSIX, in git's order. */
  readonly files: readonly string[];
  /** The unit folder, relative to `root`, POSIX; empty when the unit folder is the top folder. */
  readonly unitFolder: string;
  /**
   * The tracked file whose text equals `text` (both LF-normalised, outer blank lines
   * trimmed), relative to the unit folder; null when none does. Only the texts handed to
   * `openRepository` are known.
   */
  fileEqualTo(text: string): string | null;
}

/** A file this many bytes larger than the text may still equal it: CRLF line ends, outer blank lines. */
const SLACK_BYTES = 4096;

const blank = (line: string | undefined): boolean => line?.trim() === "";

/** A text as compared with a tracked file: LF line ends, no blank lines before or after. */
function comparable(text: string): string {
  const lines = text.replace(/\r\n?/gu, "\n").split("\n");
  while (blank(lines[0])) lines.shift();
  while (blank(lines.at(-1))) lines.pop();
  return lines.join("\n");
}

async function git(cwd: string, ...args: string[]): Promise<string | null> {
  try {
    const done = await x("git", ["-C", cwd, ...args], {
      nodeOptions: { env: { ...process.env, LC_ALL: "C" } },
    });
    return done.exitCode === 0 ? done.stdout : null;
  } catch (error) {
    // git is not installed.
    if (error instanceof Error && "code" in error && error.code === "ENOENT") return null;
    const why = error instanceof Error ? error.message : String(error);
    throw new MachineFailure(`git could not start: ${why}`, { cause: error });
  }
}

/** The top folder of the repository that holds `folder`, absolute; null outside a git repository. */
async function repositoryTop(folder: string): Promise<string | null> {
  const top = await git(folder, "rev-parse", "--show-toplevel");
  return top === null ? null : path.resolve(top.trim());
}

/**
 * What git says about the repositories of one run and what their tracked files hold, asked
 * once per repository, however many units it holds: a process, or a look at every tracked
 * file, per unit is most of the time a workspace of many units takes.
 */
export class Repositories {
  /** The top folder of each folder asked for and those above it, by real path. */
  readonly #tops = new Map<string, Promise<string | null>>();
  /** The files git tracks in a repository, by its top folder. */
  readonly #files = new Map<string, Promise<readonly string[] | null>>();
  /** The size of each file of `#files`, in its order, by the repository's top folder. */
  readonly #sizes = new Map<string, Promise<readonly (number | null)[]>>();
  /** The tracked files read to compare them, by absolute path. */
  readonly #texts = new Map<string, Promise<string>>();

  /** The top folder of the repository that holds `folder`, absolute; null outside a git repository. */
  async top(folder: string): Promise<string | null> {
    return this.#topOf(await realpath(folder).catch(() => folder));
  }

  /** Every file git tracks in the repository at `top`, relative to it, POSIX, in git's order. */
  files(top: string): Promise<readonly string[] | null> {
    let files = this.#files.get(top);
    if (files === undefined) {
      files = git(top, "ls-files", "-z", "--full-name", ":/").then((listed) =>
        listed === null ? null : Object.freeze(listed.split("\0").filter((file) => file !== "")),
      );
      this.#files.set(top, files);
    }
    return files;
  }

  /** The size of each of the `files` git tracks in the repository at `top`; null for no file there. */
  sizes(top: string, files: readonly string[]): Promise<readonly (number | null)[]> {
    let sizes = this.#sizes.get(top);
    if (sizes === undefined) {
      sizes = Promise.all(
        files.map(async (file) => {
          const info = await statAt(path.join(top, file));
          return info?.isFile() === true ? info.size : null;
        }),
      );
      this.#sizes.set(top, sizes);
    }
    return sizes;
  }

  /** The text of the tracked file `file` (absolute), as `comparable` gives it; empty for none. */
  textOf(file: string): Promise<string> {
    let text = this.#texts.get(file);
    if (text === undefined) {
      text = textAt(file).then((read) => comparable(read ?? ""));
      this.#texts.set(file, text);
    }
    return text;
  }

  /** A folder without a `.git` of its own is in the repository of the folder above it. */
  #topOf(folder: string): Promise<string | null> {
    let top = this.#tops.get(folder);
    if (top === undefined) {
      const above = path.dirname(folder);
      top = lstat(path.join(folder, ".git")).then(
        () => repositoryTop(folder),
        () => (above === folder ? repositoryTop(folder) : this.#topOf(above)),
      );
      this.#tops.set(folder, top);
    }
    return top;
  }
}

/** A file as the git index holds it. */
interface IndexVersion {
  /** The top folder of the repository that holds the file, absolute. */
  readonly root: string;
  /** The file's text in the index; null when the index does not hold it. */
  readonly text: string | null;
}

/**
 * The text of `file` (absolute) in the git index of the repository that holds its folder;
 * null outside a git repository. Read-only.
 */
export async function indexVersion(file: string): Promise<IndexVersion | null> {
  // The folder of a deleted file may be gone too: start from the nearest one that exists.
  let folder = path.dirname(file);
  while (!(await isDirectory(folder))) {
    if (path.dirname(folder) === folder) return null;
    folder = path.dirname(folder);
  }
  const root = await repositoryTop(folder);
  if (root === null) return null;
  const real = path.join(await realpath(folder), path.relative(folder, file));
  const text = await git(root, "show", `:${posix(path.relative(root, real))}`);
  return { root, text };
}

/** The text git's index holds for `file` (absolute); null when it holds none, or outside git. */
export function indexText(file: string): Promise<string | null> {
  return git(path.dirname(file), "show", `:./${path.basename(file)}`);
}

/**
 * The repository that holds `folder`, with the tracked files whose text equals one of
 * `texts`; null outside a git repository.
 */
export async function openRepository(
  folder: string,
  texts: readonly string[],
  repositories: Repositories,
): Promise<Repository | null> {
  const root = await repositories.top(folder);
  const files = root === null ? null : await repositories.files(root);
  if (root === null || files === null) return null;
  const here = await realpath(folder).catch(() => folder);
  const wanted = new Map<string, number>();
  for (const text of texts) {
    const key = comparable(text);
    if (key !== "") wanted.set(key, Buffer.byteLength(key));
  }
  const sizes = [...new Set(wanted.values())];
  const equal = new Map<string, string>();
  if (sizes.length > 0) {
    const fits = (size: number): boolean =>
      sizes.some((length) => length <= size && size <= 2 * length + SLACK_BYTES);
    const measured = await repositories.sizes(root, files);
    const found = await Promise.all(
      files.map(async (file, index) => {
        const size = measured[index] ?? null;
        if (size === null || !fits(size)) return null;
        const absolute = path.join(root, file);
        const key = await repositories.textOf(absolute);
        return wanted.has(key) ? { key, file: posix(path.relative(here, absolute)) } : null;
      }),
    );
    for (const hit of found) if (hit !== null && !equal.has(hit.key)) equal.set(hit.key, hit.file);
  }
  return Object.freeze({
    root,
    files,
    unitFolder: posix(path.relative(root, here)),
    fileEqualTo: (text: string) => equal.get(comparable(text)) ?? null,
  });
}
