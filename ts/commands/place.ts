/**
 * `place <file>:<line> [--new]`: the place line of one line of a page, for a stage's place
 * line and a source (ADR 0026): `<Page> › <section> — <path>:<line>`, inside an Entry with
 * the Entry's name after the section. `--new` gives the place of an Entry not written yet,
 * from the line it will be written after: the `new` Label follows the section. Read-only;
 * a line past the end of the file is a usage error.
 */
import path from "node:path";

import { placeLine } from "../domain/index.js";
import { unitOf } from "../workspace/index.js";
import { openFor, UsageError, type Io } from "./io.js";

/** The Label that marks the place of an Entry not written yet. */
const NEW_LABEL = "chat.new";
const WHERE = /^(.+):(\d+)$/u;

const posix = (file: string): string => file.split(path.sep).join("/");

/** `place <file>:<line> [--new]`. */
export async function place(options: { where: string; added: boolean }, io: Io): Promise<number> {
  const match = WHERE.exec(options.where);
  const line = Number(match?.[2] ?? 0);
  if (match?.[1] === undefined || line < 1) {
    throw new UsageError(`${options.where} is not <file>:<line>`);
  }
  const file = path.resolve(io.cwd, match[1]);
  const unit = unitOf((await openFor(io)).units, file);
  const name = unit === undefined ? "" : posix(path.relative(unit.folder, file));
  const page = unit?.page(name) ?? null;
  if (unit === undefined || page === null) {
    throw new UsageError(`${match[1]} is not a page of a documentation unit`);
  }
  const length = page.lines.at(-1) === "" ? page.lines.length - 1 : page.lines.length;
  if (line > length) {
    throw new UsageError(`${options.where} is past the end of the file (${length} lines)`);
  }
  const entry = options.added ? unit.labels.text(NEW_LABEL) : undefined;
  const shown = posix(path.relative(io.cwd, file));
  io.stdout.write(`${placeLine({ unit, name, page }, line, { shown, entry })}\n`);
  return 0;
}
