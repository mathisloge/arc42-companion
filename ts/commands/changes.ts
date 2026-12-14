/**
 * `changes <file>… [--proposed <copy>]… [--open] [--preview]`: the Change summary of one
 * write (ADR 0026, ADR 0027), one block per file in the order given. Each file is compared as
 * the git index holds it with the working tree, or, with `--proposed`, as it is with its
 * proposed copy. The domain works out what changed (`changesOf`); the wording module
 * (`said.ts`) says it; this file lays the said model out as the chat text, with its cut rule,
 * and as `--json`. Read-only, except `--preview` and `--open`, which write only into the
 * workspace folder: `--preview` renders every changed diagram as `d2 preview` does
 * (`sketch`), and `--open`, with an editor (`Io.editor`), renders them too, writes the index
 * version under `.arc42/review/` and opens the diff views and the diagrams' PNGs. Without an
 * editor, `--open` renders them for a large write only, writes its Review page
 * (`review-page.ts`) and opens it with the browser (`Io.browser`).
 */
import { createHash } from "node:crypto";
import { mkdir, readFile, writeFile } from "node:fs/promises";
import path from "node:path";

import { edgeCounts, type D2 } from "../diagrams/index.js";
import {
  changesOf,
  countsOf,
  placeLine,
  type Counts,
  type DiagramItem,
  type FileSummary,
  type Item,
  type PageAt,
} from "../domain/index.js";
import { indexVersion, pageVersion, unitOf, type Workspace } from "../workspace/index.js";
import { loadEngine } from "./d2.js";
import { sketch, type DiagramPreview } from "./d2-preview.js";
import { openFor, UsageError, workspaceFolder, writeJson, type Editor, type Io } from "./io.js";
import { reviewPage } from "./review-page.js";
import {
  isLarge,
  NO_CHANGE,
  REVIEW_PAGE,
  REWORDED,
  saidFile,
  whole,
  type Line,
  type Place,
  type SaidFile,
  type SaidItem,
} from "./said.js";

