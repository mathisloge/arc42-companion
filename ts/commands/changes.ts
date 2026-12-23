/**
 * `changes <file>… [--proposed <copy>]… [--open] [--preview]`: the Change summary of one
 * write (ADR 0026, ADR 0027), one block per file in the order given. Each file is compared as
 * the git index holds it with the working tree, or, with `--proposed`, as it is with its
 * proposed copy. The domain works out what changed (`changesOf`); the wording module
 * (`said.ts`) says it, once per write; this file lays the said model out as the chat text,
 * with its cut rule, and as `--json`. Read-only, except `--preview` and `--open`, which write
 * only into the workspace folder: `--preview` renders every changed diagram as `d2 preview`
 * does (`sketch`), and so does `--open` where the run's reviewer (`reviewer.ts`) wants the
 * previews; `--open` then asks the reviewer to show the write and names the page it wrote.
 */
import { readFile } from "node:fs/promises";
import path from "node:path";

import {
  diagramChange,
  isD2File,
  type D2,
  type Diagram,
  type DrawableChange,
  type EdgeCounts,
} from "../diagrams/index.js";
import { formatOf } from "../document/index.js";
import {
  adoptedChangesOf,
  changesOf,
  fileChangesOf,
  oldSide,
  placeLine,
  type Counts,
  type DiagramItem,
  type FileSummary,
  type Item,
  type PageAt,
} from "../domain/index.js";
import {
  indexVersion,
  OnDisk,
  pageVersion,
  unitOf,
  type DocumentationUnit,
  type StyleUnread,
  type Workspace,
} from "../workspace/index.js";
import { adoptedIn, type Adopted } from "./adopted.js";
import { loadEngine } from "./d2.js";
import { previewDetails, previewReport, sketch, type DiagramPreview } from "./d2-preview.js";
import { openFor, UsageError, writeJson, type Io } from "./io.js";
import { reviewerFor, type Compared } from "./reviewer.js";
import { reviewView } from "./view.js";
import {
  reviewPageLine,
  saidFile,
  whole,
  withPreviews,
  wordsMore,
  writeNoChange,
  type Line,
  type Place,
  type SaidFile,
  type SaidItem,
} from "./said.js";

