/**
 * The review pane's drawing of the review view (tool-package.md, *The review view*;
 * packaging-and-releases.md §1; ADR 0028): engine-free and typechecked with the package. It
 * draws each block of the view, exhaustively and in order, in the view's confirmed look,
 * through a small drawing interface (`Draw`) that the mod's entry gives in the engine's
 * elements. It adds no word, block, order, tone, width or link of its own; its own choices
 * are collapse (a card with a toggle shows its head and note, and the toggle opens its body) and
 * the format check. The view's types come from the tool package by a type-only import,
 * erased before the mod runs, so neither the installed plugin nor the copy that
 * `scripts/test-mod.mjs` tests needs `ts/`.
 */
import type {
  BadgeTone,
  ReviewBlock,
  ReviewCard,
  ReviewPlace,
  ReviewSketch,
  ReviewView,
  Tone,
} from "../ts/commands/review-view.js";

/** The view, for the mod's entry: this module is the mod's one reach into the tool package. */
export type { ReviewView };

/** The one view format this pane draws; a change of the view's types fails here first. */
export const FORMAT: ReviewView["format"] = 1;

/**
 * How a run of words looks: as given, muted, strong, a file's name, small and muted, in the
 * removed look, or an added or deleted word of a changed field.
 */
export type Look = "plain" | "muted" | "strong" | "name" | "small" | "removed" | "add" | "del";

/** A run of words in one look. */
export interface Run {
  readonly text: string;
  readonly look: Look;
}

/** What the pane draws with, `N` being the surface's node. */
export interface Draw<N> {
  /** Runs of words on one line that wraps. */
  text(runs: readonly Run[]): N;
  /** A badge: its words, in its tone's colour. */
  badge(text: string, tone: BadgeTone): N;
  /** A place's label, linked to that line of the file. */
  link(label: string, link: NonNullable<ReviewPlace["link"]>): N;
  /** A sketch at its width, or its alt text where the surface cannot draw it. */
  sketch(sketch: ReviewSketch): N;
  /** The button, labelled `label`, that opens or closes the card keyed `key`. */
  toggle(key: string, label: string): N;
  /** Children top to bottom; `frame` draws a frame round them, `spaced` a gap between them. */
  column(
    children: readonly N[],
    options?: { readonly key?: string; readonly frame?: boolean; readonly spaced?: boolean },
  ): N;
  /** A card's head: its badge; beside it its name, wrapping in a column of its own; `end` at the right. */
  head(badge: N, name: N | null, end: N | null): N;
  /** A field row: its label in a column of its own, its value beside it, wrapping there. */
  field(label: N, value: N): N;
  /** One item of a list. */
  item(content: readonly N[]): N;
}

/** A text's look by its tone: the removed look for words that exist only on the old side. */
const toned = (tone: Tone): Look => (tone === "removed" ? "removed" : "plain");

/** A place: its label linked where it has a link, else plain and muted. */
function placeOf<N>(place: ReviewPlace, draw: Draw<N>): N {
  return place.link === null
    ? draw.text([{ text: place.label, look: "muted" }])
    : draw.link(place.label, place.link);
}

/** A card: its head, its note, its toggle when collapsed, and its body when open. */
function cardOf<N>(card: ReviewCard, draw: Draw<N>, opened: ReadonlySet<string>): N {
  const named: Run[] = [
    ...(card.entry_kind === null ? [] : [{ text: `${card.entry_kind} `, look: "muted" as const }]),
    ...(card.name === null ? [] : [{ text: card.name, look: "strong" as const }]),
  ];
  const head = draw.head(
    draw.badge(card.badge.text, card.badge.tone),
    named.length === 0 ? null : draw.text(named),
    card.place === null ? null : placeOf(card.place, draw),
  );
  const open = card.toggle === null || opened.has(card.key);
  return draw.column(
    [
      head,
      ...(card.note === null ? [] : [draw.text([{ text: card.note, look: "muted" }])]),
      ...(card.toggle === null
        ? []
        : [draw.toggle(card.key, open ? card.toggle.hide : card.toggle.show)]),
      ...(open ? card.body.map((block) => blockOf(block, draw, opened)) : []),
    ],
    { key: card.key, frame: card.level === "item" },
  );
}

/** One block of the view. */
function blockOf<N>(block: ReviewBlock, draw: Draw<N>, opened: ReadonlySet<string>): N {
  switch (block.kind) {
    case "heading":
      return draw.column([
        draw.text([
          { text: block.name, look: "name" },
          ...(block.folder === null ? [] : [{ text: `  ${block.folder}`, look: "muted" as const }]),
        ]),
        ...(block.counts === null ? [] : [draw.text([{ text: block.counts, look: "small" }])]),
      ]);
    case "card":
      return cardOf(block, draw, opened);
    case "text":
      return draw.text([{ text: block.text, look: toned(block.tone) }]);
    case "field": {
      const value = block.segments.flatMap(({ op, text }, index): Run[] => [
        ...(index === 0 ? [] : [{ text: " ", look: "plain" as const }]),
        { text, look: op === "same" ? toned(block.tone) : op },
      ]);
      return draw.field(draw.text([{ text: block.label, look: "muted" }]), draw.text(value));
    }
    case "sketch":
      return draw.column([
        draw.text([{ text: block.caption, look: "strong" }]),
        draw.sketch(block),
      ]);
    case "list":
      return draw.column([
        ...(block.title === null ? [] : [draw.text([{ text: block.title, look: "strong" }])]),
        ...block.items.map(({ text, place }) =>
          draw.item([
            draw.text([{ text, look: toned(block.tone) }]),
            ...(place === null ? [] : [placeOf(place, draw)]),
          ]),
        ),
      ]);
    default:
      return block satisfies never;
  }
}

/**
 * The pane's body: the view's totals line, then `answer` (the Yes and No buttons), then its
 * blocks in order; a card with a toggle is open when its key is in `opened`.
 */
export function drawView<N>(
  view: ReviewView,
  draw: Draw<N>,
  { opened, answer }: { readonly opened: ReadonlySet<string>; readonly answer: N },
): N {
  return draw.column(
    [
      draw.text([{ text: view.totals, look: "plain" }]),
      answer,
      ...view.blocks.map((block) => blockOf(block, draw, opened)),
    ],
    { spaced: true },
  );
}

/** What the pane says when it cannot draw the write; the user then answers in chat. */
export const FAILED = "The review pane could not open; review the write in the chat.";

const isRecord = (value: unknown): value is Record<string, unknown> =>
  typeof value === "object" && value !== null;

/**
 * The review view in what `changes --json` printed, when its format is the pane's own; else
 * what the pane says instead. It checks no shape beyond `format`.
 */
export function viewOf(stdout: string): { view: ReviewView } | { failure: string } {
  let report: unknown;
  try {
    report = JSON.parse(stdout);
  } catch {
    return { failure: FAILED };
  }
  const review = isRecord(report) ? report["review"] : undefined;
  if (!isRecord(review)) return { failure: FAILED };
  const format = review["format"];
  if (format === FORMAT) {
    // The CLI of the same release builds the view; its format says its shape is this one.
    // oxlint-disable-next-line typescript/no-unsafe-type-assertion -- the format check is the one guard (ADR 0028)
    return { view: review as unknown as ReviewView };
  }
  const gave = format === undefined ? null : JSON.stringify(format);
  return {
    failure:
      gave === null
        ? `The review pane draws view format ${FORMAT}; the CLI gave a view without one. Review the write in the chat.`
        : `The review pane draws view format ${FORMAT}; the CLI gave ${gave}. Review the write in the chat.`,
  };
}
