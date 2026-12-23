/** The explicit anchors of Markdown. */
import type { Anchor } from "../../page.js";

/** The ways to write an explicit anchor: `<a id="x">`, `<a name="x">` and `{#x}`. */
const ANCHORS = [/<a\s+(?:id|name)="([^"]+)"/gu, /\{#([\p{L}\p{N}_:.-]+)\}/gu];

/** The explicit anchors written in a text that starts at `line`. */
export function anchorsIn(text: string, line = 1): Anchor[] {
  return ANCHORS.flatMap((regex) =>
    [...text.matchAll(regex)].map((match) => ({
      id: match[1] ?? "",
      line: line + (text.slice(0, match.index).match(/\n/gu)?.length ?? 0),
    })),
  );
}
