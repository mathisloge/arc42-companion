/**
 * `changes <file>… [--proposed <copy>]… [--open] [--preview]`: the Change summary of one
 * write (ADR 0026, ADR 0027), one block per file in the order given. Each step takes the
 * result of the one before: `write.ts` loads the write and says what changed in it,
 * `read-diagrams.ts` reads its changed diagrams with D2.js, `said.ts` words it, and this file
 * lays the said model out as the chat text, with its cut rule, and as `--json`. Read-only,
 * except `--preview` and `--open`, which write only into the workspace folder: both render
 * every changed diagram as `d2 preview` does; `--open` then asks the run's reviewer
 * (`reviewer.ts`) to show the write and names the page it wrote.
 */
import type { Counts } from "../domain/index.js";
import { previewDetails, previewReport } from "./d2-preview.js";
import { relativeTo, writeJson, type Io } from "./io.js";
import { readDiagrams } from "./read-diagrams.js";
import { reviewerFor } from "./reviewer.js";
import {
  reviewPageLine,
  saidFile,
  whole,
  wordsMore,
  writeNoChange,
  type Line,
  type Place,
  type SaidFile,
  type SaidItem,
} from "./said.js";
import type { DiagramPreview } from "./sketch.js";
import { reviewView } from "./view.js";
import { changesInWrite } from "./write.js";

// ---------------------------------------------------------------------------------------
// The chat text: the said model laid out, with the cut rule

/** The most characters of a text an item shows before it is cut. */
const CUT_AT = 100;
/** What joins an added Entry's fields; never counted as a word. */
const JOIN = "·";

/**
 * The cut rule: a text longer than 100 characters is cut after the last whole word that ends
 * at or before character 100, followed by `… (<n> words more)`.
 */
function cut(text: string): string {
  if (text.length <= CUT_AT) return text;
  const words = text.split(" ");
  const kept: string[] = [];
  for (const word of words) {
    if ([...kept, word].join(" ").length > CUT_AT) break;
    kept.push(word);
  }
  while (kept.at(-1) === JOIN) kept.pop();
  const more = words.slice(kept.length).filter((word) => word !== JOIN).length;
  return `${kept.join(" ")}… ${wordsMore(more)}`;
}

/** A line with each of its texts cut. */
const cutLine = (line: Line): string =>
  line.map((piece) => (typeof piece === "string" ? piece : cut(piece.text))).join("");

/** A place as the chat prints it: `<path>:<line>`, or `:<line>` on the old side. */
const placeText = ({ line, side }: Place, shown: string): string =>
  `${side === "old" ? "" : shown}:${line}`;

/** Lines indented one level of a GFM list deeper. */
const indent = (lines: readonly string[]): string[] => lines.map((text) => `  ${text}`);

/** An item's list lines: its headline and place, its details, runs, units and children. */
function itemLines(said: SaidItem, shown: string): string[] {
  return [
    `- ${cutLine(said.headline)} · ${placeText(said.place, shown)}`,
    // A diagram's details, as `d2 preview` prints them below its header.
    ...indent(said.preview === null ? [] : previewDetails(said.preview)),
    ...indent(said.runs.map((run) => `- ${cutLine(run)}`)),
    ...indent(
      said.units.map((unit) => `- ${cutLine(unit.headline)} · ${placeText(unit.place, shown)}`),
    ),
    ...indent(said.children.flatMap((child) => itemLines(child, shown))),
  ];
}

function asText(files: readonly SaidFile[]): string {
  const none = writeNoChange(files);
  if (none !== null) return `${none}\n`;
  const texts = files.map(
    ({ shown, header, noChange, countsLine, items, rewordedTitle, reworded }) => {
      if (header === null) return noChange ?? "";
      const units = reworded.map(
        (unit) => `- ${cutLine(unit.headline)} · ${placeText(unit.place, shown)}`,
      );
      return [
        header,
        ...(countsLine === null ? [] : [countsLine]),
        ...items.flatMap((item) => itemLines(item, shown)),
        ...(rewordedTitle === null ? [] : [rewordedTitle, ...units]),
      ].join("\n");
    },
  );
  return `${texts.join("\n\n")}\n`;
}

// ---------------------------------------------------------------------------------------
// --json: the said model, snake_case, every text in full

/** An object with the entries whose value is not null. */
const present = (entries: Record<string, unknown>): Record<string, unknown> =>
  Object.fromEntries(Object.entries(entries).filter(([, value]) => value !== null));

