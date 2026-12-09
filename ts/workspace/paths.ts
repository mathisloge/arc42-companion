/** Path and link-target helpers shared by the load phase's modules. */
import { stat } from "node:fs/promises";
import path from "node:path";

import { linkTarget } from "../document/index.js";

/** Whether a path is a folder (a link to one counts). */
export async function isDirectory(folder: string): Promise<boolean> {
  return (await stat(folder).catch(() => null))?.isDirectory() === true;
}

/** Whether a path is a file (a link to one counts). */
export async function isFile(file: string): Promise<boolean> {
  return (await stat(file).catch(() => null))?.isFile() === true;
}

/** A path with POSIX separators. */
export function posix(file: string): string {
  return file.split(path.sep).join("/");
}

/** Whether `child` is `parent` or lies below it. */
export function isWithin(child: string, parent: string): boolean {
  return (
    child === parent || child.startsWith(parent.endsWith(path.sep) ? parent : parent + path.sep)
  );
}

/** Whether `child` lies below `parent`, and is not `parent` itself. */
export function isBelow(child: string, parent: string): boolean {
  return child !== parent && isWithin(child, parent);
}

/** Decode percent-escapes; an escape that is no valid UTF-8 stays as written. */
export function percentDecoded(text: string): string {
  return text.replace(/(?:%[0-9a-f]{2})+/giu, (run) => {
    try {
      return decodeURIComponent(run);
    } catch {
      return run;
    }
  });
}

/** A link target that starts with a scheme (`https:`, `mailto:`, `xref:`). */
export const SCHEME = /^[A-Za-z][\w+.-]*:/u;
/** A link target that is a URL (`https://…`). */
export const URL_START = /^\w+:\/\//u;

/** A link target split at its first `#`: the part before it as written, the anchor decoded (null when empty). */
export function splitTarget(target: string): { base: string; anchor: string | null } {
  const { page, anchor } = linkTarget(target);
  const decoded = percentDecoded(anchor ?? "");
  return { base: page, anchor: decoded === "" ? null : decoded };
}

function repoKey(url: string): string {
  return url
    .replace(/\/+$/u, "")
    .replace(/\.git$/u, "")
    .toLowerCase();
}

/** Whether two repository URLs name the same repository. */
export function sameRepo(first: string, second: string): boolean {
  return repoKey(first) === repoKey(second);
}
