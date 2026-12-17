/**
 * A diagram as published (conventions-and-diagrams.md section 5, Read as published): the
 * style its published form sees, decided here once for every reader (validation, `d2`,
 * `d2 read-back`, `d2 preview`). An AsciiDoc block sees the file its style include names; a
 * Markdown fence or an adopted D2 file sees its own style block as written; a diagram that
 * carries no style sees none. A diagram is never expanded with a style it does not carry.
 */
import { expandStyle, hasOtherIncludes, sourceOf } from "./body.js";
import type { Diagram } from "./extract.js";
import type { Style } from "./style.js";

/**
 * What a diagram's include of the style file names, from the unit it sits in (the
 * workspace's `DiagramStyle`): the unit's style file, or, when a Subsystem documentation
 * cannot read its system's, the unit's fact of why (`W`), which this module carries and
 * never reads.
 */
export interface UnitStyle<W> {
  /** The unit's style file; null when it has none, it is undecided or it is unread. */
  readonly style: Style | null;
  /** Why a Subsystem documentation's system style is unread; null when it is not. */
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

/** The text of the style a diagram's published form sees; null for none. */
function styleSeen<W>(diagram: Diagram, unit: UnitStyle<W>): string | null | SkipReason<W> {
  if (diagram.styleBlock !== null) {
    return diagram.styleBlock.lines.map((line) => `${line}\n`).join("");
  }
  if (diagram.styleInclude === null) return null;
  if (unit.style !== null) return unit.style.text;
  return unit.unread === null ? null : { kind: "style", unread: unit.unread };
}

/** A diagram's source with the style its published form sees, or why it cannot be read so. */
export function published<W>(diagram: Diagram, unit: UnitStyle<W>): Published | SkipReason<W> {
  if (hasOtherIncludes(diagram)) return { kind: "includes" };
  const style = styleSeen(diagram, unit);
  if (style !== null && typeof style !== "string") return style;
  return expandStyle(sourceOf(diagram), style);
}
