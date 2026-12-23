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
export type ReadDiagram = DiagramItem & {
  /**
   * Its edges added, removed and relabelled, an added or removed diagram counted against an
   * empty side; null when it is in no unit, D2 cannot read a side, or D2.js could not load.
   */
  readonly edges: EdgeCounts | null;
  /** Null when no preview is asked for, and for a removed diagram. */
  readonly preview: DiagramPreview | null;
};

export type ReadItem = Exclude<Item, DiagramItem> | ReadDiagram;

/** The Change summary of one file, its diagrams read. */
export type ReadSummary = Omit<FileSummary, "items"> & { readonly items: readonly ReadItem[] };

/** What changed in one file of a write, its diagrams read. */
export type ReadChange = Omit<FileChange, "summary"> & { readonly summary: ReadSummary };

/**
 * The style each version of a diagram is read with: its unit's in that version. A side without
 * a unit, or an old one whose style is not decided or unread, takes the other's, so a style
 * that this write records first leaves the before readable; null when neither has a unit.
 */
function stylesAt({ before, after }: DiagramsAt) {
  const now = (after ?? before)?.diagramStyle;
  if (now === undefined) return null;
  const was = before?.diagramStyle;
  return { before: was === undefined || was.unread !== null ? now : was, after: now };
}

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
    const styles = stylesAt(at);
    const d2 = styles === null ? null : await engine();
    const was = before && styles && { diagram: before, style: styles.before };
    if (after === null) {
      const change = d2 && (await diagramChange(d2, null, was));
      return { ...item, edges: change?.counts ?? null, preview: null };
    }
    const now = styles && { diagram: after, style: styles.after };
    const change = d2 && now && (await diagramChange(d2, now, was));
    const edges = change?.counts ?? null;
    if (!previews) return { ...item, edges, preview: null };
    if (at.after === undefined) {
      return { ...item, edges, preview: notDrawn(key, after.line, { kind: "no-unit" }) };
    }
    if (!change) {
      return { ...item, edges, preview: notDrawn(key, after.line, { kind: "no-engine" }) };
    }
    const stem = at.adopted ? `${key}-file` : key;
    return { ...item, edges, preview: await sketch(change, { key, stem }, at.after, io) };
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
