/**
 * Reading the disk in the load phase. What is not there, or may not be read, is null: a link
 * may name anything. A read that fails because the machine cannot read right now (no file handle
 * left, a disk error) is a `MachineFailure`, never an absent file. A
 * workspace reads thousands of files at once, so only some reads run at a time.
 */
import type { Dirent, Stats } from "node:fs";
import { readdir, readFile, stat } from "node:fs/promises";

import { MachineFailure } from "../document/index.js";

/** The reads that run at a time: far below the lowest usual limit of open files, 256. */
const AT_ONCE = 64;
/** The error codes that say nothing about the file. */
const NOT_THE_FILE = new Set(["EMFILE", "ENFILE", "ENOMEM", "EIO", "EAGAIN"]);

let running = 0;
const waiting: (() => void)[] = [];

/** What `read` gives once it is its turn; null when the file is not there or not readable. */
async function orNull<T>(read: () => Promise<T>): Promise<T | null> {
  if (running >= AT_ONCE) await new Promise<void>((resolve) => void waiting.push(resolve));
  else running += 1;
  try {
    return await read();
  } catch (error) {
    if (error instanceof Error && "code" in error && NOT_THE_FILE.has(String(error.code))) {
      throw new MachineFailure(error.message, { cause: error });
    }
    return null;
  } finally {
    // The turn goes to the next one waiting, else it is free.
    const next = waiting.shift();
    if (next === undefined) running -= 1;
    else next();
  }
}

/** The file's text; null for none. */
export const textAt = (file: string): Promise<string | null> =>
  orNull(() => readFile(file, "utf8"));

/** What a file or folder is, a link followed; null for none. */
export const statAt = (at: string): Promise<Stats | null> => orNull(() => stat(at));

/** The entries of a folder; none when it is not there. */
export const entriesAt = async (folder: string): Promise<readonly Dirent[]> =>
  (await orNull(() => readdir(folder, { withFileTypes: true }))) ?? [];
