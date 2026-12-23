/**
 * Which folders under the working directory hold a documentation unit, asked one question at a
 * time: the unit around a path, the units inside a folder, the unit a repository path names,
 * or every unit. Each answer looks only as far as its question needs, and all agree on what a
 * unit's folder is:
 *
 * - a folder with a Setup record. Nothing inside it is detected, so the nearest record above a
 *   path decides without reading a page;
 * - without a record around it, a folder the detection procedure recognises as arc42
 *   (documentation-structure.md section 3), which reads its pages;
 * - for detected units inside an Antora component, the component's root in their place
 *   (check-rules.md section 2, No Setup record): it waits for its Setup record.
 *
 * Hidden folders, `node_modules` and links to folders are never looked into. A folder's unit is
 * described (its record read, or its values detected) only when it is opened.
 */
import { readFile } from "node:fs/promises";
import path from "node:path";

import { FORMATS, type Format } from "../document/index.js";
import { chapterAnchor, chapterOf } from "./chapters.js";
import type { Files } from "./files.js";
import { isWithin, posix } from "./paths.js";
import {
  CHAPTER_KEYS,
  loadRecord,
  RECORD_NAME,
  type ChapterKey,
  type ChapterTarget,
  type RecordFile,
  type SetupRecord,
} from "./setup-record.js";
import { componentEvidence, type ComponentEvidence } from "./sites/antora-files.js";
import type { WaitingForSetup } from "./unit.js";

/** A unit found, before its pages are read. */
export interface FoundUnit {
  readonly folder: string;
  readonly record: SetupRecord;
  readonly recordFile: RecordFile | null;
  /** Set for detected units inside an Antora component. */
  readonly waitingForSetup?: WaitingForSetup;
}

const SKIPPED_FOLDERS = new Set(["node_modules"]);

const isSkipped = (name: string): boolean => name.startsWith(".") || SKIPPED_FOLDERS.has(name);

interface Folder {
  readonly folder: string;
  readonly files: readonly string[];
}

/** `top` and the folders below it with their files, top-down, leaving out those in `skip` and skipped ones. */
export async function walk(
  all: Files,
  top: string,
  skip: ReadonlySet<string> = new Set(),
): Promise<Folder[]> {
  const { files, folders } = await all.entries(top);
  const below = await Promise.all(
    folders
      .filter((name) => !isSkipped(name) && !skip.has(path.join(top, name)))
      .map((name) => walk(all, path.join(top, name), skip)),
  );
  return [{ folder: top, files }, ...below.flat()];
}

/** Order folders part by part, not as one string, so `a/b` comes before `a-b`. */
export function compareFolders(a: string, b: string): number {
  const left = a.split(path.sep);
  const right = b.split(path.sep);
  for (let index = 0; index < Math.min(left.length, right.length); index += 1) {
    const x = left[index] ?? "";
    const y = right[index] ?? "";
    if (x !== y) return x < y ? -1 : 1;
  }
  return left.length - right.length;
}

/** A Single-repo record in English with the given format and chapter map. */
function withChapters(
  format: SetupRecord["format"],
  entry: (key: ChapterKey) => ChapterTarget | "absent",
): SetupRecord {
  return {
    version: 1,
    mode: "single-repo",
    format,
    site: { kind: "plain" },
    language: "en",
    // oxlint-disable-next-line typescript/no-unsafe-type-assertion -- one entry per chapter key
    chapters: Object.fromEntries(
      CHAPTER_KEYS.map((key) => [key, entry(key)]),
    ) as SetupRecord["chapters"],
    diagram_bridge: false,
  };
}

/** Detect a folder's values, or null when it is not recognisably arc42. */
async function detect(folder: string, all: Files): Promise<SetupRecord | null> {
  const found = new Map<ChapterKey, ChapterTarget>();
  const formats: Format[] = [];
  for (const name of (await all.entries(folder)).files) {
    const page = await all.page(path.join(folder, name));
    if (page === null) continue;
    for (const heading of page.headings) {
      const key = chapterOf(name, heading.text);
      if (key === null || found.has(key)) continue;
      found.set(key, { page: name, anchor: heading.anchor ?? chapterAnchor(key) });
      formats.push(page.format);
    }
  }
  const topChapters = [...found.keys()].filter((key) => !key.includes("."));
  if (!found.has("1") || topChapters.length < 2) return null;
  // The format of most chapters; of equal counts, the one listed first.
  const count = (format: Format): number => formats.filter((item) => item === format).length;
  const [first, ...others] = FORMATS;
  const format = others.reduce((best, other) => (count(other) > count(best) ? other : best), first);
  return withChapters(format.name, (key) => found.get(key) ?? "absent");
}

/** A unit without a Setup record: the detected folder, and the Antora component around it, if any. */
interface Detected {
  readonly folder: string;
  readonly record: SetupRecord;
  readonly component: ComponentEvidence | null;
}

export class Discovery {
  readonly #all: Files;
  readonly #root: string;
  readonly #detected = new Map<string, Promise<Detected | null>>();
  #folders: Promise<readonly Folder[]> | null = null;

  /** The units under `root` (absolute), as the files `all` have them. */
  constructor(all: Files, root: string) {
    this.#all = all;
    this.#root = root;
  }

