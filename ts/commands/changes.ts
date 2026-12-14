/**
 * `changes <file>… [--proposed <copy>]… [--open] [--preview]`: the Change summary of one
 * write (ADR 0026, ADR 0027), one block per file in the order given. Each file is compared as
 * the git index holds it with the working tree, or, with `--proposed`, as it is with its
 * proposed copy. The domain works out the grouped model (`changesOf`); this file renders it
 * as the chat text, with its cut rule, and as `--json`. Read-only, except `--preview` and
 * `--open`, which write only into the workspace folder: `--preview` renders every changed
 * diagram as `d2 preview` does (`sketch`), and `--open`, with an editor (`Io.editor`),
 * renders them too, writes the index version under `.arc42/review/` and opens the diff views
 * and the diagrams' PNGs. Without an editor, `--open` renders them for a large write only,
 * writes its Review page (`review-page.ts`) and opens it with the browser (`Io.browser`).
 */
import { createHash } from "node:crypto";
import { mkdir, readFile, writeFile } from "node:fs/promises";
import path from "node:path";

import { edgeCounts, type D2 } from "../diagrams/index.js";
import {
  changesOf,
  countsOf,
  placeLine,
  withEdgeCounts,
  type Counts,
  type DiagramItem,
  type EntryItem,
  type FileSummary,
  type Item,
  type PageAt,
  type Segment,
  type TextUnit,
} from "../domain/index.js";
import { indexVersion, pageVersion, unitOf, type Workspace } from "../workspace/index.js";
import { loadEngine } from "./d2.js";
import { sketch, type DiagramPreview } from "./d2-preview.js";
import { openFor, UsageError, workspaceFolder, writeJson, type Editor, type Io } from "./io.js";
import { reviewPage } from "./review-page.js";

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

/** One file's block of the summary. */
interface Block {
  readonly compared: Compared;
  /** The place line of its first change; null when it did not change. */
  readonly header: string | null;
  readonly summary: FileSummary;
  /** Its changed diagrams, rendered; empty unless they were rendered. */
  readonly diagrams: readonly DiagramPreview[];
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

/** A changed diagram with its edges added and removed, where D2.js reads both versions. */
async function withEdges(
  item: DiagramItem,
  engine: () => Promise<D2 | null>,
  after: PageAt,
): Promise<DiagramItem> {
  const d2 = after.unit === undefined ? null : await engine();
  if (d2 === null || after.unit === undefined) return item;
  const counts = await edgeCounts(d2, item.after, item.before, after.unit.diagramStyle);
  return counts === null ? item : withEdgeCounts(item, counts);
}

/** The summary of a file that is no page: one item, whether it was added, removed or changed. */
function fileSummary({ before, after, file }: Compared): FileSummary {
  if (before === after) return { items: [], reworded: [], counts: countsOf([]) };
  const change = before === null ? "added" : after === null ? "removed" : "changed";
  const name = path.basename(file);
  const items: Item[] = [{ kind: "file", change, name, line: 1, old: false, order: 1 }];
  return { items, reworded: [], counts: countsOf(items) };
}

/**
 * The changed diagrams of a file's version `after` (those added or changed), each rendered
 * with its before as `d2 preview` does; one that cannot be rendered is reported so.
 */
async function sketches(
  items: readonly Item[],
  engine: () => Promise<D2 | null>,
  after: PageAt,
  io: Io,
): Promise<DiagramPreview[]> {
  const previews: DiagramPreview[] = [];
  for (const item of items) {
    if (item.kind !== "diagram" || item.after === null) continue;
    const { key, after: now } = item;
    const none = { id: key, line: now.line, png: null, svg_before: null, svg_after: null };
    const d2 = after.unit === undefined ? null : await engine();
    if (after.unit === undefined || d2 === null) {
      const reason = after.unit === undefined ? "the page is in no unit" : "D2.js could not load";
      previews.push({ ...none, changes: [], rendered: false, reason });
      continue;
    }
    previews.push(await sketch(d2, { key, after: now, before: item.before }, after.unit, io));
  }
  return previews;
}

/**
 * In the editor: each file's diff view (the index version written under `.arc42/review/`,
 * or the proposed copy), a new file on its own, and the PNGs of its rendered diagrams.
 */
async function openInEditor(blocks: readonly Block[], editor: Editor, io: Io): Promise<void> {
  for (const { compared, diagrams } of blocks) {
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
    for (const { png } of diagrams) if (png !== null) await editor.open(path.resolve(io.cwd, png));
  }
}

// ---------------------------------------------------------------------------------------
// The chat text

/** The most characters of a text an item shows before it is cut. */
const CUT_AT = 100;
/** The words of context around a changed run of words. */
const CONTEXT = 3;
/** The text of an empty value. */
const NONE = "—";
/** What joins an added Entry's fields; never counted as a word. */
const JOIN = "·";

/** `n thing`, or `n things` for any other number than one. */
const counted = (n: number, one: string, more: string): string => `${n} ${n === 1 ? one : more}`;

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
  return `${kept.join(" ")}… (${counted(more, "word", "words")} more)`;
}

