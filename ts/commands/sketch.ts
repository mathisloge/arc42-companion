/**
 * One diagram's change drawn into its page's sketch folder (`sketch`), for `d2 preview` and
 * `changes` alike, and what is reported for it (`DiagramPreview`): the files written, the
 * change lines, and why it was not rendered as a fact, which `said.ts` words. Internal to
 * `commands`.
 */
import { mkdir, writeFile } from "node:fs/promises";
import path from "node:path";

import { rasterise, sketchFiles, type DrawableChange, type SkipReason } from "../diagrams/index.js";
import type { DocumentationUnit, StyleUnread } from "../workspace/index.js";
import { workspaceFolder, type Io } from "./io.js";

/**
 * Why a diagram's preview was not rendered, as a fact: it includes other files, its system's
 * style is unread (and why), its page is in no unit, D2.js could not load, or the rasteriser
 * failed with its own `message`.
 */
export type NotRendered =
  | SkipReason<StyleUnread>
  | { readonly kind: "no-unit" | "no-engine" }
  | { readonly kind: "message"; readonly message: string };

/** One of D2's errors: its message at a line of `file`, relative to the working directory. */
export interface PreviewProblem {
  readonly file: string;
  readonly line: number;
  readonly message: string;
}

/**
 * What `d2 preview` and `changes --preview` report for one diagram; paths are relative to
 * the working directory. Not rendered, it carries why (`reason`), or D2's `problems` when D2
 * rejects it, never both and never neither.
 */
export type DiagramPreview = {
  /** The diagram's id, or `<page-stem>-<n>` for one without: its files' name. */
  readonly id: string;
  readonly line: number;
  readonly png: string | null;
  readonly svg_before: string | null;
  readonly svg_after: string | null;
  readonly changes: readonly string[];
  /**
   * The SVG documents written for its after and before, from their `<svg` on, so a reader
   * opens no file of `sketch/`; absent where none was written.
   */
  readonly drawn?: { readonly after: string; readonly before: string | null };
} & (
  | { readonly rendered: true }
  | { readonly rendered: false; readonly reason: NotRendered }
  | { readonly rendered: false; readonly problems: readonly PreviewProblem[] }
);

/** The report of a diagram that was not drawn, and why. */
export const notDrawn = (id: string, line: number, reason: NotRendered): DiagramPreview => ({
  ...undrawn(id, line),
  rendered: false,
  reason,
});

/** What is reported of a diagram with no file written. */
const undrawn = (id: string, line: number) => ({
  id,
  line,
  png: null,
  svg_before: null,
  svg_after: null,
  changes: [],
});

/** An SVG document from its `<svg` on. */
const fromSvg = (text: string): string => text.slice(Math.max(0, text.indexOf("<svg")));

/**
 * Render the `change` of one D2 diagram in `unit` (its `diagramChange` with that unit's style)
 * into its after's page's sketch folder as `key` (or as `stem`, when another sketch of the
 * run takes `key`), the after rasterised to PNG: what `d2 preview` and `changes --preview`
 * report for it. Never throws for the diagram itself: a diagram D2 rejects, one that includes
 * other files or whose style cannot be read (its unit's style), and one whose PNG cannot be
 * rasterised are reported with `rendered: false`.
 */
export async function sketch(
  change: DrawableChange<StyleUnread>,
  { key, stem = key }: { key: string; stem?: string },
  unit: DocumentationUnit,
  io: Io,
): Promise<DiagramPreview> {
  const shown = (file: string): string => path.relative(io.cwd, file).split(path.sep).join("/");
  const { after } = change;
  const preview = await change.preview();
  if (preview.kind === "skipped") return notDrawn(key, after.line, preview.why);
  if (preview.kind === "rejected") {
    const problems = preview.problems.map(({ file, ...problem }) => ({
      ...problem,
      file: shown(path.join(unit.folder, file)),
    }));
    return { ...undrawn(key, after.line), rendered: false, problems };
  }
  // The page relative to where the workspace folder sits: the repository root, or outside a
  // repository the working directory, which `unit.name` is relative to.
  const page = path.posix.join(unit.repository?.unitFolder ?? unit.name, after.page);
  const workspace = await workspaceFolder(unit.repository?.root ?? io.cwd);
  const files = sketchFiles(workspace, page, stem);
  await mkdir(path.dirname(files.png), { recursive: true });
  if (preview.before !== null) await writeFile(files.beforeSvg, preview.before);
  await writeFile(files.afterSvg, preview.after);
  const drawn = {
    ...undrawn(key, after.line),
    svg_before: preview.before === null ? null : shown(files.beforeSvg),
    svg_after: shown(files.afterSvg),
    changes: preview.changes,
    drawn: {
      after: fromSvg(preview.after),
      before: preview.before === null ? null : fromSvg(preview.before),
    },
  };
  try {
    await writeFile(files.png, await (io.raster ?? rasterise)(preview.after));
    return { ...drawn, png: shown(files.png), rendered: true };
  } catch (error) {
    return {
      ...drawn,
      rendered: false,
      reason: { kind: "message", message: error instanceof Error ? error.message : String(error) },
    };
  }
}