const saidJson = (said: { headline: Line; badge: string; place: Place; collapsed: boolean }) => ({
  headline: whole(said.headline),
  badge: said.badge,
  place: said.place,
  collapsed: said.collapsed,
});

/** A diagram's preview as `d2 preview --json` names a diagram, without its id and line. */
function previewJson(preview: DiagramPreview) {
  const { id: _id, line: _line, ...report } = previewReport(preview);
  return report;
}

/** An item as `--json` writes it. */
function itemJson(said: SaidItem): Record<string, unknown> {
  const { item } = said;
  const head = { kind: item.kind, ...saidJson(said) };
  const children = said.children.map(itemJson);
  switch (item.kind) {
    case "added":
    case "removed":
    case "changed":
    case "renamed":
    case "moved":
    case "restructured":
      return {
        ...head,
        entry_kind: item.entryKind,
        name: item.name,
        ...present({
          text: said.text,
          values: said.values.length === 0 ? null : said.values,
          was: item.was,
          from: item.from,
          from_section: item.fromSection,
          to_section: item.toSection,
        }),
        fields: said.fields,
        children,
      };
    case "section_added":
    case "section_removed":
    case "section_moved":
      return {
        ...head,
        title: item.title,
        ...present({
          lines: item.lines,
          from_section: item.fromSection,
          to_section: item.toSection,
        }),
        children,
      };
    case "section_text":
      return {
        ...head,
        title: item.title,
        units: said.units.map((unit) => ({
          kind: unit.unit.kind,
          ...saidJson(unit),
          ...present({
            text: unit.text,
            old: unit.old,
            new: unit.new,
            paragraphs: unit.unit.paragraphs,
          }),
        })),
        children,
      };
    case "diagram":
      return {
        ...head,
        key: item.key,
        change: item.change,
        edges_added: item.edges?.added ?? null,
        edges_removed: item.edges?.removed ?? null,
        ...(said.preview === null ? {} : { preview: previewJson(said.preview) }),
        ...(said.captions === null
          ? {}
          : {
              captions: {
                after: said.captions.after,
                before: said.captions.before,
                not_rendered: said.captions.notRendered,
              },
            }),
        children,
      };
    case "file":
      return { ...head, change: item.change, name: item.name, children };
    default:
      return item satisfies never;
  }
}

const countsJson = (counts: Counts) => ({
  added: counts.added,
  changed: counts.changed,
  renamed: counts.renamed,
  moved: counts.moved,
  removed: counts.removed,
  restructured: counts.restructured,
  reworded: counts.reworded,
  sections_added: counts.sectionsAdded,
  sections_removed: counts.sectionsRemoved,
  sections_moved: counts.sectionsMoved,
  diagrams_changed: counts.diagramsChanged,
  section_text_changed: counts.sectionTextChanged,
});

const fileJson = (said: SaidFile) => ({
  file: said.shown,
  header: said.header,
  counts_line: said.countsLine,
  change_lines: said.changeLines,
  counts: countsJson(said.counts),
  items: said.items.map(itemJson),
  reworded_title: said.rewordedTitle,
  reworded: said.reworded.map(({ reworded, text, headline, place }) => ({
    id: reworded.id,
    text,
    headline: whole(headline),
    place,
  })),
});

/** `changes <file>… [--proposed <copy>]… [--open] [--preview]`. */
export async function changes(
  options: { files: string[]; proposed: string[]; open: boolean; preview: boolean; json: boolean },
  io: Io,
): Promise<number> {
  const changed = await changesInWrite(options, io);
  const read = await readDiagrams(changed, { previews: options.preview || options.open }, io);
  const write = read.map((file) => ({
    versions: file.versions,
    said: saidFile(file.versions.shown, file.summary, file.header),
  }));
  const said = write.map((file) => file.said);
  // With --proposed the new side exists only in the copy until the yes: nothing links.
  const review = reviewView(said, { links: options.proposed.length === 0 });
  const page = options.open ? (await reviewerFor(io).show(write, review)).page : null;
  const shown = page === null ? null : relativeTo(io.cwd, page);
  const text = asText(said) + (shown === null ? "" : `${reviewPageLine(shown)}\n`);
  if (options.json) {
    writeJson(io, {
      files: said.map(fileJson),
      review,
      summary: text,
      ...(shown === null ? {} : { review_page: shown }),
      exit_code: 0,
    });
  } else {
    io.stdout.write(text);
  }
  return 0;
}
