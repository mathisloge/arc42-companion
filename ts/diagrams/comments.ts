/**
 * D2 line comments: `# text` on a line of its own. A user writes `arc42:ignore` in an
 * adopted D2 file this way (check-rules.md section 4), and the report prints that form.
 */
import { textLines } from "./style.js";

const LINE_COMMENT = /^\s*#(.*)$/u;

/** The line comments of a D2 text, each with its text after `#` trimmed and its line. */
export function d2Comments(text: string): { text: string; line: number }[] {
  return textLines(text).flatMap((content, index) => {
    const match = LINE_COMMENT.exec(content);
    return match === null ? [] : [{ text: (match[1] ?? "").trim(), line: index + 1 }];
  });
}

/** A D2 line comment holding `text`. */
export function d2Comment(text: string): string {
  return `# ${text}`;
}
