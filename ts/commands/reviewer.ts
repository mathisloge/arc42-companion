/**
 * Showing a write for review (`changes --open`; tool-package.md, *The Change summary*): one
 * seam, `Reviewer`, picked once per run by `reviewerFor(io)`. The *VS Code* reviewer runs over
 * `Io.editor` and holds the only `--diff`; the *Review page* reviewer runs over `Io.browser`
 * and owns the large-write rule. `changes` asks a reviewer whether it wants the previews of a
 * write, renders them if so, and then asks it to show the write. Internal to `changes.ts`.
 */
import { createHash } from "node:crypto";
import { mkdir, readFile, writeFile } from "node:fs/promises";
import path from "node:path";

import { workspaceFolder, type Browser, type Editor, type Io } from "./io.js";
import { reviewPage } from "./review-page.js";
import type { DiagramPreview } from "./d2-preview.js";
import type { SaidFile, SaidItem } from "./said.js";

/** One file of a write: its two versions as texts, and where they come from. */
export interface Compared {
  /** Absolute. */
  readonly file: string;
  /** Relative to the working directory, POSIX. */
  readonly shown: string;
  /** The text before the write; null where the file was not there. */
  readonly before: string | null;
  /** The text after the write; null where the file is gone. */
  readonly after: string | null;
  /** The proposed copy, absolute; null when the file is compared with the index. */
  readonly proposed: string | null;
  /** The top folder of its git repository; null outside one. */
  readonly root: string | null;
}

/** A write to show: each file's versions and its said model, previews filled in. */
export type Write = readonly {
  readonly compared: Compared;
  readonly said: SaidFile<DiagramPreview>;
}[];

/** Shows a write for review. */
export interface Reviewer {
  /** Whether `changes --open` renders the write's diagram previews for it. */
  wantsPreviews(said: readonly SaidFile<DiagramPreview>[]): boolean;
  /** Show the write; `page` is the absolute path of the page it wrote, null for none. */
  show(write: Write): Promise<{ page: string | null }>;
}

/** The previews of a file's said items, in order. */
const previewsOf = (items: readonly SaidItem<DiagramPreview>[]): DiagramPreview[] =>
  items.flatMap((item) => [
    ...(item.preview === null ? [] : [item.preview]),
    ...previewsOf(item.children),
  ]);

/**
 * VS Code: it wants the previews of every write, and shows each file's diff view (the index
 * version written under `.arc42/review/`, or the proposed copy), a new file on its own, and
 * the PNGs of its rendered diagrams.
 */
function vsCode(editor: Editor, io: Io): Reviewer {
  return {
    wantsPreviews: () => true,
    show: async (write) => {
      for (const { compared, said } of write) {
        const { file, before, after, proposed, root } = compared;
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
 * files' change lines sum to 10 or more.
 */
function isLarge(files: readonly SaidFile<DiagramPreview>[]): boolean {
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
  for (const { shown, before, after } of write.map(({ compared }) => compared)) {
    for (const part of [shown, before ?? "", after ?? ""]) hash.update(`${part}\0`);
  }
  return hash.digest("hex").slice(0, 12);
}

/**
 * The Review page: it wants the previews of a large write only, and shows only a large write,
 * as a page written into the workspace folder's `review/` and opened in the browser; where
 * there is no browser, the page is still written. A smaller write writes and opens nothing.
 */
function reviewPageReviewer(browser: Browser | undefined, io: Io): Reviewer {
  return {
    wantsPreviews: isLarge,
    show: async (write) => {
      const said = write.map((file) => file.said);
      if (!isLarge(said)) return { page: null };
      const svgs: Map<DiagramPreview, { after: string | null; before: string | null }> = new Map();
      for (const preview of said.flatMap((file) => previewsOf(file.items))) {
        const svg = (file: string | null) =>
          file === null
            ? Promise.resolve(null)
            : readFile(path.resolve(io.cwd, file), "utf8").catch(() => null);
        const [after, before] = await Promise.all([
          svg(preview.svg_after),
          svg(preview.svg_before),
        ]);
        svgs.set(preview, { after, before });
      }
      const folder = await workspaceFolder(write[0]?.compared.root ?? io.cwd);
      const page = path.join(folder, "review", `${writeId(write)}.html`);
      await mkdir(path.dirname(page), { recursive: true });
      await writeFile(page, reviewPage(said, svgs));
      await browser?.open(page);
      return { page };
    },
  };
}

/** The reviewer of a run: VS Code where there is an editor, else the Review page. */
export const reviewerFor = (io: Io): Reviewer =>
  io.editor === undefined ? reviewPageReviewer(io.browser, io) : vsCode(io.editor, io);