  /** Every folder under the root with its files, top-down, in or outside a unit. */
  folders(): Promise<readonly Folder[]> {
    return (this.#folders ??= walk(this.#all, this.#root));
  }

  /** The folder of the innermost unit that is `at` (absolute) or lies around it; null for none. */
  async around(at: string): Promise<string | null> {
    const above = await this.#above(at);
    for (const folder of above) if (await this.#isRecorded(folder)) return folder;
    for (const folder of above) {
      const component = await componentEvidence(this.#all, folder, this.#root);
      if (component === null) {
        if ((await this.#detect(folder)) !== null) return folder;
      } else if ((await this.#candidate(folder)) !== null) {
        return folder;
      }
    }
    return null;
  }

  /** The folders of the units inside `folder`, itself left out. */
  async below(folder: string): Promise<readonly string[]> {
    return (await this.#unitsIn(folder)).filter((unit) => unit !== folder);
  }

  /**
   * The first unit folder other than `folder` whose path ends in `subpath`, units with a Setup
   * record before the others, each in folder order; null for none.
   */
  async endingWith(subpath: string, folder: string): Promise<string | null> {
    const end = `/${subpath}`.replaceAll("/", path.sep);
    const fits = (unit: string): boolean => unit !== folder && unit.endsWith(end);
    const named = (await this.folders()).filter((each) => fits(each.folder));
    const recorded = named.find(({ files }) => files.includes(RECORD_NAME));
    if (recorded !== undefined) return recorded.folder;
    return named.length === 0 ? null : ((await this.#unitsIn(this.#root)).find(fits) ?? null);
  }

  /** The folder of every unit, ordered by folder. */
  async every(): Promise<readonly string[]> {
    return (await this.#unitsIn(this.#root)).toSorted(compareFolders);
  }

  /** The unit in `folder`, one that this discovery found. */
  async describe(folder: string): Promise<FoundUnit> {
    if (!(await this.#isRecorded(folder))) {
      const candidate = await this.#candidate(folder);
      if (candidate !== null) return candidate;
    }
    const unit = await describeAlone(folder, this.#all);
    if (unit === null) throw new Error(`${folder} holds no documentation unit`);
    return unit;
  }

  /** `at` and the folders above it that a walk from the root reaches, innermost first. */
  async #above(at: string): Promise<string[]> {
    if (!isWithin(at, this.#root)) return [];
    const above = [this.#root];
    let folder = this.#root;
    for (const name of path.relative(this.#root, at).split(path.sep)) {
      if (isSkipped(name) || !(await this.#all.entries(folder)).folders.includes(name)) break;
      folder = path.join(folder, name);
      above.unshift(folder);
    }
    return above;
  }

  async #isRecorded(folder: string): Promise<boolean> {
    return (await this.#all.entries(folder)).files.includes(RECORD_NAME);
  }

  #detect(folder: string): Promise<Detected | null> {
    let detected = this.#detected.get(folder);
    if (detected === undefined) {
      detected = detect(folder, this.#all).then(async (record) =>
        record === null
          ? null
          : { folder, record, component: await componentEvidence(this.#all, folder, this.#root) },
      );
      this.#detected.set(folder, detected);
    }
    return detected;
  }

  /** The folders with a Setup record in `top`, and the units detected outside them, each in walk order. */
  async #find(top: string): Promise<{ recorded: string[]; detected: Detected[] }> {
    const recorded: string[] = [];
    const outside: string[] = [];
    // The folders in a unit with a record; the walk is top-down, so a parent comes first.
    const inRecorded = new Set<string>();
    for (const above of await this.#above(top)) {
      if (above !== top && (await this.#isRecorded(above))) inRecorded.add(path.dirname(top));
    }
    const walked = top === this.#root ? await this.folders() : await walk(this.#all, top);
    for (const { folder, files } of walked) {
      const isRecorded = files.includes(RECORD_NAME);
      if (isRecorded) recorded.push(folder);
      if (isRecorded || inRecorded.has(path.dirname(folder))) inRecorded.add(folder);
      else outside.push(folder);
    }
    const detected = await Promise.all(outside.map((folder) => this.#detect(folder)));
    return { recorded, detected: detected.filter((unit) => unit !== null) };
  }

  /** The units `top` holds, itself included: those with a Setup record, then the others. */
  async #unitsIn(top: string): Promise<string[]> {
    const { recorded, detected } = await this.#find(top);
    const others = new Set(detected.map(({ folder, component }) => component?.root ?? folder));
    return [...recorded, ...others].filter((folder) => isWithin(folder, top));
  }

  /** The unit that waits for its Setup record in `folder`, the root of an Antora component; null for none. */
  async #candidate(folder: string): Promise<FoundUnit | null> {
    const own = await componentEvidence(this.#all, folder, this.#root);
    if (own?.root !== folder) return null;
    const { detected } = await this.#find(folder);
    const first = detected.find(({ component }) => component?.root === folder);
    if (first?.component == null) return null;
    const { files, playbook } = first.component;
    const [evidence = ""] = files;
    return {
      folder,
      record: {
        ...withChapters(first.record.format, () => "absent"),
        site: { kind: "antora", playbook },
      },
      recordFile: null,
      waitingForSetup: {
        evidence: files,
        at: { file: posix(path.relative(folder, path.join(this.#root, evidence))), line: 1 },
      },
    };
  }
}

/** The unit in a folder on its own, wherever it is: its record when it has one, else what detection recognises, else none. */
export async function describeAlone(folder: string, all: Files): Promise<FoundUnit | null> {
  if (!(await all.entries(folder)).files.includes(RECORD_NAME)) {
    const record = await detect(folder, all);
    return record === null ? null : { folder, record, recordFile: null };
  }
  const file = path.join(folder, RECORD_NAME);
  const text = await all.text(file);
  // Detection never stands in for a record that is there.
  if (text === null) {
    const cause: unknown = await readFile(file).then(
      () => null,
      (error: unknown) => error,
    );
    throw new Error(`${file} cannot be read`, { cause });
  }
  const recordFile = loadRecord(text);
  const record =
    recordFile.valid ??
    (await detect(folder, all)) ??
    withChapters(FORMATS[0].name, () => "absent");
  return { folder, record, recordFile };
}
