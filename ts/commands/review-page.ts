/**
 * The Review page of `changes --open` outside VS Code (tool-package.md, *The Review page*):
 * one self-contained HTML file built from the grouped model with strings. Inline CSS, no
 * script (each collapsed part is a `<details>` element, which opens without one), no form,
 * no external URL and no HTML comment; every text from a page is escaped, and no cut rule
 * applies. A changed diagram's SVGs are inlined as `data:` URLs, so their styles and ids
 * stay apart from the page's. Internal to `changes.ts`.
 */
import type { EntryChange, Item, Reworded, Segment, TextUnit } from "../domain/index.js";
import type { DiagramPreview } from "./d2-preview.js";

/** One file of the write as the page shows it. */
interface ReviewFile {
  /** Relative to the working directory, POSIX. */
  readonly shown: string;
  /** The place line of its first change; null when it did not change. */
  readonly header: string | null;
  /** The counts line, as the chat text prints it. */
  readonly counts: string;
  readonly items: readonly Item[];
  /** Old text of a restructure found nowhere on the new side. */
  readonly reworded: readonly Reworded[];
}

/** A changed diagram of a file, with its sketches' SVG texts where it was rendered. */
interface ReviewDiagram {
  readonly shown: string;
  readonly preview: DiagramPreview;
  readonly after: string | null;
  readonly before: string | null;
}

/** `n thing`, or `n things` for any other number than one; the chat text's too. */
export const counted = (n: number, one: string, more: string): string =>
  `${n} ${n === 1 ? one : more}`;