/** One file's block of the summary: what changed, and how it is said. */
interface Block {
  readonly compared: Compared;
  readonly summary: FileSummary;
  /** Its version after the write, where its diagrams are rendered. */
  readonly now: PageAt;
  readonly said: SaidFile<DiagramPreview>;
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
 * Whether a file can change how a unit's pages are read: a Setup record or a Site's file. A
 * playbook may have any name, so every file that is neither a page nor D2 counts.
 */
const isSetup = (file: string): boolean => formatOf(file) === null && !isD2File(file);

/** A diagram item that has an after, so its change can be drawn. */
type DrawnItem = DiagramItem & { readonly after: Diagram };

const hasAfter = (item: DiagramItem): item is DrawnItem => item.after !== null;

/**
 * The diagram items of one run compared by its D2.js. An item with an after is compared once,
 * however often its counts and its drawing are asked; a removed one has only counts.
 */
interface DiagramComparisons {
  /**
   * The item's edges added, removed and relabelled, an added or removed diagram counted against
   * an empty side; null when D2 cannot read either side, or D2.js could not load.
   */
  counts(item: DiagramItem, unit: DocumentationUnit): Promise<EdgeCounts | null>;
  /** The item's change, to draw; null when D2.js could not load. */
  drawable(item: DrawnItem, unit: DocumentationUnit): Promise<DrawableChange<StyleUnread> | null>;
}

/**
 * The run's comparisons with its D2.js, `engine`, loaded on first use. Kept by unit and by the
 * item's after: an after belongs to one item, which holds its before.
 */
function diagramComparisons(engine: () => Promise<D2 | null>): DiagramComparisons {
  type Drawable = DrawableChange<StyleUnread>;
  const seen = new Map<DocumentationUnit, Map<Diagram, Promise<Drawable>>>();
  const compared = (d2: D2, item: DrawnItem, unit: DocumentationUnit): Promise<Drawable> => {
    const ofUnit = seen.get(unit) ?? new Map<Diagram, Promise<Drawable>>();
    seen.set(unit, ofUnit);
    let change = ofUnit.get(item.after);
    if (change === undefined) {
      change = diagramChange(d2, item.after, item.before, unit.diagramStyle);
      ofUnit.set(item.after, change);
    }
    return change;
  };
  return {
    async counts(item, unit) {
      const d2 = await engine();
      if (d2 === null) return null;
      const change = hasAfter(item)
        ? await compared(d2, item, unit)
        : await diagramChange(d2, null, item.before, unit.diagramStyle);
      return change.counts;
    },
    async drawable(item, unit) {
      const d2 = await engine();
      return d2 === null ? null : compared(d2, item, unit);
    },
  };
}

/**
 * A changed diagram with its edges added and removed, where D2.js reads its versions; an
 * added or removed one is counted against an empty side.
 */
async function withEdges(
  item: DiagramItem,
  at: PageAt,
  comparisons: DiagramComparisons,
): Promise<DiagramItem> {
  if (at.unit === undefined) return item;
  const counts = await comparisons.counts(item, at.unit);
  return counts === null
    ? item
    : { ...item, edgesAdded: counts.added, edgesRemoved: counts.removed };
}

/**
 * The changed diagrams of a file with an after side, each rendered with its before as
 * `d2 preview` does; one that cannot be rendered is reported so. An adopted D2 file's own
 * diagram is sketched as `<key>-file`, so it never overwrites the sketch of its owning page's
 * item when the write changes both.
 */
async function sketches(
  items: readonly Item[],
  after: PageAt,
  io: Io,
  { adopted, comparisons }: { adopted: boolean; comparisons: DiagramComparisons },
): Promise<Map<Item, DiagramPreview>> {
  const previews = new Map<Item, DiagramPreview>();
  for (const item of items) {
    if (item.kind !== "diagram" || !hasAfter(item)) continue;
    const { key, after: now } = item;
    const none = { id: key, line: now.line, png: null, svg_before: null, svg_after: null };
    const change = after.unit === undefined ? null : await comparisons.drawable(item, after.unit);
    if (after.unit === undefined || change === null) {
      const reason = { kind: after.unit === undefined ? "no-unit" : "no-engine" } as const;
      previews.set(item, { ...none, changes: [], rendered: false, reason });
      continue;
    }
    const stem = adopted ? `${key}-file` : key;
    previews.set(item, await sketch(change, { key, stem }, after.unit, io));
  }
  return previews;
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
  return `${kept.join(" ")}… ${wordsMore(more)}`;
}

/** A line with each of its texts cut. */
const cutLine = (line: Line): string =>
  line.map((piece) => (typeof piece === "string" ? piece : cut(piece.text))).join("");

/** A place as the chat prints it: `<path>:<line>`, or `:<line>` on the old side. */
const placeText = ({ line, side }: Place, shown: string): string =>
  `${side === "old" ? "" : shown}:${line}`;

/** Lines indented one level of a GFM list deeper. */
const indent = (lines: readonly string[]): string[] => lines.map((text) => `  ${text}`);

/** An item's list lines: its headline and place, its details, runs, units and children. */
function itemLines(said: SaidItem<DiagramPreview>, shown: string): string[] {
  return [
    `- ${cutLine(said.headline)} · ${placeText(said.place, shown)}`,
    // A diagram's details, as `d2 preview` prints them below its header.
    ...indent(said.preview === null ? [] : previewDetails(said.preview)),
    ...indent(said.runs.map((run) => `- ${cutLine(run)}`)),
    ...indent(
      said.units.map((unit) => `- ${cutLine(unit.headline)} · ${placeText(unit.place, shown)}`),
    ),
    ...indent(said.children.flatMap((child) => itemLines(child, shown))),
  ];
}

function asText(files: readonly SaidFile<DiagramPreview>[]): string {
  const none = writeNoChange(files);
  if (none !== null) return `${none}\n`;
  const texts = files.map(
    ({ shown, header, noChange, countsLine, items, rewordedTitle, reworded }) => {
      if (header === null) return noChange ?? "";
      const units = reworded.map(
        (unit) => `- ${cutLine(unit.headline)} · ${placeText(unit.place, shown)}`,
      );
      return [
        header,
        ...(countsLine === null ? [] : [countsLine]),
        ...items.flatMap((item) => itemLines(item, shown)),
        ...(rewordedTitle === null ? [] : [rewordedTitle, ...units]),
      ].join("\n");
    },
  );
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
function previewJson(preview: DiagramPreview) {
  const { id: _id, line: _line, ...report } = previewReport(preview);
  return report;
}

/** An item as `--json` writes it. */
function itemJson(said: SaidItem<DiagramPreview>): Record<string, unknown> {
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
          text: said.text,
          values: said.values.length === 0 ? null : said.values,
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
            text: unit.text,
            old: unit.old,
            new: unit.new,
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
        ...(said.captions === null
          ? {}
          : {
              captions: {
                after: said.captions.after,
                before: said.captions.before,
                not_rendered: said.captions.notRendered,
              },
            }),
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

const fileJson = (said: SaidFile<DiagramPreview>) => ({
  file: said.shown,
  header: said.header,
  counts_line: said.countsLine,
  change_lines: said.changeLines,
  counts: countsJson(said.counts),
  items: said.items.map(itemJson),
  reworded_title: said.rewordedTitle,
  reworded: said.reworded.map(({ reworded, text, headline, place }) => ({
    id: reworded.id,
    text,
    headline: whole(headline),
    place,
  })),
});

/** `changes <file>… [--proposed <copy>]… [--open] [--preview]`. */
export async function changes(
  options: { files: string[]; proposed: string[]; open: boolean; preview: boolean; json: boolean },
  io: Io,
): Promise<number> {
  const compared = await compare(options.files, options.proposed, io);
  // A file is reviewed in the unit that holds it, but a `d2::` macro of any unit may name a D2 file.
  const files = compared.map(({ file }) => file);
  const holding = files.some(isD2File) ? undefined : files;
  const disk = new OnDisk();
  // A write that changes the setup too: its old pages, with the setup as it is after the write.
  const catchesUp = files.some(isSetup);
  const [earlier, later, caughtUp] = await Promise.all([
    openFor(io, {
      files: new Map(compared.map(({ file, before }) => [file, before])),
      holding,
      disk,
    }),
    openFor(io, {
      files: new Map(compared.map(({ file, after }) => [file, after])),
      holding,
      disk,
    }),
    catchesUp
      ? openFor(io, {
          files: new Map(
            compared.map(({ file, before, after }) => [file, isSetup(file) ? after : before]),
          ),
          holding,
          disk,
        })
      : null,
  ]);
  const reviewer = options.open ? reviewerFor(io) : null;
  let loaded: Promise<D2 | null> | undefined;
  const engine = (): Promise<D2 | null> => (loaded ??= loadEngine(io).catch(() => null));
  let blocks: Block[] = [];
  const comparisons = diagramComparisons(engine);
  try {
    // A file that is no page is an adopted D2 file when a page's `d2::` macro names it.
    const adopted = new Map<Compared, Adopted>();
    for (const item of compared) {
      if (formatOf(item.file) !== null) continue;
      const found = await adoptedIn(later, item, io.cwd);
      if (found !== null) adopted.set(item, found);
    }
    // A page's diagram of an adopted file the write adds or removes: the file's item says it.
    const reviewedElsewhere = new Set(
      [...adopted.keys()]
        .filter(({ before, after }) => before === null || after === null)
        .map(({ file }) => file),
    );
    for (const item of compared) {
      const own = await placeIn(earlier, item.file, item.before);
      const old =
        caughtUp === null ? own : oldSide(own, await placeIn(caughtUp, item.file, item.before));
      let now = await placeIn(later, item.file, item.after);
      const drawn = adopted.get(item);
      let summary: FileSummary;
      let header = (line: number): string =>
        placeLine(now.page === null ? old : now, line, { shown: item.shown });
      if (drawn !== undefined) {
        // Reviewed as its owning page's diagram, its header that of the macro naming it.
        const { owner, shown, line, key } = drawn;
        const changed = adoptedChangesOf(key, item, drawn);
        const items: Item[] = [];
        for (const each of changed.items) {
          items.push(each.kind === "diagram" ? await withEdges(each, owner, comparisons) : each);
        }
        summary = { ...changed, items };
        now = owner;
        header = () => placeLine(owner, line, { shown });
      } else if (old.page === null && now.page === null) {
        summary = fileChangesOf(path.basename(item.file), item.before, item.after);
      } else {
        const changed = changesOf(old, now, { reviewedElsewhere });
        const items: Item[] = [];
        for (const each of changed.items) {
          const at = now.unit === undefined ? old : now;
          items.push(each.kind === "diagram" ? await withEdges(each, at, comparisons) : each);
        }
        summary = { ...changed, items };
      }
      blocks.push({ compared: item, summary, now, said: saidFile(item.shown, summary, header) });
    }
    const sized = blocks.map(({ said }) => said);
    if (options.preview || reviewer?.wantsPreviews(sized) === true) {
      const previewed: Block[] = [];
      for (const block of blocks) {
        const own = adopted.has(block.compared);
        const previews = await sketches(block.summary.items, block.now, io, {
          adopted: own,
          comparisons,
        });
        previewed.push({ ...block, said: withPreviews(block.said, previews) });
      }
      blocks = previewed;
    }
  } finally {
    await (await loaded)?.dispose();
  }
  const said = blocks.map((block) => block.said);
  // With --proposed the new side exists only in the copy until the yes: nothing links.
  const review = reviewView(said, { links: options.proposed.length === 0 });
  const page = reviewer === null ? null : (await reviewer.show(blocks, review)).page;
  const shown = page === null ? null : posix(path.relative(io.cwd, page));
  const text = asText(said) + (shown === null ? "" : `${reviewPageLine(shown)}\n`);
  if (options.json) {
    writeJson(io, {
      files: said.map(fileJson),
      review,
      summary: text,
      ...(shown === null ? {} : { review_page: shown }),
      exit_code: 0,
    });
  } else {
    io.stdout.write(text);
  }
  return 0;
}
