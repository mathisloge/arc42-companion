/**
 * Reaching another unit, as every Site does it: the outcomes of the resolution order
 * (check-rules.md section 2), the `system_checkout` of the Local record `arc42.local.yml`,
 * and the read-only shallow fetch, once per repository and branch per run, through the
 * `Fetcher` unless `--offline`. Where a Site looks before fetching (a unit of the run, the
 * checkout, a local Antora content source) and in which order is the Site's own (`sites/`).
 * If no step works, the target is `unverified`, which is never a pass.
 *
 * All of it happens in the load phase; the outcomes are plain data afterwards.
 */
import { mkdtemp, readFile, rm } from "node:fs/promises";
import os from "node:os";
import path from "node:path";

import { parse } from "yaml";

import type { Fetcher } from "./fetcher.js";
import { isDirectory, isFile, posix } from "./paths.js";
import { loadRecord, RECORD_NAME, type SetupRecord } from "./setup-record.js";
import type { Missing, Unverified } from "./unit.js";

/** The other unit's folder is on disk. */
interface Found {
  readonly state: "found";
  readonly folder: string;
}

/** `Missing` that also says which part of a pointer is wrong. */
interface MissingPart extends Missing {
  /** The part of the pointer that is wrong: its path or its branch. */
  readonly field: "path" | "branch";
}

export type Outcome = Found | MissingPart | Unverified;

/** A System documentation found, with its Setup record as read once. */
interface FoundSystem extends Found {
  readonly record: SetupRecord;
}

/** Where a Subsystem documentation's System documentation was looked for, and what was there. */
export type SystemReach = FoundSystem | MissingPart | Unverified;

/** A Subsystem documentation's System documentation, found but not yet opened. */
export interface SystemOutcome {
  readonly outcome: SystemReach;
  /** Where the pointer is written, relative to the unit folder. */
  readonly file: string;
  readonly line: number;
}

export const found = (folder: string): Found => ({ state: "found", folder });

/**
 * An include or macro target resolved (`UnitSite.resolveTarget`): the file (absolute) that
 * is there, `missing` when the place it names holds none, `unverified` when the place
 * cannot be reached.
 */
export type ResolvedTarget =
  { readonly state: "found"; readonly file: string } | Missing | Unverified;

/**
 * The file `target` names relative to `page`, a page of the unit in `folder`; `missing` when
 * there is none (`isThere`, on disk by default).
 */
export async function fileBesidePage(
  folder: string,
  page: string,
  target: string,
  isThere: (file: string) => Promise<boolean> = isFile,
): Promise<ResolvedTarget> {
  const file = path.resolve(folder, path.dirname(page), target);
  return (await isThere(file))
    ? { state: "found", file }
    : { state: "missing", reason: `${posix(path.relative(folder, file))} does not exist` };
}

export const missing = (reason: string, field: "path" | "branch" = "path"): MissingPart => ({
  state: "missing",
  reason,
  field,
});

/** The folder `subpath` inside `root`, or why it is not there; `where` names `root` for the message. */
export async function inside(root: string, subpath: string, where: string): Promise<Outcome> {
  const folder = path.join(root, subpath);
  return (await isDirectory(folder))
    ? found(folder)
    : missing(`${subpath} does not exist in ${where}`);
}

/** Check that a folder holds a unit with `mode: system`; `shown` names it. */
export async function systemUnit(folder: string, shown: string): Promise<SystemReach> {
  const text = await readFile(path.join(folder, RECORD_NAME), "utf8").catch(() => null);
  if (text === null) return missing(`${shown} holds no ${RECORD_NAME}`);
  const record = loadRecord(text).valid;
  if (record === null) {
    return missing(`${shown} has an ${RECORD_NAME} that does not match its schema`);
  }
  if (record.mode !== "system") {
    return missing(`${shown} is a unit with mode ${record.mode}, not system`);
  }
  return { ...found(folder), record };
}

/** The Local record beside a unit's `arc42.yml` (documentation-structure.md section 2). */
const LOCAL_RECORD = "arc42.local.yml";

/** A Subsystem documentation's `system_checkout`: a local checkout of its System documentation's repository. */
export type LocalCheckout =
  | { readonly state: "unset" }
  /** The key is written, and names no folder: it is not used. */
  | { readonly state: "no-folder"; readonly value: string }
  | { readonly state: "folder"; readonly folder: string };

/**
 * The `system_checkout` of a Subsystem documentation's Local record, relative to its folder
 * (a leading `~` or `~/` is the home folder); unset for any other unit, and when the file, or
 * a string under the key, is missing.
 */
export async function localCheckoutOf(folder: string, record: SetupRecord): Promise<LocalCheckout> {
  const unset = { state: "unset" } as const;
  if (record.mode !== "subsystem") return unset;
  const text = await readFile(path.join(folder, LOCAL_RECORD), "utf8").catch(() => null);
  if (text === null) return unset;
  let data: unknown;
  try {
    data = parse(text, { version: "1.1" });
  } catch {
    return unset;
  }
  const value =
    typeof data === "object" && data !== null && "system_checkout" in data
      ? data.system_checkout
      : null;
  if (typeof value !== "string") return unset;
  // `~` is the home folder; `~name` (another user's) is not looked up, and "" names no folder.
  const home = value === "~" || value.startsWith("~/") ? os.homedir() + value.slice(1) : value;
  const checkout = path.resolve(folder, home);
  return home !== "" && !home.startsWith("~") && (await isDirectory(checkout))
    ? { state: "folder", folder: checkout }
    : { state: "no-folder", value };
}

/** Memoise an async lookup by a string key, so each target is resolved once per run. */
export function once<T>(): (key: string, compute: () => Promise<T>) => Promise<T> {
  const done = new Map<string, Promise<T>>();
  return (key, compute) => {
    let value = done.get(key);
    if (value === undefined) {
      value = compute();
      done.set(key, value);
    }
    return value;
  };
}

/** The fetch of one run; `offline` skips it. */
export class Reach {
  readonly #offline: boolean;
  readonly #fetcher: Fetcher;
  readonly #fetched = once<Outcome>();
  #count = 0;
  #scratch: Promise<string> | null = null;

  constructor({ offline, fetcher }: { offline: boolean; fetcher: Fetcher }) {
    this.#offline = offline;
    this.#fetcher = fetcher;
  }

  /** Drop everything the run fetched. */
  async close(): Promise<void> {
    if (this.#scratch !== null) await rm(await this.#scratch, { recursive: true, force: true });
  }

  /** Shallow-clone a repository into scratch space, once per run; `branch` null: its default. */
  fetch(repo: string, branch: string | null): Promise<Outcome> {
    return this.#fetched(`${repo}\0${branch}`, () => this.#clone(repo, branch, this.#count++));
  }

  async #clone(repo: string, branch: string | null, number: number): Promise<Outcome> {
    if (this.#offline)
      return { state: "unverified", target: repo, reason: "not reachable, --offline" };
    this.#scratch ??= mkdtemp(path.join(os.tmpdir(), "arc42-companion-"));
    const into = path.join(await this.#scratch, String(number));
    const fetched = await this.#fetcher.fetch({ repo, branch, into });
    if (fetched === "fetched") return found(into);
    if (fetched === "no-branch") {
      return missing(`branch ${branch} does not exist in ${repo}`, "branch");
    }
    return { state: "unverified", target: repo, reason: "not reachable" };
  }
}