/** What a removed or reworded unit opens with in every view: `<old id>: `, or nothing. */
export const rewordedPrefix = ({ id }: Reworded): string => (id === null ? "" : `${id}: `);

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
.badge.added { background: #dafbe1; }
.badge.removed { background: #ffebe9; }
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

/** The place of an item: `<path>:<line>`, or `:<line>` on the old side. */
const placeHtml = (old: boolean, line: number, shown: string): string =>
  `<span class="place">${html(`${old ? "" : shown}:${line}`)}</span>`;

const badge = (text: string, kind = text): string =>
  `<span class="badge ${html(kind.replaceAll(" ", "-"))}">${html(text)}</span>`;

/** A card: open, or collapsed behind its title line. */
function card(title: string, body: readonly string[], collapsed: boolean): string {
  if (collapsed)
    return `<details class="card"><summary>${title}</summary>${body.join("")}</details>`;
  return `<div class="card"><div class="title">${title}</div>${body.join("")}</div>`;
}

/**
 * An Entry's card: its kind of change, `was` its old id, a restructure's old line, its place,
 * fields and children.
 */
function entryCard(item: EntryChange, shown: string): string {
  const label =
    item.entryKind === null ? html(item.name) : `${html(item.entryKind)} ${html(item.name)}`;
  const title = [
    badge(item.kind),
    ...(item.was === null ? [] : [badge(`was ${item.was}`, "was")]),
    label,
    ...(item.from === null ? [] : [`<span class="place">from :${item.from}</span>`]),
    placeHtml(item.old, item.line, shown),
  ].join(" ");
  const body = [
    ...(item.text === null ? [] : [`<p class="text">${html(item.text)}</p>`]),
    ...(item.fromSection === null
      ? []
      : [`<p class="moved">from ${html(item.fromSection)} to ${html(item.toSection ?? "")}</p>`]),
    ...(item.fields.length === 0
      ? []
      : [
          `<dl class="fields">${item.fields
            .map(
              ({ field, segments }) => `<dt>${html(field)}</dt><dd>${segmentsHtml(segments)}</dd>`,
            )
            .join("")}</dl>`,
        ]),
    ...item.children.map((child) => itemHtml(child, shown)),
  ];
  return card(title, body, item.kind === "removed");
}

/** A unit of section text; removed and template text collapsed. */
function unitHtml(unit: TextUnit, shown: string): string {
  const place = placeHtml(unit.old, unit.line, shown);
  switch (unit.kind) {
    case "changed":
      return `<li>${badge("changed")}${place}<div><del>${html(unit.before ?? "")}</del></div><div><ins>${html(unit.after ?? "")}</ins></div></li>`;
    case "added":
      return `<li>${badge("added")}${place}<div><ins>${html(unit.text ?? "")}</ins></div></li>`;
    case "removed":
      return `<li><details><summary>${badge("removed")}${place}</summary><del>${html(unit.text ?? "")}</del></details></li>`;
    case "template": {
      const paragraphs = counted(unit.paragraphs ?? 0, "paragraph", "paragraphs");
      return `<li><details><summary>${badge("removed", "removed")} template text (${paragraphs})${place}</summary></details></li>`;
    }
    default:
      return unit.kind satisfies never;
  }
}

function sectionTextCard(item: Extract<Item, { kind: "section_text" }>, shown: string): string {
  const title = `${badge("section text")} ${html(item.title)} ${placeHtml(item.old, item.line, shown)}`;
  const units = item.units.map((unit) => unitHtml(unit, shown)).join("");
  return card(title, [`<ul class="units">${units}</ul>`], false);
}

/** Any item as its card. */
function itemHtml(item: Item, shown: string): string {
  const place = placeHtml(item.old, item.line, shown);
  switch (item.kind) {
    case "section_added":
      return card(`${badge("section added", "added")} ${html(item.title)} ${place}`, [], false);
    case "section_removed": {
      const lines = `${item.lines ?? 0} lines`;
      return card(
        `${badge("section removed", "removed")} ${html(item.title)} (${lines}) ${place}`,
        [],
        false,
      );
    }
    case "section_moved": {
      const moved = `from ${html(item.fromSection ?? "")} to ${html(item.toSection ?? "")}`;
      return card(
        `${badge("section moved")} ${html(item.title)} ${place}`,
        [`<p class="moved">${moved}</p>`],
        false,
      );
    }
    case "section_text":
      return sectionTextCard(item, shown);
    case "diagram":
      return card(`${html(item.text)} ${place}`, [], false);
    case "file":
      return card(`${badge(item.change)} file ${html(item.name)} ${place}`, [], false);
    case "added":
    case "removed":
    case "changed":
    case "renamed":
    case "moved":
    case "restructured":
      return entryCard(item, shown);
    default:
      return item satisfies never;
  }
}

/** The Removed or reworded block, never collapsed: each old unit found nowhere, `<old id>: ` first. */
function rewordedHtml(reworded: readonly Reworded[]): string {
  const units = reworded
    .map(
      (unit) =>
        `<li>${html(rewordedPrefix(unit))}<del>${html(unit.text)}</del>${placeHtml(true, unit.line, "")}</li>`,
    )
    .join("");
  return `<div class="card reworded"><h3>Removed or reworded</h3><ul class="units">${units}</ul></div>`;
}

/**
 * A file's part: its place header, its counts, its Entry cards, its section-text cards, then
 * its Removed or reworded block.
 */
function fileHtml({ shown, header, counts, items, reworded }: ReviewFile): string {
  if (header === null)
    return `<section class="file"><h2>No change. · ${html(shown)}</h2></section>`;
  const entries = items.filter(({ kind }) => kind !== "section_text");
  const texts = items.filter(({ kind }) => kind === "section_text");
  return [
    `<section class="file"><h2>${html(header)}</h2>`,
    ...(counts === "" ? [] : [`<p class="counts">${html(counts)}</p>`]),
    ...[...entries, ...texts].map((item) => itemHtml(item, shown)),
    ...(reworded.length === 0 ? [] : [rewordedHtml(reworded)]),
    "</section>",
  ].join("\n");
}

const svgImage = (svg: string, alt: string): string =>
  `<figure><img alt="${html(alt)}" src="data:image/svg+xml;base64,${Buffer.from(svg).toString("base64")}"><figcaption>${html(alt)}</figcaption></figure>`;

/** A changed diagram, collapsed: its after and before, and its change lines beneath. */
function diagramHtml({ shown, preview, after, before }: ReviewDiagram): string {
  const title = `${badge("diagram")} ${html(preview.id)} ${placeHtml(false, preview.line, shown)}`;
  const body = [
    ...(after === null ? [] : [svgImage(after, `After: ${preview.id}`)]),
    ...(before === null ? [] : [svgImage(before, `Before: ${preview.id}`)]),
    ...(preview.rendered ? [] : [`<p>Not rendered: ${html(preview.reason ?? "")}</p>`]),
    ...(preview.changes.length === 0
      ? []
      : [
          `<ul class="changes">${preview.changes.map((line) => `<li>${html(line)}</li>`).join("")}</ul>`,
        ]),
  ];
  return card(title, body, true);
}

/** The Review page of one write. */
export function reviewPage(
  files: readonly ReviewFile[],
  diagrams: readonly ReviewDiagram[],
): string {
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
    ...files.map(fileHtml),
    ...(diagrams.length === 0
      ? []
      : [
          '<section class="diagrams"><h2>Diagrams</h2>',
          ...diagrams.map(diagramHtml),
          "</section>",
        ]),
    "</main>",
    "</body>",
    "</html>",
    "",
  ].join("\n");
}