/** The counts line: every count that is not zero, in the spec's order. */
function countsLine(counts: Counts): string {
  const entries = [
    [counts.added, "added"],
    [counts.changed, "changed"],
    [counts.renamed, "renamed"],
    [counts.moved, "moved"],
    [counts.removed, "removed"],
    [counts.restructured, "restructured"],
    [counts.reworded, "reworded"],
  ] as const;
  const sections = [
    [counts.sectionsAdded, "section added", "sections added"],
    [counts.sectionsRemoved, "section removed", "sections removed"],
    [counts.sectionsMoved, "section moved", "sections moved"],
    [counts.diagramsChanged, "diagram changed", "diagrams changed"],
  ] as const;
  return [
    ...entries.filter(([n]) => n > 0).map(([n, word]) => `${n} ${word}`),
    ...sections.filter(([n]) => n > 0).map(([n, one, more]) => counted(n, one, more)),
    ...(counts.sectionTextChanged ? ["section text changed"] : []),
  ].join(" · ");
}

/** The words of a text, separated by whitespace. */
const wordsIn = (text: string): string[] => text.split(" ").filter(Boolean);

/** Lines indented one level of a GFM list deeper. */
const indent = (lines: readonly string[]): string[] => lines.map((text) => `  ${text}`);

/**
 * The lines of a changed field: one per changed run of words, with its context. A field of a
 * restructured Entry holds only added words (text found nowhere on the old side) and prints
 * `<field>: added <run>`.
 */
function runLines(field: string, segments: readonly Segment[], restructured = false): string[] {
  const lines: string[] = [];
  for (const [index, segment] of segments.entries()) {
    // A run starts at a changed segment after a same one, or at the start.
    if (segment.op === "same" || (segments[index - 1]?.op ?? "same") !== "same") continue;
    let end = index;
    while ((segments[end + 1]?.op ?? "same") !== "same") end += 1;
    const run = segments.slice(index, end + 1);
    const lead = segments.slice(0, index).flatMap(({ text }) => wordsIn(text));
    const trail = segments.slice(end + 1).flatMap(({ text }) => wordsIn(text));
    const before = lead.slice(-CONTEXT);
    const after = trail.slice(0, CONTEXT);
    const side = (op: Segment["op"]): string => {
      const changed = run.filter((part) => part.op === op).flatMap(({ text }) => wordsIn(text));
      const text = [...before, ...changed, ...after].join(" ");
      if (text === "") return NONE;
      const open = lead.length > before.length ? "… " : "";
      const close = trail.length > after.length ? " …" : "";
      return `${open}${cut(text)}${close}`;
    };
    lines.push(
      restructured ? `${field}: added ${side("add")}` : `${field}: ${side("del")} → ${side("add")}`,
    );
  }
  return lines;
}

/** The text of an item, its place appended: ` · <path>:<line>`, or ` · :<line>` on the old side. */
function itemLines(item: Item, shown: string): string[] {
  const place = `${item.old ? "" : shown}:${item.line}`;
  const line = (text: string): string => `- ${text} · ${place}`;
  switch (item.kind) {
    case "added":
    case "removed":
    case "changed":
    case "renamed":
    case "moved":
    case "restructured": {
      const restructured = item.kind === "restructured";
      const runs = item.fields.flatMap(({ field, segments }) =>
        runLines(field, segments, restructured),
      );
      return [
        line(entryText(item)),
        ...indent(runs.map((run) => `- ${run}`)),
        ...indent(item.children.flatMap((child) => itemLines(child, shown))),
      ];
    }
    case "section_added":
      return [line(`Added: section ${item.title}`)];
    case "section_removed":
      return [line(`Removed: section ${item.title} (${item.lines ?? 0} lines)`)];
    case "section_moved":
      return [line(`Moved: section ${item.title} from ${item.fromSection} to ${item.toSection}`)];
    case "section_text":
      return [
        line(`Section text: ${item.title}`),
        ...indent(item.units.map((unit) => `- ${unitText(unit, shown)}`)),
      ];
    case "diagram": {
      const { key, edgesAdded, edgesRemoved } = item;
      const edges =
        edgesAdded === null || edgesRemoved === null
          ? "changed"
          : `${counted(edgesAdded, "edge", "edges")} added, ${edgesRemoved} removed`;
      return [line(`Diagram ${key}: ${edges}`)];
    }
    default: {
      const verb = { added: "Added", removed: "Removed", changed: "Changed" }[item.change];
      return [line(`${verb}: file ${item.name}`)];
    }
  }
}

