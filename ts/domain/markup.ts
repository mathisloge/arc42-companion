/**
 * Page markup in chat text (AC-CHAT-01): which lines of a text hold markup of a page format,
 * as that format's adapter reads a line. Graders and tests ask it through `markup`.
 */
import { FORMATS } from "../document/index.js";

/** The names of the page formats, as `markup --format` and the Setup record take them. */
export const FORMAT_NAMES: readonly string[] = FORMATS.map(({ name }) => name);

/** A line of a text that holds page markup: its number from 1, its text and the markup found. */
export interface MarkupLine {
  readonly line: number;
  readonly text: string;
  readonly markup: readonly string[];
}

/** The lines of `text` that hold page markup of the format named `format`; null for no such format. */
export function pageMarkup(format: string, text: string): MarkupLine[] | null {
  const syntax = FORMATS.find(({ name }) => name === format)?.lines;
  if (syntax === undefined) return null;
  return text.split(/\r\n|\r|\n/u).flatMap((line, index) => {
    const markup = syntax.markup(line);
    return markup.length === 0 ? [] : [{ line: index + 1, text: line, markup }];
  });
}