/** One file of the write: its two versions as texts. */
interface Compared {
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

/** One file's block of the summary: what changed, and how it is said. */
interface Block {
  readonly compared: Compared;
  readonly summary: FileSummary;
  /** Its version after the write, where its diagrams are rendered. */
  readonly now: PageAt;
  /** The place header of a line, on the side the file has a page. */
  readonly header: (line: number) => string;
  readonly said: SaidFile;
}

const readText = (file: string): Promise<string | null> => readFile(file, "utf8").catch(() => null);

const posix = (file: string): string => file.split(path.sep).join("/");

/** The two versions of each file, from the index or from its proposed copy. */
async function compare(files: readonly string[], proposed: readonly string[], io: Io) {
  if (proposed.length > 0 && proposed.length !== files.length) {
    throw new UsageError("give --proposed once per file, in the order of the files");
  }
  const compared: Compared[] = [];
  for (const [index, given] of files.entries()) {
    const file = path.resolve(io.cwd, given);
    const shown = posix(path.relative(io.cwd, file));
    const copy = proposed[index];
    const staged = await indexVersion(file);
    if (copy !== undefined) {
      const at = path.resolve(io.cwd, copy);
      const [before, after] = [await readText(file), await readText(at)];
      compared.push({ file, shown, before, after, proposed: at, root: staged?.root ?? null });
    } else if (staged === null) {
      throw new UsageError(`${given} is not in a git repository; give its --proposed copy`);
    } else {
      const after = await readText(file);
      compared.push({ file, shown, before: staged.text, after, proposed: null, root: staged.root });
    }
  }
  return compared;
}

/** A file's version in a workspace: its unit, its name there (else its file name), its page. */
async function placeIn(workspace: Workspace, file: string, text: string | null): Promise<PageAt> {
  const unit = unitOf(workspace.units, file);
  const name = unit === undefined ? path.basename(file) : posix(path.relative(unit.folder, file));
  const page = unit?.page(name) ?? (await pageVersion(file, text));
  return { unit, name, page };
}

/**
 * A changed diagram with its edges added and removed, where D2.js reads its versions; an
 * added or removed one is counted against an empty side.
 */
async function withEdges(
  item: DiagramItem,
  engine: () => Promise<D2 | null>,
  at: PageAt,
): Promise<DiagramItem> {
  const d2 = at.unit === undefined ? null : await engine();
  if (d2 === null || at.unit === undefined) return item;
  const counts = await edgeCounts(d2, item.after, item.before, at.unit.diagramStyle);
  return counts === null
    ? item
    : { ...item, edgesAdded: counts.added, edgesRemoved: counts.removed };
}

/** The summary of a file that is no page: one item, whether it was added, removed or changed. */
function fileSummary({ before, after, file }: Compared): FileSummary {
  if (before === after) return { items: [], reworded: [], counts: countsOf([]) };
  const change = before === null ? "added" : after === null ? "removed" : "changed";
  const name = path.basename(file);
  const old = change === "removed";
  const items: Item[] = [{ kind: "file", change, name, line: 1, old, order: 1 }];
  return { items, reworded: [], counts: countsOf(items) };
}

/**
 * The changed diagrams of a file with an after side, each rendered with its before as
 * `d2 preview` does; one that cannot be rendered is reported so.
 */
async function sketches(
  items: readonly Item[],
  engine: () => Promise<D2 | null>,
  after: PageAt,
  io: Io,
): Promise<Map<Item, DiagramPreview>> {
  const previews = new Map<Item, DiagramPreview>();
  for (const item of items) {
    if (item.kind !== "diagram" || item.after === null) continue;
    const { key, after: now } = item;
    const none = { id: key, line: now.line, png: null, svg_before: null, svg_after: null };
    const d2 = after.unit === undefined ? null : await engine();
    if (after.unit === undefined || d2 === null) {
      const reason = after.unit === undefined ? "the page is in no unit" : "D2.js could not load";
      previews.set(item, { ...none, changes: [], rendered: false, reason });
      continue;
    }
    previews.set(item, await sketch(d2, { key, after: now, before: item.before }, after.unit, io));
  }
  return previews;
}

/** The previews of a file's said items, in order. */
const previewsOf = (items: readonly SaidItem[]): DiagramPreview[] =>
  items.flatMap((item) => [
    ...(item.preview === null ? [] : [item.preview]),
    ...previewsOf(item.children),
  ]);

/**
 * In the editor: each file's diff view (the index version written under `.arc42/review/`,
 * or the proposed copy), a new file on its own, and the PNGs of its rendered diagrams.
 */
async function openInEditor(blocks: readonly Block[], editor: Editor, io: Io): Promise<void> {
  for (const { compared, said } of blocks) {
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
}

// ---------------------------------------------------------------------------------------
// The chat text: the said model laid out, with the cut rule

/** The most characters of a text an item shows before it is cut. */
const CUT_AT = 100;
/** What joins an added Entry's fields; never counted as a word. */
const JOIN = "·";

/**
 * The cut rule: a text longer than 100 characters is cut after the last whole word that ends
 * at or before character 100, followed by `… (<n> words more)`.
 */
function cut(text: string): string {
  if (text.length <= CUT_AT) return text;
  const words = text.split(" ");
  const kept: string[] = [];
  for (const word of words) {
    if ([...kept, word].join(" ").length > CUT_AT) break;
    kept.push(word);
  }
  while (kept.at(-1) === JOIN) kept.pop();
  const more = words.slice(kept.length).filter((word) => word !== JOIN).length;
  return `${kept.join(" ")}… (${more} ${more === 1 ? "word" : "words"} more)`;
}

/** A line with each of its texts cut. */
const cutLine = (line: Line): string =>
  line.map((piece) => (typeof piece === "string" ? piece : cut(piece.text))).join("");

/** A place as the chat prints it: `<path>:<line>`, or `:<line>` on the old side. */
const placeText = ({ line, side }: Place, shown: string): string =>
  `${side === "old" ? "" : shown}:${line}`;

/** Lines indented one level of a GFM list deeper. */
const indent = (lines: readonly string[]): string[] => lines.map((text) => `  ${text}`);

/** An item's list lines: its headline and place, its runs, its units, its children. */
function itemLines(said: SaidItem, shown: string): string[] {
  return [
    `- ${cutLine(said.headline)} · ${placeText(said.place, shown)}`,
    ...indent(said.runs.map((run) => `- ${cutLine(run)}`)),
    ...indent(
      said.units.map((unit) => `- ${cutLine(unit.headline)} · ${placeText(unit.place, shown)}`),
    ),
    ...indent(said.children.flatMap((child) => itemLines(child, shown))),
  ];
}

function asText(files: readonly SaidFile[]): string {
  if (files.every(({ header }) => header === null)) return `${NO_CHANGE}\n`;
  const texts = files.map(({ shown, header, countsLine, items, reworded }) => {
    if (header === null) return `${NO_CHANGE} · ${shown}`;
    const units = reworded.map(
      (unit) => `- ${cutLine(unit.headline)} · ${placeText(unit.place, shown)}`,
    );
    return [
      header,
      ...(countsLine === null ? [] : [countsLine]),
      ...items.flatMap((item) => itemLines(item, shown)),
      ...(units.length === 0 ? [] : [REWORDED, ...units]),
    ].join("\n");
  });
  return `${texts.join("\n\n")}\n`;
}

// ---------------------------------------------------------------------------------------
// --json: the said model, snake_case, every text in full

/** An object with the entries whose value is not null. */
const present = (entries: Record<string, unknown>): Record<string, unknown> =>
  Object.fromEntries(Object.entries(entries).filter(([, value]) => value !== null));

const saidJson = (said: { headline: Line; badge: string; place: Place; collapsed: boolean }) => ({
  headline: whole(said.headline),
  badge: said.badge,
  place: said.place,
  collapsed: said.collapsed,
});

/** A diagram's preview as `d2 preview --json` names a diagram, without its id and line. */
function previewJson({ id: _id, line: _line, ...preview }: DiagramPreview) {
  return preview;
}

/** An item as `--json` writes it. */
function itemJson(said: SaidItem): Record<string, unknown> {
  const { item } = said;
  const head = { kind: item.kind, ...saidJson(said) };
  const children = said.children.map(itemJson);
  switch (item.kind) {
    case "added":
    case "removed":
    case "changed":
    case "renamed":
    case "moved":
    case "restructured":
      return {
        ...head,
        entry_kind: item.entryKind,
        name: item.name,
        ...present({
          text: item.text,
          was: item.was,
          from: item.from,
          from_section: item.fromSection,
          to_section: item.toSection,
        }),
        fields: said.fields,
        children,
      };
    case "section_added":
    case "section_removed":
    case "section_moved":
      return {
        ...head,
        title: item.title,
        ...present({
          lines: item.lines,
          from_section: item.fromSection,
          to_section: item.toSection,
        }),
        children,
      };
    case "section_text":
      return {
        ...head,
        title: item.title,
        units: said.units.map((unit) => ({
          kind: unit.unit.kind,
          ...saidJson(unit),
          ...present({
            text: unit.unit.text,
            old: unit.unit.before,
            new: unit.unit.after,
            paragraphs: unit.unit.paragraphs,
          }),
        })),
        children,
      };
    case "diagram":
      return {
        ...head,
        key: item.key,
        change: item.change,
        edges_added: item.edgesAdded,
        edges_removed: item.edgesRemoved,
        ...(said.preview === null ? {} : { preview: previewJson(said.preview) }),
        children,
      };
    case "file":
      return { ...head, change: item.change, name: item.name, children };
    default:
      return item satisfies never;
  }
}

const countsJson = (counts: Counts) => ({
  added: counts.added,
  changed: counts.changed,
  renamed: counts.renamed,
  moved: counts.moved,
  removed: counts.removed,
  restructured: counts.restructured,
  reworded: counts.reworded,
  sections_added: counts.sectionsAdded,
  sections_removed: counts.sectionsRemoved,
  sections_moved: counts.sectionsMoved,
  diagrams_changed: counts.diagramsChanged,
  section_text_changed: counts.sectionTextChanged,
});

const fileJson = (said: SaidFile) => ({
  file: said.shown,
  header: said.header,
  counts_line: said.countsLine,
  change_lines: said.changeLines,
  counts: countsJson(said.counts),
  items: said.items.map(itemJson),
  reworded: said.reworded.map(({ reworded, headline, place }) => ({
    id: reworded.id,
    text: reworded.text,
    headline: whole(headline),
    place,
  })),
});

// ---------------------------------------------------------------------------------------
// The Review page

/**
 * The write id: the first 12 hex digits of the SHA-256 over every file of the write, in
 * order, its path and then both sides' contents, each ended by a NUL.
 */
function writeId(compared: readonly Compared[]): string {
  const hash = createHash("sha256");
  for (const { shown, before, after } of compared) {
    for (const part of [shown, before ?? "", after ?? ""]) hash.update(`${part}\0`);
  }
  return hash.digest("hex").slice(0, 12);
}

/** Write the Review page into the workspace folder's `review/`; its absolute path. */
async function writeReviewPage(blocks: readonly Block[], io: Io): Promise<string> {
  const svgs = new Map() as Map<DiagramPreview, { after: string | null; before: string | null }>;
  for (const preview of blocks.flatMap(({ said }) => previewsOf(said.items))) {
    const svg = (file: string | null) =>
      file === null ? Promise.resolve(null) : readText(path.resolve(io.cwd, file));
    const [after, before] = await Promise.all([svg(preview.svg_after), svg(preview.svg_before)]);
    svgs.set(preview, { after, before });
  }
  const compared = blocks.map(({ compared: each }) => each);
  const folder = await workspaceFolder(compared[0]?.root ?? io.cwd);
  const page = path.join(folder, "review", `${writeId(compared)}.html`);
  await mkdir(path.dirname(page), { recursive: true });
  await writeFile(
    page,
    reviewPage(
      blocks.map(({ said }) => said),
      svgs,
    ),
  );
  return page;
}

/** `changes <file>… [--proposed <copy>]… [--open] [--preview]`. */
export async function changes(
  options: { files: string[]; proposed: string[]; open: boolean; preview: boolean; json: boolean },
  io: Io,
): Promise<number> {
  const compared = await compare(options.files, options.proposed, io);
  const [earlier, later] = await Promise.all([
    openFor(io, { pages: new Map(compared.map(({ file, before }) => [file, before])) }),
    openFor(io, { pages: new Map(compared.map(({ file, after }) => [file, after])) }),
  ]);
  const editor = options.open ? io.editor : undefined;
  let loaded: Promise<D2 | null> | undefined;
  const engine = (): Promise<D2 | null> => (loaded ??= loadEngine(io).catch(() => null));
  let blocks: Block[] = [];
  let page = false;
  try {
    for (const item of compared) {
      const old = await placeIn(earlier, item.file, item.before);
      const now = await placeIn(later, item.file, item.after);
      let summary: FileSummary;
      if (old.page === null && now.page === null) {
        summary = fileSummary(item);
      } else {
        const changed = changesOf(old, now);
        const items: Item[] = [];
        for (const each of changed.items) {
          const at = now.unit === undefined ? old : now;
          items.push(each.kind === "diagram" ? await withEdges(each, engine, at) : each);
        }
        summary = { ...changed, items };
      }
      const header = (line: number): string =>
        placeLine(now.page === null ? old : now, line, { shown: item.shown });
      const said = saidFile(item.shown, summary, header);
      blocks.push({ compared: item, summary, now, header, said });
    }
    // Outside VS Code, `--open` writes a Review page for a large write only.
    page = options.open && editor === undefined && isLarge(blocks.map(({ said }) => said));
    if (options.preview || editor !== undefined || page) {
      const rendered: Block[] = [];
      for (const block of blocks) {
        const previews = await sketches(block.summary.items, engine, block.now, io);
        const said = saidFile(block.compared.shown, block.summary, block.header, previews);
        rendered.push({ ...block, said });
      }
      blocks = rendered;
    }
  } finally {
    await (await loaded)?.dispose();
  }
  if (editor !== undefined) await openInEditor(blocks, editor, io);
  const said = blocks.map((block) => block.said);
  let text = asText(said);
  let shown: string | null = null;
  if (page) {
    const written = await writeReviewPage(blocks, io);
    shown = posix(path.relative(io.cwd, written));
    text += `${REVIEW_PAGE} ${shown}\n`;
    await io.browser?.open(written);
  }
  if (options.json) {
    writeJson(io, {
      files: said.map(fileJson),
      summary: text,
      ...(shown === null ? {} : { review_page: shown }),
      exit_code: 0,
    });
  } else {
    io.stdout.write(text);
  }
  return 0;
}