/** An Entry item's own line, before its place. */
function entryText(item: EntryItem): string {
  const label = item.entryKind === null ? item.name : `${item.entryKind} ${item.name}`;
  const moved = item.fromSection === null ? "" : ` from ${item.fromSection} to ${item.toSection}`;
  switch (item.kind) {
    case "added":
      return `Added: ${label}${item.text === null ? "" : `: ${cut(item.text)}`}`;
    case "removed":
      return `Removed: ${label}`;
    case "changed":
      return `Changed: ${label}`;
    case "renamed":
      return `Renamed: ${label} (was ${item.was})${moved}`;
    case "restructured":
      return `Restructured: ${label} from :${item.from}${item.was === null ? "" : ` (was ${item.was})`}`;
    default:
      return `Moved: ${label}${moved}`;
  }
}

/** A unit of section text, its place appended. */
function unitText(unit: TextUnit, shown: string): string {
  const place = `${unit.old ? "" : shown}:${unit.line}`;
  switch (unit.kind) {
    case "changed":
      return `Changed: ${cut(unit.before ?? "")} → ${cut(unit.after ?? "")} · ${place}`;
    case "added":
      return `Added: ${cut(unit.text ?? "")} · ${place}`;
    case "removed":
      return `Removed: ${cut(unit.text ?? "")} · ${place}`;
    default: {
      const paragraphs = counted(unit.paragraphs ?? 0, "paragraph", "paragraphs");
      return `Removed: template text (${paragraphs}) · ${place}`;
    }
  }
}

function asText(blocks: readonly Block[]): string {
  if (blocks.every(({ header }) => header === null)) return "No change.\n";
  const texts = blocks.map(({ compared: { shown }, header, summary }) => {
    if (header === null) return `No change. · ${shown}`;
    const counts = countsLine(summary.counts);
    const reworded = summary.reworded.map(
      ({ id, text, line }) => `- ${id === null ? "" : `${id}: `}${cut(text)} · :${line}`,
    );
    return [
      header,
      ...(counts === "" ? [] : [counts]),
      ...summary.items.flatMap((item) => itemLines(item, shown)),
      ...(reworded.length === 0 ? [] : ["Removed or reworded", ...reworded]),
    ].join("\n");
  });
  return `${texts.join("\n\n")}\n`;
}

// ---------------------------------------------------------------------------------------
// --json

/** An object with the entries whose value is not null. */
const present = (entries: Record<string, unknown>): Record<string, unknown> =>
  Object.fromEntries(Object.entries(entries).filter(([, value]) => value !== null));

