/**
 * The Review page of `changes --open` outside VS Code (tool-package.md, *The Review page*):
 * one self-contained HTML file that lays out the said model (`said.ts`) with strings. Inline
 * CSS, no script (each collapsed part is a `<details>` element, which opens without one), no
 * form, no external URL and no HTML comment; every text from a page is escaped, and no cut
 * rule applies. One card per item in the said model's order, its children inside it. A
 * changed diagram's SVGs are inlined as `data:` URLs, so their styles and ids stay apart from
 * the page's. Internal to `changes.ts`.
 */
import type { Segment } from "../domain/index.js";
import type { DiagramPreview } from "./d2-preview.js";
import {
  NO_CHANGE,
  whole,
  type Captions,
  type Line,
  type Place,
  type SaidFile,
  type SaidItem,
  type SaidUnit,
} from "./said.js";

/** The SVG texts of each rendered diagram's after and before, null where there is none. */
export type Svgs = ReadonlyMap<
  DiagramPreview,
  { readonly after: string | null; readonly before: string | null }
>;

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
h1 { font-size: 1.4rem; margin: 0 0 .5rem; }
h2 { font-size: 1.1rem; margin: 2rem 0 .25rem; }
.answer { font-weight: 600; }
.counts { color: #59636e; margin: 0 0 .75rem; }
.card { border: 1px solid #d1d9e0; border-radius: 6px; padding: .5rem .75rem; margin: .5rem 0; }
.card .card { margin-left: 1rem; }
summary { cursor: pointer; }
.badge { display: inline-block; border-radius: 1em; padding: 0 .6em; font-size: .8rem; background: #eef1f4; margin-right: .3em; }
.badge[class$="added"] { background: #dafbe1; }
.badge[class$="removed"] { background: #ffebe9; }
.place { color: #59636e; font-size: .85rem; margin-left: .4em; }
.fields { margin: .25rem 0 0; }
.fields dt { font-weight: 600; }
.fields dd { margin: 0 0 .25rem 1rem; }
ins { background: #dafbe1; text-decoration: none; }
del { background: #ffebe9; }
.units { margin: .25rem 0 0; padding-left: 1.2rem; }
figure { margin: .5rem 0; }
figure img { max-width: 100%; border: 1px solid #d1d9e0; }
.reworded h3 { font-size: 1rem; margin: 0; }
.changes { font-family: ui-monospace, monospace; font-size: .85rem; }
`;

/** A text's segments, the added and removed words marked. */
function segmentsHtml(segments: readonly Segment[]): string {
  return segments
    .map(({ op, text }) => {
      if (op === "add") return `<ins>${html(text)}</ins>`;
      if (op === "del") return `<del>${html(text)}</del>`;
      return html(text);
    })
    .join(" ");
}

/** A place: `<path>:<line>`, or `:<line>` on the old side. */
const placeHtml = ({ line, side }: Place, shown: string): string =>
  `<span class="place">${html(`${side === "old" ? "" : shown}:${line}`)}</span>`;

/** A badge, its class its words joined by `-` (`section-added`). */
const badgeHtml = (badge: string): string =>
  `<span class="badge ${html(badge.replaceAll(" ", "-"))}">${html(badge)}</span>`;

const headlineHtml = (headline: Line): string =>
  `<span class="headline">${html(whole(headline))}</span>`;

/** A card: open, or collapsed behind its title line. */
function card(title: string, body: readonly string[], collapsed: boolean): string {
  if (collapsed)
    return `<details class="card"><summary>${title}</summary>${body.join("")}</details>`;
  return `<div class="card"><div class="title">${title}</div>${body.join("")}</div>`;
}

const svgImage = (svg: string, alt: string): string =>
  `<figure><img alt="${html(alt)}" src="data:image/svg+xml;base64,${Buffer.from(svg).toString("base64")}"><figcaption>${html(alt)}</figcaption></figure>`;

/** A diagram's preview: its after and before SVG under their captions, and its change lines beneath. */
function previewHtml(preview: DiagramPreview, captions: Captions, svgs: Svgs): string[] {
  const { after = null, before = null } = svgs.get(preview) ?? {};
  return [
    ...(after === null ? [] : [svgImage(after, captions.after)]),
    ...(before === null ? [] : [svgImage(before, captions.before)]),
    ...(captions.notRendered === null ? [] : [`<p>${html(captions.notRendered)}</p>`]),
    ...(preview.changes.length === 0
      ? []
      : [
          `<ul class="changes">${preview.changes.map((line) => `<li>${html(line)}</li>`).join("")}</ul>`,
        ]),
  ];
}

/**
 * A unit of section text: its badge and place, then its headline and a template unit's
 * paragraphs; a collapsed unit shows only its badge and place until it is opened.
 */
function unitHtml(said: SaidUnit, shown: string): string {
  const title = `${badgeHtml(said.badge)}${placeHtml(said.place, shown)}`;
  const body = [
    `<div>${headlineHtml(said.headline)}</div>`,
    ...(said.unit.paragraphs ?? []).map((text) => `<p><del>${html(text)}</del></p>`),
  ].join("");
  return said.collapsed
    ? `<li><details><summary>${title}</summary>${body}</details></li>`
    : `<li>${title}${body}</li>`;
}

/** An item's card: its badge, headline and place, then what it holds, then its children. */
function itemHtml(said: SaidItem, shown: string, svgs: Svgs): string {
  const { item } = said;
  const title = [badgeHtml(said.badge), headlineHtml(said.headline), placeHtml(said.place, shown)];
  const text = "text" in item && item.text !== null ? item.text : null;
  const body = [
    ...(text === null ? [] : [`<p class="text">${html(text)}</p>`]),
    ...(said.fields.length === 0
      ? []
      : [
          `<dl class="fields">${said.fields
            .map(
              ({ field, segments }) => `<dt>${html(field)}</dt><dd>${segmentsHtml(segments)}</dd>`,
            )
            .join("")}</dl>`,
        ]),
    ...(said.units.length === 0
      ? []
      : [`<ul class="units">${said.units.map((unit) => unitHtml(unit, shown)).join("")}</ul>`]),
    ...(said.preview === null || said.captions === null
      ? []
      : previewHtml(said.preview, said.captions, svgs)),
    ...said.children.map((child) => itemHtml(child, shown, svgs)),
  ];
  return card(title.join(" "), body, said.collapsed);
}

/** The Removed or reworded block, never collapsed. */
function rewordedHtml(title: string, { shown, reworded }: SaidFile): string {
  const units = reworded
    .map(
      ({ headline, place }) =>
        `<li><del>${html(whole(headline))}</del>${placeHtml(place, shown)}</li>`,
    )
    .join("");
  return `<div class="card reworded"><h3>${html(title)}</h3><ul class="units">${units}</ul></div>`;
}

/** A file's part: its header, its counts line, its cards, then its Removed or reworded block. */
function fileHtml(file: SaidFile, svgs: Svgs): string {
  const { shown, header, countsLine, items, rewordedTitle } = file;
  if (header === null)
    return `<section class="file"><h2>${NO_CHANGE} · ${html(shown)}</h2></section>`;
  return [
    `<section class="file"><h2>${html(header)}</h2>`,
    ...(countsLine === null ? [] : [`<p class="counts">${html(countsLine)}</p>`]),
    ...items.map((item) => itemHtml(item, shown, svgs)),
    ...(rewordedTitle === null ? [] : [rewordedHtml(rewordedTitle, file)]),
    "</section>",
  ].join("\n");
}

/** The Review page of one write. */
export function reviewPage(files: readonly SaidFile[], svgs: Svgs): string {
  const changed = files.flatMap(({ header }) => (header === null ? [] : [header]));
  return [
    "<!DOCTYPE html>",
    '<html lang="en">',
    "<head>",
    '<meta charset="utf-8">',
    '<meta name="viewport" content="width=device-width, initial-scale=1">',
    `<title>Review: ${html(files.map(({ shown }) => shown).join(", "))}</title>`,
    `<style>${STYLE}</style>`,
    "</head>",
    "<body>",
    "<header>",
    "<h1>Review of this write</h1>",
    `<ul class="write">${changed.map((header) => `<li>${html(header)}</li>`).join("")}</ul>`,
    '<p class="answer">Answer yes or no in the chat.</p>',
    "</header>",
    "<main>",
    ...files.map((file) => fileHtml(file, svgs)),
    "</main>",
    "</body>",
    "</html>",
    "",
  ].join("\n");
}
