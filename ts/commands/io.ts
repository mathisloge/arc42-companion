/**
 * What every subcommand shares: what it runs against (`Io`), its usage and environment errors, how it
 * asks for the units, how it loads D2.js and how it writes its output, and how the `bin`'s
 * editor and browser find a program on `PATH`. Internal to `commands`: the CLI reaches it
 * through `index.ts`.
 */
import { constants } from "node:fs";
import { access, mkdir, writeFile } from "node:fs/promises";
import path from "node:path";

import { loadD2, type D2, type D2Loader, type Rasteriser } from "../diagrams/index.js";
import { OWNERS, type SkillOwner } from "../engine/index.js";
import {
  unitsUnder,
  type DocumentationUnit,
  type Fetcher,
  type Units,
  type UnitsOptions,
} from "../workspace/index.js";

/** Where the CLI writes text; `isTTY` is true on a terminal. */
interface Writer {
  write(text: string): void;
  readonly isTTY?: boolean;
}

/**
 * What the CLI runs against: the process and git for the `bin`; in tests a case folder,
 * buffers and a fetcher that redirects to local repositories.
 */
export interface Io {
  readonly cwd: string;
  readonly stdout: Writer;
  readonly stderr: Writer;
  readonly fetcher: Fetcher;
  /** How D2.js is loaded: the real D2.js unless a test stands in for it. */
  readonly d2?: D2Loader | undefined;
  /** The text a subcommand reads (`markup`): the process's stdin; empty when absent. */
  readonly stdin?: AsyncIterable<string | Uint8Array> | undefined;
  /**
   * The low-level runner of the VS Code command line: `code` when the `bin` runs inside
   * VS Code; absent elsewhere. Only the VS Code reviewer (`reviewer.ts`) gives it arguments.
   */
  readonly editor?: Editor | undefined;
  /**
   * The low-level opener of one file in the user's browser: the `bin` builds it from the
   * environment; absent where none is found. Only the Review page reviewer calls it.
   */
  readonly browser?: Browser | undefined;
  /** How `d2 preview` rasterises an SVG: resvg-wasm unless a test stands in for it. */
  readonly raster?: Rasteriser | undefined;
}

/** An editor that opens files: `open(...args)` runs it with VS Code's `code` arguments. */
export interface Editor {
  open(...args: string[]): Promise<void>;
}

/** A browser that opens one file without waiting for it; it never fails for the file. */
export interface Browser {
  open(file: string): Promise<void>;
}

/** The environment the `bin`'s editor and browser are found in. */
export type Env = Readonly<Record<string, string | undefined>>;

/** Whether `program` is an executable file in a folder of `PATH`. */
export async function onPath(program: string, env: Env): Promise<boolean> {
  for (const folder of (env["PATH"] ?? "").split(path.delimiter).filter(Boolean)) {
    const found = await access(path.join(folder, program), constants.X_OK).then(
      () => true,
      () => false,
    );
    if (found) return true;
  }
  return false;
}

/** The workspace folder (tool-package.md, *Repository reads*). */
const WORKSPACE = ".arc42";

/**
 * The workspace folder `.arc42/` under `root` (the repository root, or outside a git
 * repository the working directory), created with its `.gitignore` of `*`, so nothing in
 * it is ever committed. Every subcommand that writes into the folder takes it from here.
 */
export async function workspaceFolder(root: string): Promise<string> {
  const folder = path.join(root, WORKSPACE);
  await mkdir(folder, { recursive: true });
  await writeFile(path.join(folder, ".gitignore"), "*\n");
  return folder;
}

/** A usage problem: bad arguments, or nothing to work on. */
export class UsageError extends Error {
  override readonly name = "UsageError";
}

/** An environment problem: something the package needs is not there (D2.js could not load). */
export class EnvironmentError extends Error {
  override readonly name = "EnvironmentError";
}

/** Load D2.js; an environment error when it cannot load. */
export async function loadEngine(io: Io): Promise<D2> {
  try {
    return await (io.d2 ?? loadD2)();
  } catch (error) {
    const reason = error instanceof Error ? error.message : String(error);
    throw new EnvironmentError(`D2.js could not load: ${reason}`);
  }
}

/**
 * The units under the working directory, for a subcommand: by default it fetches no other
 * repository and runs no diagram through D2.js; `check` asks for both. `files` reads another
 * version of the working directory, and `disk` shares what is read between the versions of a
 * run (`changes`).
 */
export function unitsFor(
  io: Io,
  {
    offline = true,
    validate = false,
    ...reading
  }: { offline?: boolean; validate?: boolean } & Pick<UnitsOptions, "files" | "disk"> = {},
): Units {
  const d2 = validate ? io.d2 : null;
  return unitsUnder({ ...reading, cwd: io.cwd, offline, fetcher: io.fetcher, d2 });
}

/** An `--owner` value as the owner it names; a usage error when it names none. */
export function parseOwner(value: string): SkillOwner {
  const owner = OWNERS.find((name) => name === value);
  if (owner !== undefined) return owner;
  throw new UsageError(`--owner ${value}: no such owner; the owners are ${OWNERS.join(", ")}`);
}

/**
 * The units `names` names, or every unit when it names none; a usage error when there is no
 * unit at all or no unit of a name, so a mistyped `--unit` never reports an empty list.
 */
export async function selected(
  units: Units,
  names: readonly string[],
  io: Io,
): Promise<readonly DocumentationUnit[]> {
  const opened =
    names.length === 0
      ? await units.all()
      : await units.at(names.map((name) => path.resolve(io.cwd, name)));
  const known = opened.map(({ name }) => name);
  const unknown = names.find((name) => !known.includes(name));
  if (opened.length > 0 && unknown === undefined) return opened;
  const all = await units.names();
  if (all.length === 0) {
    throw new UsageError("no documentation unit found under the working directory");
  }
  throw new UsageError(`--unit ${unknown}: no such unit; the units are ${all.join(", ")}`);
}

/** Everything on stdin, as UTF-8 text; empty without a stdin. */
export async function readStdin(io: Io): Promise<string> {
  const decoder = new TextDecoder();
  let text = "";
  for await (const chunk of io.stdin ?? []) {
    text += typeof chunk === "string" ? chunk : decoder.decode(chunk, { stream: true });
  }
  return text + decoder.decode();
}

/** A file relative to `folder`, POSIX: with the working directory, as the output names it. */
export const relativeTo = (folder: string, file: string): string =>
  path.relative(folder, file).split(path.sep).join("/");

/** Write a subcommand's `--json` output. */
export function writeJson(io: Io, value: unknown): void {
  io.stdout.write(`${JSON.stringify(value, null, 2)}\n`);
}

/** `count` and the noun, in the plural unless the count is 1. */
export function plural(count: number, noun: string): string {
  return `${count} ${noun}${count === 1 ? "" : "s"}`;
}