/** An item as `--json` writes it: snake_case, every text in full. */
function itemJson(item: Item): Record<string, unknown> {
  const { kind, line } = item;
  switch (item.kind) {
    case "added":
    case "removed":
    case "changed":
    case "renamed":
    case "moved":
    case "restructured":
      return {
        kind,
        line,
        children: item.children.map(itemJson),
        entry_kind: item.entryKind,
        name: item.name,
        ...present({
          text: item.text,
          was: item.was,
          from: item.from,
          from_section: item.fromSection,
          to_section: item.toSection,
        }),
        fields: item.fields,
      };
    case "section_added":
    case "section_removed":
    case "section_moved":
      return {
        kind,
        line,
        children: [],
        title: item.title,
        ...present({
          lines: item.lines,
          from_section: item.fromSection,
          to_section: item.toSection,
        }),
      };
    case "section_text":
      return {
        kind,
        line,
        children: [],
        title: item.title,
        units: item.units.map((unit) => ({
          kind: unit.kind,
          ...present({ text: unit.text, old: unit.before, new: unit.after }),
          line: unit.line,
          ...present({ paragraphs: unit.paragraphs }),
        })),
      };
    case "diagram":
      return {
        kind,
        line,
        children: [],
        key: item.key,
        edges_added: item.edgesAdded,
        edges_removed: item.edgesRemoved,
      };
    default:
      return { kind, line, children: [], change: item.change, name: item.name };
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

// ---------------------------------------------------------------------------------------
// The Review page

/**
 * The change lines that make a write large. A change line is a line of the text output that
 * is no file header, counts line or `No change.` line: a line an item prints.
 */
const LARGE_WRITE_LINES = 10;

/**
 * Whether a write is large: a diagram changed, a section was added, removed or moved, or 10+
 * change lines.
 */
function isLarge(blocks: readonly Block[]): boolean {
  const counts = blocks.map(({ summary }) => summary.counts);
  if (counts.some((each) => each.diagramsChanged > 0)) return true;
  if (counts.some((each) => each.sectionsAdded + each.sectionsRemoved + each.sectionsMoved > 0)) {
    return true;
  }
  // Each removed or reworded unit is a change line; the `Removed or reworded` line is not.
  const lines = blocks.flatMap(({ compared: { shown }, summary }) => [
    ...summary.items.flatMap((item) => itemLines(item, shown)),
    ...summary.reworded,
  ]);
  return lines.length >= LARGE_WRITE_LINES;
}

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
  const files = blocks.map(({ compared: { shown }, header, summary }) => ({
    shown,
    header,
    counts: countsLine(summary.counts),
    items: summary.items,
    reworded: summary.reworded,
  }));
  const diagrams = [];
  for (const {
    compared: { shown },
    diagrams: previews,
  } of blocks) {
    for (const preview of previews) {
      const svg = (file: string | null) =>
        file === null ? Promise.resolve(null) : readText(path.resolve(io.cwd, file));
      const [after, before] = await Promise.all([svg(preview.svg_after), svg(preview.svg_before)]);
      diagrams.push({ shown, preview, after, before });
    }
  }
  const compared = blocks.map(({ compared: each }) => each);
  const folder = await workspaceFolder(compared[0]?.root ?? io.cwd);
  const page = path.join(folder, "review", `${writeId(compared)}.html`);
  await mkdir(path.dirname(page), { recursive: true });
  await writeFile(page, reviewPage(files, diagrams));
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
    const found: { block: Block; now: PageAt }[] = [];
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
          items.push(each.kind === "diagram" ? await withEdges(each, engine, now) : each);
        }
        summary = { ...changed, items };
      }
      // The first changed place: on the new side, where an old-side item lands there.
      const first = summary.items[0];
      const line = first?.old === false ? first.line : first?.order;
      const header =
        line === undefined
          ? null
          : placeLine(now.page === null ? old : now, line, { shown: item.shown });
      found.push({ block: { compared: item, header, summary, diagrams: [] }, now });
    }
    blocks = found.map(({ block }) => block);
    // Outside VS Code, `--open` writes a Review page for a large write only.
    page = options.open && editor === undefined && isLarge(blocks);
    if (options.preview || editor !== undefined || page) {
      blocks = [];
      for (const { block, now } of found) {
        const diagrams = await sketches(block.summary.items, engine, now, io);
        blocks.push({ ...block, diagrams });
      }
    }
  } finally {
    await (await loaded)?.dispose();
  }
  if (editor !== undefined) await openInEditor(blocks, editor, io);
  let text = asText(blocks);
  let shown: string | null = null;
  if (page) {
    const written = await writeReviewPage(blocks, io);
    shown = posix(path.relative(io.cwd, written));
    text += `Review page: ${shown}\n`;
    await io.browser?.open(written);
  }
  if (options.json) {
    const files = blocks.map(({ compared: { shown: file }, header, summary, diagrams }) => ({
      file,
      header,
      counts: countsJson(summary.counts),
      items: summary.items.map(itemJson),
      reworded: summary.reworded.map((unit) => ({
        text: unit.id === null ? unit.text : `${unit.id}: ${unit.text}`,
        line: unit.line,
      })),
      ...(options.preview || page ? { diagrams } : {}),
    }));
    writeJson(io, {
      files,
      summary: text,
      ...(shown === null ? {} : { review_page: shown }),
      exit_code: 0,
    });
  } else {
    io.stdout.write(text);
  }
  return 0;
}
