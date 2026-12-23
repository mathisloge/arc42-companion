/**
 * The changed diagrams of a write read by D2.js (`readDiagrams`): the domain says which
 * diagrams changed, without D2.js; here each is compared once, its edges counted and its
 * change drawn from the same reads. D2.js is loaded for the first diagram that needs it and
 * disposed before the result is returned. Internal to `changes.ts`.
 */
import { diagramChange, type D2, type EdgeCounts } from "../diagrams/index.js";
import type { DiagramItem, FileSummary, Item } from "../domain/index.js";
import { loadEngine, type Io } from "./io.js";
import { notDrawn, sketch, type DiagramPreview } from "./sketch.js";
import type { DiagramsAt, FileChange } from "./write.js";

/** A changed diagram, read. */
export interface ReadDiagram extends DiagramItem {
  /**
   * Its edges added, removed and relabelled, an added or removed diagram counted against an
   * empty side; null when it is in no unit, D2 cannot read a side, or D2.js could not load.
   */
  readonly edges: EdgeCounts | null;
  /** Null when no preview is asked for, and for a removed diagram. */
  readonly preview: DiagramPreview | null;
}

export type ReadItem = Exclude<Item, DiagramItem> | ReadDiagram;

/** The Change summary of one file, its diagrams read. */
export type ReadSummary = Omit<FileSummary, "items"> & { readonly items: readonly ReadItem[] };

/** What changed in one file of a write, its diagrams read. */
export type ReadChange = Omit<FileChange, "summary"> & { readonly summary: ReadSummary };

/**
 * The files of a write with their changed diagrams read and, with `previews`, each that has an
 * after rendered with its before as `d2 preview` does. Nothing about a diagram itself throws:
 * one that cannot be read has no counts, and one that cannot be rendered is reported so.
 */
export async function readDiagrams(
  files: readonly FileChange[],
  { previews }: { previews: boolean },
  io: Io,
): Promise<ReadChange[]> {
  let loaded: Promise<D2 | null> | undefined;
  const engine = (): Promise<D2 | null> => (loaded ??= loadEngine(io).catch(() => null));

  async function read(item: DiagramItem, at: DiagramsAt): Promise<ReadDiagram> {
    const { key, before, after } = item;
    const d2 = at.read === undefined ? null : await engine();
    if (after === null) {
      const change = d2 && at.read && (await diagramChange(d2, null, before, at.read.diagramStyle));
      return { ...item, edges: change?.counts ?? null, preview: null };
    }
    const change = d2 && at.read && (await diagramChange(d2, after, before, at.read.diagramStyle));
    const edges = change?.counts ?? null;
    if (!previews) return { ...item, edges, preview: null };
    if (at.sketched === undefined) {
      return { ...item, edges, preview: notDrawn(key, after.line, { kind: "no-unit" }) };
    }
    if (!change)
      return { ...item, edges, preview: notDrawn(key, after.line, { kind: "no-engine" }) };
    const stem = at.adopted ? `${key}-file` : key;
    return { ...item, edges, preview: await sketch(change, { key, stem }, at.sketched, io) };
  }

  try {
    const done: ReadChange[] = [];
    for (const file of files) {
      const items: ReadItem[] = [];
      for (const item of file.summary.items) {
        items.push(item.kind === "diagram" ? await read(item, file.diagramsAt) : item);
      }
      done.push({ ...file, summary: { ...file.summary, items } });
    }
    return done;
  } finally {
    await (await loaded)?.dispose();
  }
}
