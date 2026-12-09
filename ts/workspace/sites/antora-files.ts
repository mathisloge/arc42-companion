/**
 * Antora playbooks and components: the content sources a unit's links lead through. Every
 * reader here answers "nothing" for a file it cannot read or parse, as the check treats an
 * Antora setup that is not there.
 */
import { glob, readdir, readFile, stat } from "node:fs/promises";
import path from "node:path";

import { isMap, isNode, isSeq, LineCounter, parseDocument } from "yaml";

/** A content source of an Antora playbook. */
export interface Source {
  readonly url: string;
  /** The first branch named without a pattern; null: the repository's default. */
  readonly branch: string | null;
  /** Relative to the source root; "" for the root itself. */
  readonly startPaths: readonly string[];
  /** The line of the source in the playbook. */
  readonly line: number;
  /** Whether the url is a path on this machine. */
  readonly local: boolean;
}

const REMOTE = /^(?:\w+:\/\/|[\w.-]+@[\w.-]+:)/u;
const BRANCH_PATTERN = /[*?{]/u;
/** A comma that separates start path entries: not inside a brace pattern such as `{a,b}`. */
const OUTSIDE_BRACES_COMMA = /,(?![^{]*\})/u;

/** YAML 1.2 with the line of every node, as Antora reads them: `url: .` is the string ".". */
function parse(text: string): { document: ReturnType<typeof parseDocument>; counter: LineCounter } {
  const counter = new LineCounter();
  return { document: parseDocument(text, { version: "1.2", lineCounter: counter }), counter };
}

function asRecord(value: unknown): Record<string, unknown> | null {
  return typeof value === "object" && value !== null && !Array.isArray(value)
    ? Object.fromEntries(Object.entries(value))
    : null;
}

/** A scalar as text: a path is written as a string, a number is its digits, anything else is none. */
function asText(value: unknown): string {
  return typeof value === "string" || typeof value === "number" ? String(value) : "";
}

/**
 * The start path entries of a content source: its `start_paths` (a string, a comma-separated
 * string or an array), else its `start_path`, else the repository root ("").
 */
function startPaths(source: Record<string, unknown>): string[] {
  const paths = source["start_paths"];
  const listed =
    typeof paths === "string"
      ? paths.split(OUTSIDE_BRACES_COMMA)
      : Array.isArray(paths)
        ? paths.map(asText)
        : [asText(source["start_path"])];
  return listed.map((item) => {
    // An exclusion's path is trimmed after its `!`: `!/docs/old/` drops `docs/old`.
    const entry = item.trim();
    const exclusion = entry.startsWith("!");
    const trimmed = (exclusion ? entry.slice(1) : entry).trim().replace(/^\/+|\/+$/gu, "");
    return exclusion ? `!${trimmed}` : trimmed;
  });
}

function branchOf(source: Record<string, unknown>): string | null {
  const branches = source["branches"];
  const names = typeof branches === "string" ? [branches] : Array.isArray(branches) ? branches : [];
  const plain = names.find(
    (name): name is string => typeof name === "string" && !BRANCH_PATTERN.test(name),
  );
  return plain ?? null;
}

/** The content sources of an Antora playbook; none when it cannot be read. */
export async function playbookSources(playbook: string): Promise<Source[]> {
  const text = await readFile(playbook, "utf8").catch(() => null);
  if (text === null) return [];
  const { document, counter } = parse(text);
  if (document.errors.length > 0) return [];
  const listed: unknown = document.getIn(["content", "sources"], true);
  if (!isSeq(listed)) return [];
  const items: readonly unknown[] = listed.items;
  const sources: Source[] = [];
  for (const item of items) {
    const source = asRecord(isNode(item) ? (item.toJS(document) as unknown) : item);
    const url = source?.["url"];
    if (source === null || typeof url !== "string") continue;
    const offset = isMap(item) ? (item.range?.[0] ?? 0) : 0;
    sources.push({
      url,
      branch: branchOf(source),
      startPaths: startPaths(source),
      line: counter.linePos(offset).line,
      local: !REMOTE.test(url),
    });
  }
  return sources;
}

/**
 * Whether the playbook's `ui.supplemental_files` reference a file whose path or contents
 * `names`; null when the playbook cannot be read. A folder written as the whole value
 * (`supplemental_files: ./supplemental-ui`) references the files below it.
 */
export async function supplementalFilesName(
  playbook: string,
  names: (value: unknown) => boolean,
): Promise<boolean | null> {
  const text = await readFile(playbook, "utf8").catch(() => null);
  if (text === null) return null;
  const { document } = parse(text);
  if (document.errors.length > 0) return null;
  const files: unknown = document.getIn(["ui", "supplemental_files"]);
  if (typeof files === "string") {
    const root = path.resolve(path.dirname(playbook), files);
    for await (const match of glob("**/*", { cwd: root })) if (names(match)) return true;
    return false;
  }
  if (!isSeq(files)) return false;
  return files.items.some((item) => {
    const entry = asRecord(isNode(item) ? (item.toJS(document) as unknown) : item);
    return entry !== null && (names(entry["path"]) || names(entry["contents"]));
  });
}

/** A playbook file name: `antora-playbook.yml`, `local-playbook.yaml`. */
const PLAYBOOK = /playbook.*\.ya?ml$/u;

/** `target` relative to `from`, POSIX. */
function relative(target: string, from: string): string {
  return path.relative(from, target).split(path.sep).join("/");
}

/** An Antora component found above a detected unit: its root folder and the files that tell. */
export interface ComponentEvidence {
  /** The nearest folder from the unit's up to the run root that holds an `antora.yml`. */
  readonly root: string;
  /** That `antora.yml`, then every playbook in the run root, relative to the run root. */
  readonly files: readonly string[];
  /** The first of those playbooks, relative to the component root; null for none. */
  readonly playbook: string | null;
}

/** The Antora component a detected unit's `folder` sits in, up to `runRoot`; null for none. */
export async function componentEvidence(
  folder: string,
  runRoot: string,
): Promise<ComponentEvidence | null> {
  for (let current = folder; ; current = path.dirname(current)) {
    const file = path.join(current, "antora.yml");
    if ((await stat(file).catch(() => null))?.isFile() === true) {
      const playbooks = (await readdir(runRoot).catch(() => []))
        .filter((name) => PLAYBOOK.test(name))
        .toSorted();
      const [first] = playbooks;
      return {
        root: current,
        files: [relative(file, runRoot), ...playbooks],
        playbook: first === undefined ? null : relative(path.join(runRoot, first), current),
      };
    }
    if (current === runRoot || path.dirname(current) === current) return null;
  }
}

/** The Antora component name in the `antora.yml` of a folder, if any. */
export async function componentName(folder: string): Promise<string | null> {
  const text = await readFile(path.join(folder, "antora.yml"), "utf8").catch(() => null);
  if (text === null) return null;
  const { document } = parse(text);
  if (document.errors.length > 0) return null;
  const name = asRecord(document.toJS())?.["name"];
  return typeof name === "string" ? name : null;
}

/** The `title` in the `antora.yml` of a folder and its line, if any. */
export async function componentTitle(
  folder: string,
): Promise<{ text: string; line: number } | null> {
  const text = await readFile(path.join(folder, "antora.yml"), "utf8").catch(() => null);
  if (text === null) return null;
  const { document, counter } = parse(text);
  if (document.errors.length > 0 || !isMap(document.contents)) return null;
  const pair = document.contents.items.find(
    (item) => isNode(item.key) && item.key.toJSON() === "title",
  );
  const value: unknown = isNode(pair?.value) ? pair.value.toJSON() : null;
  if (typeof value !== "string" || !isNode(pair?.key)) return null;
  return { text: value, line: counter.linePos(pair.key.range?.[0] ?? 0).line };
}

/** Document attributes by name, set hard and set soft (a value ending in `@`); null unsets one. */
export interface AttributeSets {
  readonly hard: Map<string, string | null>;
  readonly soft: Map<string, string | null>;
}

/** Antora's soft-set marker at the end of an attribute's value. */
const SOFT = "@";

/**
 * The `asciidoc.attributes` of a playbook or an `antora.yml`; none when there is no file or
 * it cannot be read. A value ending in `@` is set soft; `false` (or `false@`) and `~` unset
 * the attribute.
 */
export async function asciidocAttributes(file: string | null): Promise<AttributeSets> {
  const sets: AttributeSets = { hard: new Map(), soft: new Map() };
  const text = file === null ? null : await readFile(file, "utf8").catch(() => null);
  if (text === null) return sets;
  const { document } = parse(text);
  if (document.errors.length > 0) return sets;
  const attributes = asRecord(document.toJS())?.["asciidoc"];
  const entries = Object.entries(asRecord(asRecord(attributes)?.["attributes"]) ?? {});
  for (const [name, value] of entries) {
    if (value === false || value === null) {
      sets.hard.set(name, null);
      continue;
    }
    const written = value === true ? "" : asText(value);
    if (!written.endsWith(SOFT)) {
      sets.hard.set(name, written);
      continue;
    }
    const soft = written.slice(0, -SOFT.length);
    sets.soft.set(name, soft === "false" ? null : soft);
  }
  return sets;
}

/** The paths below `root` a start path entry matches, sorted; "" is the root itself. */
async function matching(root: string, pattern: string): Promise<string[]> {
  if (pattern === "") return [""];
  const matches: string[] = [];
  for await (const match of glob(pattern, { cwd: root })) matches.push(match);
  return matches.toSorted();
}

/**
 * The folders of a content source that can hold a component, as its start path entries name
 * them, in order: an entry may be a glob with braces, and an entry starting with `!` drops
 * the folders the entries before it matched. Both go through `fs.glob`, stable from Node 24.0
 * (`path.matchesGlob` is experimental before 24.8).
 */
export async function startFolders(root: string, patterns: readonly string[]): Promise<string[]> {
  let found: string[] = [];
  for (const pattern of patterns) {
    if (pattern.startsWith("!")) {
      const dropped = new Set(await matching(root, pattern.slice(1)));
      found = found.filter((match) => !dropped.has(match));
    } else found.push(...(await matching(root, pattern)));
  }
  const folders: string[] = [];
  for (const match of new Set(found)) {
    const folder = path.join(root, match);
    if ((await stat(folder).catch(() => null))?.isDirectory() === true) folders.push(folder);
  }
  return folders;
}
