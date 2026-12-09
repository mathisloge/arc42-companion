/**
 * `changes <file>… [--proposed <copy>]… [--open] [--preview]`: the Change summary of one
 * write (ADR 0026), one block per file in the order given. Each file is compared as the git
 * index holds it with the working tree, or, with `--proposed`, as it is with its proposed
 * copy. Read-only, except `--preview` and `--open`, which write only into the workspace
 * folder: `--preview` renders every changed diagram as `d2 preview` does (`sketch`), and
 * `--open`, with an editor (`Io.editor`), renders them too, writes the index version under
 * `.arc42/review/` and opens the diff views and the diagrams' PNGs.
 */
import { mkdir, readFile, writeFile } from "node:fs/promises";
import path from "node:path";

import { edgeCounts, type D2 } from "../diagrams/index.js";
import { changesOf, placeLine, withEdgeCounts, type Change, type PageAt } from "../domain/index.js";
import { indexVersion, pageVersion, unitOf, type Workspace } from "../workspace/index.js";
import { loadEngine } from "./d2.js";
import { sketch, type DiagramPreview } from "./d2-preview.js";
import { openFor, UsageError, workspaceFolder, writeJson, type Editor, type Io } from "./io.js";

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
  readonly header: string | null;
  readonly found: readonly Change[];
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

/**
 * A changed diagram's line, with its edges added and removed as `d2 preview` counts them
 * (and those relabelled, when any), where D2.js reads both versions.
 */
async function withEdges(
  change: Change,
  engine: () => Promise<D2 | null>,
  after: PageAt,
): Promise<Change> {
  const { before: old, after: now } = change.diagram ?? {};
  if (change.kind !== "diagram-changed" || old == null || now == null) return change;
  const d2 = after.unit === undefined ? null : await engine();
  if (d2 === null || after.unit === undefined) return change;
  const counts = await edgeCounts(d2, now, old, after.unit.diagramStyle);
  return counts === null ? change : withEdgeCounts(change, counts);
}

/** A file that is no page: one line, whether it was added, removed or changed. */
function fileChange({ before, after, file }: Compared): Change[] {
  if (before === after) return [];
  const name = path.basename(file);
  const [kind, text] =
    before === null
      ? (["text-added", `Added: file ${name}`] as const)
      : after === null
        ? (["text-removed", `Removed: file ${name}`] as const)
        : (["text-changed", `Changed: file ${name}`] as const);
  return [{ kind, entry: name, field: null, old: null, new: null, line: 1, text }];
}

/**
 * The changed diagrams of a file's version `after` (those added or changed), each rendered
 * with its before as `d2 preview` does; one that cannot be rendered is reported so.
 */
async function sketches(
  found: readonly Change[],
  engine: () => Promise<D2 | null>,
  after: PageAt,
  io: Io,
): Promise<DiagramPreview[]> {
  const previews: DiagramPreview[] = [];
  for (const { kind, entry, diagram } of found) {
    const now = diagram?.after;
    if ((kind !== "diagram-changed" && kind !== "diagram-added") || entry === null || !now) {
      continue;
    }
    const none = { id: entry, line: now.line, png: null, svg_before: null, svg_after: null };
    const d2 = after.unit === undefined ? null : await engine();
    if (after.unit === undefined || d2 === null) {
      const reason = after.unit === undefined ? "the page is in no unit" : "D2.js could not load";
      previews.push({ ...none, changes: [], rendered: false, reason });
      continue;
    }
    const before = diagram.before ?? null;
    previews.push(await sketch(d2, { key: entry, after: now, before }, after.unit, io));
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

function asText(blocks: readonly Block[]): string {
  if (blocks.every(({ found }) => found.length === 0)) return "No change.\n";
  const texts = blocks.map(({ compared, header, found }) =>
    header === null
      ? `No change. · ${compared.shown}`
      : [header, ...found.map(({ text, line }) => `${text} · ${compared.shown}:${line}`)].join(
          "\n",
        ),
  );
  return `${texts.join("\n\n")}\n`;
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
  const render = options.preview || editor !== undefined;
  let loaded: Promise<D2 | null> | undefined;
  const engine = (): Promise<D2 | null> => (loaded ??= loadEngine(io).catch(() => null));
  const blocks: Block[] = [];
  try {
    for (const item of compared) {
      const old = await placeIn(earlier, item.file, item.before);
      const now = await placeIn(later, item.file, item.after);
      let found: Change[];
      if (old.page === null && now.page === null) {
        found = fileChange(item);
      } else {
        found = [];
        for (const change of changesOf(old, now)) {
          found.push(await withEdges(change, engine, now));
        }
      }
      const first = found[0];
      const header =
        first === undefined
          ? null
          : placeLine(now.page === null ? old : now, first.line, { shown: item.shown });
      const diagrams = render ? await sketches(found, engine, now, io) : [];
      blocks.push({ compared: item, header, found, diagrams });
    }
  } finally {
    await (await loaded)?.dispose();
  }
  if (editor !== undefined) await openInEditor(blocks, editor, io);
  const summary = asText(blocks);
  if (options.json) {
    const files = blocks.map(({ compared: { shown }, header, found, diagrams }) => ({
      file: shown,
      header,
      changes: found.map(({ kind, entry, field, old, new: now, line }) => ({
        kind,
        entry,
        field,
        old,
        new: now,
        line,
      })),
      ...(options.preview ? { diagrams } : {}),
    }));
    writeJson(io, { files, summary, exit_code: 0 });
  } else {
    io.stdout.write(summary);
  }
  return 0;
}
