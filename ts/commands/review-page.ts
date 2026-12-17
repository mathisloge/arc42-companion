/**
 * The Review page of `changes --open` outside VS Code (tool-package.md, *The Review page*):
 * one self-contained HTML file that draws the review view (`view.ts`, ADR 0028) with strings.
 * It decides only the means of the view's confirmed look (CSS borders for item cards, a
 * two-column grid for fields, `<ins>` and `<del>` for segments, strike-through on a red
 * ground for the removed look) and its own page chrome: its document title and its answer
 * line, both words of the said module. Every card is drawn open, a place as its label and
 * never as a link, a sketch at its width and shrunk to fit a narrower window, inlined as a
 * `data:` URL so its styles and ids stay apart from the page's. Inline CSS, no script, no
 * form, no external URL and no HTML comment; every text is escaped, and no cut rule applies.
 * Internal to the Review page reviewer (`reviewer.ts`).
 */
import type { ReviewBlock, ReviewCard, ReviewPlace, ReviewView } from "./review-view.js";
import { REVIEW } from "./said.js";

const ESCAPES: Readonly<Record<string, string>> = {
  "&": "&amp;",
  "<": "&lt;",
  ">": "&gt;",
  '"': "&quot;",
  "'": "&#39;",
};

/** A text as HTML: every character with a meaning in HTML escaped. */
const html = (text: string): string => text.replaceAll(/[&<>"']/gu, (char) => ESCAPES[char] ?? "");

const STYLE = `
body { font: 15px/1.5 system-ui, sans-serif; margin: 0 auto; max-width: 60rem; padding: 1rem 1.5rem 3rem; color: #1f2328; background: #fff; }
h1 { font-size: 1.4rem; margin: 0 0 .25rem; }
.totals { margin: 0; }
.answer { font-weight: 600; }
h2 { font-size: 1.1rem; margin: 2rem 0 0; }
.muted { color: #59636e; font-weight: normal; }
.counts { color: #59636e; font-size: .85rem; margin: 0 0 .5rem; }
.card { margin: .5rem 0; }
.card.item { border: 1px solid #d1d9e0; border-radius: 6px; padding: .5rem .75rem; }
.card .card.item { margin-left: 1rem; }
.head { display: flex; gap: .5em; align-items: baseline; }
.head .name { flex: 1; }
.badge { display: inline-block; border-radius: 1em; padding: 0 .6em; font-size: .8rem; color: #fff; }
.tone-added { background: #1a7f37; }
.tone-removed { background: #cf222e; }
.tone-moved { background: #8250df; }
.tone-changed { background: #9a6700; }
.place { color: #59636e; font-size: .85rem; white-space: nowrap; }
.note { color: #59636e; font-size: .9rem; }
.field { display: grid; grid-template-columns: minmax(6rem, max-content) 1fr; gap: .75rem; }
.field .label { color: #59636e; }
.field .value { overflow-wrap: anywhere; }
ins { background: #dafbe1; text-decoration: none; }
del { background: #ffebe9; }
.removed { text-decoration: line-through; background: #ffebe9; }
figure { margin: .5rem 0; }
figcaption { font-weight: 600; }
figure img { max-width: 100%; border: 1px solid #d1d9e0; }
ul { margin: .25rem 0; padding-left: 1.2rem; }
`;

/** A place: its label, never a link, because a file URL opens the raw page at its top. */
const placeHtml = (place: ReviewPlace | null): string =>
  place === null ? "" : `<span class="place">${html(place.label)}</span>`;

/** A text's class for its tone: the removed look for words that exist only on the old side. */
const toned = (tone: "plain" | "removed"): string => (tone === "removed" ? ' class="removed"' : "");

/** A card's head: its badge, its Entry kind muted and name strong, its place at the right. */
function headHtml(card: ReviewCard): string {
  const kind =
    card.entry_kind === null ? "" : `<span class="muted">${html(card.entry_kind)}</span> `;
  const name = card.name === null ? "" : `<strong>${html(card.name)}</strong>`;
  return [
    '<div class="head">',
    `<span class="badge tone-${card.badge.tone}">${html(card.badge.text)}</span>`,
    `<span class="name">${kind}${name}</span>`,
    placeHtml(card.place),
    "</div>",
    card.note === null ? "" : `<div class="note">${html(card.note)}</div>`,
  ].join("");
}

/** One block of the view, open. */
function blockHtml(block: ReviewBlock): string {
  switch (block.kind) {
    case "heading": {
      const folder =
        block.folder === null ? "" : ` <span class="muted">${html(block.folder)}</span>`;
      const counts = block.counts === null ? "" : `<p class="counts">${html(block.counts)}</p>`;
      return `<h2>${html(block.name)}${folder}</h2>${counts}`;
    }
    case "card":
      return `<div class="card ${block.level}">${headHtml(block)}${block.body.map(blockHtml).join("")}</div>`;
    case "text":
      return `<p${toned(block.tone)}>${html(block.text)}</p>`;
    case "field": {
      const value = block.segments
        .map(({ op, text }) => {
          if (op === "add") return `<ins>${html(text)}</ins>`;
          if (op === "del") return `<del>${html(text)}</del>`;
          return html(text);
        })
        .join(" ");
      return `<div class="field"><span class="label">${html(block.label)}</span><span class="value"><span${toned(block.tone)}>${value}</span></span></div>`;
    }
    case "sketch": {
      const src = `data:image/svg+xml;base64,${Buffer.from(block.svg).toString("base64")}`;
      return `<figure><figcaption>${html(block.caption)}</figcaption><img alt="${html(block.alt)}" width="${block.width}" src="${src}"></figure>`;
    }
    case "list": {
      const title = block.title === null ? "" : `<h3>${html(block.title)}</h3>`;
      const items = block.items
        .map(
          ({ text, place }) =>
            `<li><span${toned(block.tone)}>${html(text)}</span> ${placeHtml(place)}</li>`,
        )
        .join("");
      return `${title}<ul>${items}</ul>`;
    }
    default:
      return block satisfies never;
  }
}

/** The Review page of one write, its files as given. */
export function reviewPage(view: ReviewView, files: readonly string[]): string {
  return [
    "<!DOCTYPE html>",
    '<html lang="en">',
    "<head>",
    '<meta charset="utf-8">',
    '<meta name="viewport" content="width=device-width, initial-scale=1">',
    `<title>${html(REVIEW.title(files))}</title>`,
    `<style>${STYLE}</style>`,
    "</head>",
    "<body>",
    "<header>",
    `<h1>${html(view.title)}</h1>`,
    `<p class="totals">${html(view.totals)}</p>`,
    `<p class="answer">${html(REVIEW.answer)}</p>`,
    "</header>",
    "<main>",
    ...view.blocks.map(blockHtml),
    "</main>",
    "</body>",
    "</html>",
    "",
  ].join("\n");
}
