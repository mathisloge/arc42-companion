/**
 * The Diagram bridge of a diagram: the hash a marker records and the SVG it shows
 * (conventions-and-diagrams.md section 6).
 */
import { createHash } from "node:crypto";

import { expandStyle } from "./body.js";
import type { D2 } from "./d2.js";
import type { Style } from "./style.js";

const HASH_LENGTH = 12;

/** A text with LF line breaks. */
function lf(text: string): string {
  return text.replace(/\r\n?/gu, "\n");
}

/**
 * The hash a begin marker records as `src=`: the first 12 hex characters of SHA-256 over
 * the text of the style file, one newline, then the diagram's source as written in the
 * page (for Markdown without the pasted style block), both with LF line breaks. Each text
 * is taken as it is, so each ends with its own final newline.
 */
export function bridgeHash(style: string, source: string): string {
  return createHash("sha256")
    .update(`${lf(style)}\n${lf(source)}`)
    .digest("hex")
    .slice(0, HASH_LENGTH);
}

const MARKER_HASH = /\bsrc=[0-9A-Za-z]*/u;
const MARKER_ID = /\bid=\S+/u;

/** A begin marker line with `src=<hash>`: the recorded hash replaced, or added after the id. */
export function withBridgeHash(marker: string, hash: string): string {
  return MARKER_HASH.test(marker)
    ? marker.replace(MARKER_HASH, `src=${hash}`)
    : marker.replace(MARKER_ID, (id) => `${id} src=${hash}`);
}

/**
 * What a Diagram bridge holds for a diagram: its SVG and the hash that says the SVG shows
 * this source. The SVG is rendered from the source with the style expanded, so the themes
 * of the style (`theme`, `dark-theme`) decide how it looks in the light and the dark
 * colour scheme. `source` must be valid D2.
 */
export async function renderBridge(
  d2: D2,
  style: Style,
  source: string,
): Promise<{ svg: string; hash: string }> {
  const svg = await d2.render(expandStyle(source, style.text).text);
  return { svg: svg.endsWith("\n") ? svg : `${svg}\n`, hash: bridgeHash(style.text, source) };
}
