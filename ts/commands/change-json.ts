/**
 * `changes --json`: the said model in snake_case, every text in full (tool-package.md,
 * *`--json`*). Internal to `changes.ts`.
 */
import type { Counts } from "../domain/index.js";
import { whole, type Line, type Place, type SaidFile, type SaidItem } from "./said.js";
import { previewReport, type DiagramPreview } from "./sketch.js";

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

/** A file of the write as `--json` writes it. */
export const fileJson = (said: SaidFile) => ({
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
