/**
 * A diagram as published (conventions-and-diagrams.md section 5, Read as published): the
 * style its published form sees, decided here once for every reader (validation, `d2`,
 * `d2 read-back`, `d2 preview`) and for the writer of its style (`refresh.ts`). An AsciiDoc
 * block sees the file its style include names; a Markdown fence or an adopted D2 file sees its
 * own style block as written; a diagram that carries no style sees none, and is not expanded
 * with one. The SVG of a Diagram bridge (`bridge.ts`) always takes the unit's style.
 */
import { expandStyle, hasOtherIncludes, sourceOf, sourceText } from "./body.js";
import { d2Includes, type Diagram } from "./extract.js";
import type { Style } from "./style.js";

/**
 * What a diagram's include of the style file names, from the unit it sits in (the
 * workspace's `DiagramStyle`): the unit's style file, or, when the unit's style is not
 * decided or a Subsystem documentation cannot read its system's, the unit's fact of why
 * (`W`), which this module carries and never reads.
 */
export interface UnitStyle<W> {
  /** The unit's style file; null when it has none, it is not decided or it is unread. */
  readonly style: Style | null;
  /** Why the unit has no style: not decided, or its system's unread; null when it has one. */
  readonly unread: W | null;
}

/** Why a diagram is not read as published: it includes other files, or the style it includes is unread (`W`: why). */
export type SkipReason<W> =
  { readonly kind: "includes" } | { readonly kind: "style"; readonly unread: W };

/** A diagram's source as published, its style first, and how many style lines went in. */
export interface Published {
  readonly text: string;
  readonly styleLines: number;
}

/** What a diagram carries of its style: its style block's lines, and whether it includes the style file. */
export interface Carried {
  readonly block: readonly string[] | null;
  readonly include: boolean;
}

/**
 * The text of the style a diagram's published form sees, from what it carries: its own style
 * block, else the unit's style file through its include, else none (null); or, when it
 * includes a system style that cannot be read, why (`W`).
 */
export function styleSeen<W>(
  { block, include }: Carried,
  unit: UnitStyle<W>,
): string | null | Extract<SkipReason<W>, { kind: "style" }> {
  if (block !== null) return sourceText(block);
  if (!include) return null;
  if (unit.style !== null) return unit.style.text;
  return unit.unread === null ? null : { kind: "style", unread: unit.unread };
}

/** A diagram's source with the style its published form sees, or why it cannot be read so. */
export function published<W>(diagram: Diagram, unit: UnitStyle<W>): Published | SkipReason<W> {
  // An AsciiDoc block that includes a `.d2` file may take its style from the unit's style
  // file, which is unknown; one that includes none needs no style file to publish.
  if (
    diagram.styleCarrier === "include" &&
    unit.unread !== null &&
    d2Includes(diagram).length > 0
  ) {
    return { kind: "style", unread: unit.unread };
  }
  if (hasOtherIncludes(diagram)) return { kind: "includes" };
  const carried = {
    block: diagram.styleBlock?.lines ?? null,
    include: diagram.styleInclude !== null,
  };
  const style = styleSeen(carried, unit);
  if (style !== null && typeof style !== "string") return style;
  return expandStyle(sourceOf(diagram), style);
}
