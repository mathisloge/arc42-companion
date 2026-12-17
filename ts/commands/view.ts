/**
 * The review view's builder (tool-package.md, *The review view*; ADR 0028): the one layout of
 * a write, built from its said model (`said.ts`), which the review pane and the Review page
 * both draw. It decides which blocks there are and in which order, which start collapsed,
 * which places can be opened and how wide each sketch is; every word in it is the said
 * model's. Its types are `review-view.ts`'s. Internal to `changes`.
 */
import path from "node:path";

import type { DiagramPreview } from "./d2-preview.js";
import type {
  ReviewBlock,
  ReviewCard,
  ReviewList,
  ReviewPlace,
  ReviewSketch,
  ReviewToggle,
  ReviewView,
  Tone,
} from "./review-view.js";
import {
  NO_CHANGE,
  placeLabel,
  totalsLine,
  TOGGLE,
  VIEW_TITLE,
  whole,
  type Place,
  type SaidFile,
  type SaidItem,
  type SaidUnit,
} from "./said.js";

/** The view's format, as `review-view.ts` declares it. */
const FORMAT: ReviewView["format"] = 1;

/** The width in CSS pixels of the wider of a diagram's two sketches. */
const SKETCH_WIDTH = 640;

/** A diagram's change lines and D2's problems are lists without a title. */
const UNTITLED = null;

/** Where each place of one file can be opened: its path, or nowhere (a proposed copy). */
interface At {
  /** The file relative to the working directory, POSIX; null when nothing links. */
  readonly file: string | null;
}

/** A place of the view: its label, and its link on the new side where the file can be opened. */
function placeIn(at: At, place: Place): ReviewPlace {
  const link =
    place.side === "new" && at.file !== null ? { file: at.file, line: place.line } : null;
  return { label: placeLabel(place), link };
}

