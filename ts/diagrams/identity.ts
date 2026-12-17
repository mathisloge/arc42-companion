/**
 * The identity of a D2 diagram across two versions of its page, and the files `d2 preview`
 * renders it into (ADR 0026; tool-package.md, `d2 preview`): the one place that names a
 * diagram, so the Change summary, `d2 preview` and `changes --open` agree on it.
 */
import path from "node:path";

import type { Diagram } from "./extract.js";

const isD2 = (diagram: Diagram): boolean => diagram.kind === "d2";

/**
 * A D2 diagram's key: its id, or `<page-stem>-<n>` for one without, `n` counting the D2
 * diagrams of its page from 1, those of a `d2::` macro included. `diagrams` are the page's
 * diagrams as `extractDiagrams` returns them, `diagram` among them.
 */
export function diagramKey(diagrams: readonly Diagram[], diagram: Diagram): string {
  if (diagram.id !== null) return diagram.id;
  const position = diagrams.filter(isD2).indexOf(diagram) + 1;
  return `${path.posix.parse(diagram.page).name}-${position}`;
}

/**
 * Each D2 diagram of `after` with the D2 diagram of `before` it is a version of, by key; null
 * for a new one. Of several with the same key, the n-th in `after` matches the n-th in
 * `before`. `after` and `before` are the diagrams of two versions of one page.
 */
export function matchBefore(
  after: readonly Diagram[],
  before: readonly Diagram[],
): Map<Diagram, Diagram | null> {
  const waiting = new Map<string, Diagram[]>();
  for (const diagram of before.filter(isD2)) {
    const key = diagramKey(before, diagram);
    waiting.set(key, [...(waiting.get(key) ?? []), diagram]);
  }
  return new Map(
    after
      .filter(isD2)
      .map((diagram) => [diagram, waiting.get(diagramKey(after, diagram))?.shift() ?? null]),
  );
}

/**
 * The files `d2 preview` renders a diagram into, under the workspace folder `folder`: in the
 * page's sketch folder, `sketch/` followed by `page`, the page's path relative to the folder
 * that holds the workspace folder, POSIX (a unit always lies inside it). A key is unique only
 * on its page (a `<page-stem>-<n>` can equal another page's id), so each page has a folder.
 */
export function sketchFiles(
  folder: string,
  page: string,
  key: string,
): { readonly beforeSvg: string; readonly afterSvg: string; readonly png: string } {
  const file = (suffix: string): string =>
    path.join(folder, "sketch", ...page.split("/"), `${key}.${suffix}`);
  return { beforeSvg: file("before.svg"), afterSvg: file("after.svg"), png: file("after.png") };
}
