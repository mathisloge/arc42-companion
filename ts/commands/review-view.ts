/**
 * The review view's types (tool-package.md, *The review view*; ADR 0028): the one semantic
 * layout of a write that the review pane and the Review page both draw, as `changes --json`
 * writes it under `review`. Declared once, here, as types only: this module imports nothing
 * and holds no value, so the review-pane mod imports it with `import type`, which is erased
 * before the mod runs. Every edit of this file raises `format`, which a test holds to the
 * file's SHA-256.
 */

/** The view's shape, raised by one with every change to it. */
export type ReviewFormat = 1;

/** The review view of one write. */
export interface ReviewView {
  readonly format: ReviewFormat;
  /** `Review of this write`. */
  readonly title: string;
  /** One line for the whole write: its files, then its summed counts line. */
  readonly totals: string;
  readonly blocks: readonly ReviewBlock[];
}

export type ReviewBlock =
  ReviewHeading | ReviewCard | ReviewText | ReviewField | ReviewSketch | ReviewList;

/** A file's heading: its name, its folder, its counts line. */
export interface ReviewHeading {
  readonly kind: "heading";
  readonly name: string;
  /** Relative to the working directory; null for a file at the top. */
  readonly folder: string | null;
  /** Its counts line, `No change.`, or null for a changed file with nothing to count. */
  readonly counts: string | null;
}

/** A card: an item (with a frame) or a unit of section text (without one). */
export interface ReviewCard {
  readonly kind: "card";
  /** Its index path in the view, `0.2.1`: unique, and the same for the same write. */
  readonly key: string;
  readonly level: "item" | "unit";
  readonly badge: { readonly text: string; readonly tone: BadgeTone };
  readonly entry_kind: string | null;
  readonly name: string | null;
  readonly place: ReviewPlace | null;
  /** One line under the head; null for none. */
  readonly note: string | null;
  /** Null for a card that is always open; else the labels of the toggle of a collapsed card. */
  readonly toggle: ReviewToggle | null;
  readonly body: readonly ReviewBlock[];
}

/** A collapsed card's toggle: `show` while it is closed, `hide` while it is open. */
export interface ReviewToggle {
  readonly show: string;
  readonly hide: string;
}

/** A text, plain or in the removed look. */
export interface ReviewText {
  readonly kind: "text";
  readonly text: string;
  readonly tone: Tone;
}

/** A field as a row: its label, and its value as word segments. */
export interface ReviewField {
  readonly kind: "field";
  readonly label: string;
  readonly tone: Tone;
  readonly segments: readonly { readonly op: "same" | "add" | "del"; readonly text: string }[];
}

/** A diagram's sketch: its SVG text, drawn at `width` CSS pixels. */
export interface ReviewSketch {
  readonly kind: "sketch";
  readonly caption: string;
  readonly svg: string;
  readonly width: number;
  readonly alt: string;
}

/** A list of lines, each with its place or none. */
export interface ReviewList {
  readonly kind: "list";
  readonly title: string | null;
  readonly tone: Tone;
  readonly items: readonly { readonly text: string; readonly place: ReviewPlace | null }[];
}

/** A place: its label, and a link to that line of the file where it can be opened. */
export interface ReviewPlace {
  readonly label: string;
  readonly link: { readonly file: string; readonly line: number } | null;
}

/** Whether a text's words exist only on the old side. */
export type Tone = "plain" | "removed";

/** The look of a badge. */
export type BadgeTone = "added" | "removed" | "changed" | "moved";