/** The width an SVG document gives, in its `viewBox` or else its `width`; null for none. */
function svgWidth(svg: string): number | null {
  const box = /viewBox="[-\d.]+[ ,]+[-\d.]+[ ,]+([\d.]+)/u.exec(svg)?.[1];
  const width = Number(box ?? /<svg[^>]*\swidth="([\d.]+)/u.exec(svg)?.[1]);
  return Number.isFinite(width) && width > 0 ? width : null;
}

/** A diagram's sketches, After then Before, on one scale: the wider at 640 CSS pixels. */
function sketches(preview: DiagramPreview, captions: { after: string; before: string }) {
  const { drawn } = preview;
  if (drawn === undefined) return [];
  const alt = (caption: string): string =>
    preview.changes.length === 0 ? caption : preview.changes.join("\n");
  const drawnSvgs = [
    { caption: captions.after, svg: drawn.after },
    ...(drawn.before === null ? [] : [{ caption: captions.before, svg: drawn.before }]),
  ];
  const widths = drawnSvgs.map(({ svg }) => svgWidth(svg) ?? SKETCH_WIDTH);
  const scale = SKETCH_WIDTH / Math.max(...widths);
  return drawnSvgs.map(({ caption, svg }, index): ReviewSketch => ({
    kind: "sketch",
    caption,
    svg,
    width: Math.round((widths[index] ?? SKETCH_WIDTH) * scale),
    alt: alt(caption),
  }));
}

/** A diagram's preview: its sketches, or why it was not rendered, D2's problems, its change lines. */
function previewBlocks(said: SaidItem<DiagramPreview>, at: At): ReviewBlock[] {
  const { preview, captions } = said;
  if (preview === null || captions === null) return [];
  const drawn = sketches(preview, captions);
  const notRendered =
    drawn.length === 0 && captions.notRendered !== null
      ? [{ kind: "text", text: captions.notRendered, tone: "plain" } as const]
      : [];
  // A problem is in the diagram's source file: the page, or the adopted `.d2` file.
  const problems = ("problems" in preview ? preview.problems : []).map(
    ({ file, line, message }) => ({
      text: message,
      place: placeIn({ file: at.file === null ? null : file }, { line, side: "new" }),
    }),
  );
  const changes = preview.changes.map((text) => ({ text, place: null }));
  return [...drawn, ...notRendered, ...untitledList(problems), ...untitledList(changes)];
}

/** A list without a title, plain; none for no items. */
const untitledList = (items: ReviewList["items"]): ReviewBlock[] =>
  items.length === 0 ? [] : [{ kind: "list", title: UNTITLED, tone: "plain", items }];

const text = (words: string, tone: Tone): ReviewBlock => ({ kind: "text", text: words, tone });

/** A unit's card: its badge and place, then its text, an old text in the removed look. */
function unitCard(said: SaidUnit, key: string, at: At): ReviewCard {
  const body: ReviewBlock[] = [];
  switch (said.unit.kind) {
    case "added":
      body.push(text(said.text ?? "", "plain"));
      break;
    case "removed":
      body.push(text(said.text ?? "", "removed"));
      break;
    case "changed":
      body.push(text(said.old ?? "", "removed"), text(said.new ?? "", "plain"));
      break;
    case "template":
      body.push(...(said.unit.paragraphs ?? []).map((paragraph) => text(paragraph, "removed")));
      break;
    default:
      return said.unit.kind satisfies never;
  }
  return {
    kind: "card",
    key,
    level: "unit",
    badge: { text: said.badge, tone: said.tone },
    entry_kind: null,
    name: null,
    place: placeIn(at, said.place),
    note: said.note,
    toggle: toggleOf(said.collapsed, body, TOGGLE.text),
    body,
  };
}

/** An item's fields: its changed fields' segments, or an added or removed Entry's values. */
function fieldBlocks(said: SaidItem<DiagramPreview>): ReviewBlock[] {
  if (said.values.length > 0) {
    const tone = said.item.kind === "removed" ? "removed" : "plain";
    return said.values.map(({ field, text: value }) => ({
      kind: "field",
      label: field,
      tone,
      segments: [{ op: "same", text: value }],
    }));
  }
  return said.fields.map(({ field, segments }) => ({
    kind: "field",
    label: field,
    tone: "plain",
    segments,
  }));
}

/** A collapsed card's toggle; none for an open card, nor for an empty body: a toggle must open something. */
const toggleOf = (
  collapsed: boolean,
  body: readonly ReviewBlock[],
  labels: ReviewToggle,
): ReviewToggle | null => (collapsed && body.length > 0 ? labels : null);

/** An item's card: its head, then its fields, its units, its preview and its children. */
function itemCard(said: SaidItem<DiagramPreview>, key: string, at: At): ReviewCard {
  // A card's key counts the cards of its parent's body: its units first, then its children.
  const units = said.units.map((unit, index) => unitCard(unit, `${key}.${index}`, at));
  const children = said.children.map((child, index) =>
    itemCard(child, `${key}.${units.length + index}`, at),
  );
  const body = [...fieldBlocks(said), ...units, ...previewBlocks(said, at), ...children];
  return {
    kind: "card",
    key,
    level: "item",
    badge: { text: said.badge, tone: said.tone },
    entry_kind: said.head.entryKind,
    name: said.head.name,
    place: placeIn(at, said.place),
    note: said.note,
    toggle: toggleOf(
      said.collapsed,
      body,
      said.item.kind === "diagram" ? TOGGLE.diagram : TOGGLE.text,
    ),
    body,
  };
}

/** A file's blocks: its heading, its cards, its Removed or reworded list. */
function fileBlocks(file: SaidFile<DiagramPreview>, index: number, links: boolean): ReviewBlock[] {
  const at = { file: links ? file.shown : null };
  const folder = path.posix.dirname(file.shown);
  const heading: ReviewBlock = {
    kind: "heading",
    name: path.posix.basename(file.shown),
    folder: folder === "." ? null : folder,
    counts: file.header === null ? NO_CHANGE : file.countsLine,
  };
  const reworded: ReviewBlock[] =
    file.rewordedTitle === null
      ? []
      : [
          {
            kind: "list",
            title: file.rewordedTitle,
            tone: "removed",
            items: file.reworded.map(({ headline, place }) => ({
              text: whole(headline),
              place: placeIn(at, place),
            })),
          },
        ];
  return [
    heading,
    ...file.items.map((item, card) => itemCard(item, `${index}.${card}`, at)),
    ...reworded,
  ];
}

/**
 * The review view of a write: per file its heading, its cards and its Removed or reworded
 * list. With `--proposed` (`links` false) no place links: the new side exists only in the
 * copy until the yes.
 */
export function reviewView(
  files: readonly SaidFile<DiagramPreview>[],
  { links }: { links: boolean },
): ReviewView {
  return {
    format: FORMAT,
    title: VIEW_TITLE,
    totals: totalsLine(files),
    blocks: files.flatMap((file, index) => fileBlocks(file, index, links)),
  };
}
