/**
 * The Format registry: the adapters, and the one a file is in by its suffix. The Setup record
 * takes its `format` values from the names here. Adding a format takes an adapter folder, its
 * name in `FormatName` (`page.ts`), its entry here, and its markup in `inline.ts` and
 * `presentation.ts`, which read both formats by patterns of their own; the full steps are in
 * docs/architecture/05-building-block-view.md, document.
 */
import path from "node:path";

import type { Format } from "../page.js";
import { asciidoc } from "./asciidoc/index.js";
import { markdown } from "./markdown/index.js";

/** Every page format; the first is the default and wins a tie in format detection. */
export const FORMATS: readonly [Format, ...Format[]] = [markdown, asciidoc];

/** The format of the page at `file`, by its suffix; null for a file that is no page. */
export function formatOf(file: string): Format | null {
  const suffix = path.extname(file);
  return FORMATS.find((format) => format.suffixes.includes(suffix)) ?? null;
}
