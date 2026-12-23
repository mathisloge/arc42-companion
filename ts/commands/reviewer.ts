/**
 * Showing a write for review (`changes --open`; tool-package.md, *The Change summary*): one
 * seam, `Reviewer`, picked once per run by `reviewerFor(io)`. The *VS Code* reviewer runs over
 * `Io.editor` and holds the only `--diff`; the *Review page* reviewer runs over `Io.browser`
 * and owns the large-write rule. `changes` hands it the write with every changed diagram's
 * preview rendered. Internal to `changes.ts`.
 */
import { createHash } from "node:crypto";
import { mkdir, writeFile } from "node:fs/promises";
import path from "node:path";

import { workspaceFolder, type Browser, type Editor, type Io } from "./io.js";
import { reviewPage } from "./review-page.js";
import type { DiagramPreview } from "./sketch.js";
import type { ReviewView } from "./review-view.js";
import type { SaidFile, SaidItem } from "./said.js";
import type { Versions } from "./write.js";

/** A write to show: each file's versions and its said model, its previews rendered. */
export type Write = readonly {
  readonly versions: Versions;
  readonly said: SaidFile;
}[];

/** Shows a write for review. */
export interface Reviewer {
  /**
   * Show the write, laid out as `view`; `page` is the absolute path of the page it wrote,
   * null for none.
   */
  show(write: Write, view: ReviewView): Promise<{ page: string | null }>;
}

/** The previews of a file's said items, in order; a diagram is never another item's child. */
const previewsOf = (items: readonly SaidItem[]): DiagramPreview[] =>
  items.flatMap(({ preview }) => preview ?? []);

/**
 * VS Code: it shows each file's diff view (the index
 * version written under `.arc42/review/`, or the proposed copy), a new file on its own, and
 * the PNGs of its rendered diagrams.
 */
function vsCode(editor: Editor, io: Io): Reviewer {
  return {
    show: async (write) => {
      for (const { versions, said } of write) {
        const { file, before, after, proposed, root } = versions;
        const folder = await workspaceFolder(root ?? io.cwd);
        if (proposed !== null) {
          await (before === null ? editor.open(proposed) : editor.open("--diff", file, proposed));
        } else if (before === null || after === null) {
          if (after !== null) await editor.open(file);
        } else {
          const review = path.join(folder, "review", path.relative(root ?? io.cwd, file));
          await mkdir(path.dirname(review), { recursive: true });
          await writeFile(review, before);
          await editor.open("--diff", review, file);
        }
        for (const { png } of previewsOf(said.items)) {
          if (png !== null) await editor.open(path.resolve(io.cwd, png));
        }
      }
      return { page: null };
    },
  };
}

/** The summed change lines from which a write is large. */
const LARGE_WRITE_LINES = 10;

/**
 * Whether a write is large: a diagram changed; a section was added, removed or moved; or its
 * files' change lines sum to 10 or more. `changes --open` renders every changed diagram before
 * it asks for a reviewer, because one changed diagram alone makes a write large: a rule that let
 * a write with a diagram be small would render previews nobody sees.
 */
function isLarge(files: readonly SaidFile[]): boolean {
  const counts = files.map((file) => file.counts);
  if (counts.some((each) => each.diagramsChanged > 0)) return true;
  if (counts.some((each) => each.sectionsAdded + each.sectionsRemoved + each.sectionsMoved > 0)) {
    return true;
  }
  return files.reduce((n, file) => n + file.changeLines, 0) >= LARGE_WRITE_LINES;
}

/**
 * The write id: the first 12 hex digits of the SHA-256 over every file of the write, in
 * order, its path and then both sides' contents, each ended by a NUL.
 */
function writeId(write: Write): string {
  const hash = createHash("sha256");
  for (const { shown, before, after } of write.map(({ versions }) => versions)) {
    for (const part of [shown, before ?? "", after ?? ""]) hash.update(`${part}\0`);
  }
  return hash.digest("hex").slice(0, 12);
}

/**
 * The Review page: it shows only a large write, as a page written into the workspace folder's
 * `review/` and opened in the browser; where there is no browser, the page is still written. A
 * smaller write writes and opens nothing.
 */
function reviewPageReviewer(browser: Browser | undefined, io: Io): Reviewer {
  return {
    show: async (write, view) => {
      if (!isLarge(write.map((file) => file.said))) return { page: null };
      const folder = await workspaceFolder(write[0]?.versions.root ?? io.cwd);
      const page = path.join(folder, "review", `${writeId(write)}.html`);
      await mkdir(path.dirname(page), { recursive: true });
      await writeFile(
        page,
        reviewPage(
          view,
          write.map(({ versions }) => versions.shown),
        ),
      );
      await browser?.open(page);
      return { page };
    },
  };
}

/** The reviewer of a run: VS Code where there is an editor, else the Review page. */
export const reviewerFor = (io: Io): Reviewer =>
  io.editor === undefined ? reviewPageReviewer(io.browser, io) : vsCode(io.editor, io);
