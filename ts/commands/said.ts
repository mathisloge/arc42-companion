/**
 * The said model of the Change summary (tool-package.md, *The said model*): how each change of
 * the domain's model is said. Every headline, badge, place with its side, `collapsed` flag,
 * counts line and change-line count is worked out here, once per write; the rendered previews
 * are filled into its diagram items afterwards (`withPreviews`), so the large-write test of
 * the Review page reviewer, which reads only counts and change lines, needs no second
 * pass. The domain's model carries facts for the lines with no prose (what a line brings in, a
 * code block's length, a cell's column) and for why a diagram was not rendered; they are
 * worded here too, and so are the words of the review view (`view.ts`, ADR 0028): the write's
 * totals line, each item's head without the verb and its note, the place labels, the field
 * names of an added or removed Entry's values, and each badge's tone. The words of the
 * Change summary are written here, two parts aside: the place header (`placeLine` in
 * `domain`) and the details below a diagram (`previewDetails` in `d2-preview.ts`, its change
 * lines from `diagrams`). The chat text, `--json` and the review view read the said model and
 * decide only layout, and `d2 preview` takes its not-rendered reasons from here. Why a unit's
 * style is not decided, or a Subsystem documentation's system style is unread, is said here
 * once (`unreadText`), for `tree`, `d2`, `d2 read-back`, `d2 preview` and the previews of
 * `changes` alike. Internal to `commands`.
 */
import type {
  Counts,
  DiagramItem,
  EntryChange,
  Fact,
  FieldChange,
  FieldName,
  FileSummary,
  Item,
  Reworded,
  Segment,
  Span,
  TextUnit,
  Word,
  Words,
} from "../domain/index.js";
import type { SkipReason } from "../diagrams/index.js";
import { notDecided, type StyleUnread } from "../workspace/index.js";

/**
 * Why a diagram's preview was not rendered, as a fact: it includes other files, its system's
 * style is unread (and why), its page is in no unit, D2.js could not load, or the rasteriser
 * failed with its own `message`.
 */
export type NotRendered =
  | SkipReason<StyleUnread>
  | { readonly kind: "no-unit" | "no-engine" }
  | { readonly kind: "message"; readonly message: string };

/**
 * A diagram's preview as the said model takes it: what it words (its id, whether it was
 * rendered and why not) and carries for the layouts. `d2 preview`'s `DiagramPreview` is one:
 * `d2-preview.ts` imports this file, so this file cannot name that type.
 */
export type Previewed = { readonly id: string } & (
  | { readonly rendered: true }
  /** Why it was not rendered. */
  | { readonly rendered: false; readonly reason: NotRendered }
  /** D2 rejects it, with these problems. */
  | { readonly rendered: false; readonly problems: readonly unknown[] }
);

/**
 * A piece of a line: a string is fixed words, a name, an id, an Entry kind, a title or a
 * place, never cut; `{ text }` is a text the chat's cut rule may cut.
 */
export type Piece = string | { readonly text: string };

/** A line as pieces; `whole` joins it uncut. */
export type Line = readonly Piece[];

/** A line with every text in full. */
export const whole = (line: Line): string =>
  line.map((piece) => (typeof piece === "string" ? piece : piece.text)).join("");

/** A line and the side it is on: `old` exists only in the old version and is never a link. */
export interface Place {
  readonly line: number;
  readonly side: "old" | "new";
}

/** What a badge's look says, decided from the kind of change and never from its words. */
export type Tone = "added" | "removed" | "changed" | "moved";

/** What every item and unit says: its line, its kind of change, its place, its collapse. */
interface Said {
  readonly headline: Line;
  readonly badge: string;
  readonly tone: Tone;
  readonly place: Place;
  readonly collapsed: boolean;
}

/** A field of an added or removed Entry, said: its name and its value. */
export interface SaidValue {
  readonly field: string;
  readonly text: string;
}

/** A run of words of a changed field, said. */
export interface SaidSegment {
  readonly op: Segment["op"];
  readonly text: string;
}

/** A changed field of an Entry, with its place. */
export interface SaidField {
  readonly field: string;
  readonly place: Place;
  readonly segments: readonly SaidSegment[];
}

export interface SaidUnit extends Said {
  readonly unit: TextUnit;
  /** An added or removed unit's text, a changed one's old and new; null where it has none. */
  readonly text: string | null;
  readonly old: string | null;
  readonly new: string | null;
  /** A template unit's note, `<n> paragraphs`; null for any other unit. */
  readonly note: string | null;
}

/** An item said; `P` is its diagram's preview once rendered (`withPreviews`). */
export interface SaidItem<P extends Previewed = Previewed> extends Said {
  readonly item: Item;
  /** An added or removed Entry's text: its field values after its name; null for none. */
  readonly text: string | null;
  /** An added or removed Entry's fields after its name, each with its name; empty for none. */
  readonly values: readonly SaidValue[];
  /**
   * Its head without the verb: an Entry's kind (null when no kind fits) and name; a section's
   * or section-text item's title or a diagram's key, with no kind; a file's none.
   */
  readonly head: { readonly entryKind: string | null; readonly name: string | null };
  /** One line under its head: a move's route, a rename's old id, a count; null for none. */
  readonly note: string | null;
  /** An Entry item's changed fields; empty for other kinds. */
  readonly fields: readonly SaidField[];
  /** One line per changed run of its fields, as the chat text prints them below it. */
  readonly runs: readonly Line[];
  /** A section-text item's units. */
  readonly units: readonly SaidUnit[];
  /** A diagram's preview, where it was rendered; null otherwise. */
  readonly preview: P | null;
  /** A diagram's words for its preview, where it has one; null otherwise. */
  readonly captions: Captions | null;
  readonly children: readonly SaidItem<P>[];
}

/** A diagram preview's words: the titles of its two sketches, and why it was not rendered. */
export interface Captions {
  readonly after: string;
  readonly before: string;
  /** Null when it was rendered. */
  readonly notRendered: string | null;
}

export interface SaidReworded {
  readonly reworded: Reworded;
  /** Its text, without the id token it opens with. */
  readonly text: string;
  readonly headline: Line;
  readonly place: Place;
}

/** One file of the write, said. */
export interface SaidFile<P extends Previewed = Previewed> {
  /** Relative to the working directory, POSIX. */
  readonly shown: string;
  /** The place header of its first item; null when it did not change. */
  readonly header: string | null;
  /** Its `No change. · <path>` line when it did not change; null when it did. */
  readonly noChange: string | null;
  /** Null when every count is zero. */
  readonly countsLine: string | null;
  readonly changeLines: number;
  readonly counts: Counts;
  readonly items: readonly SaidItem<P>[];
  /** The title of its Removed or reworded block; null when it has no such unit. */
  readonly rewordedTitle: string | null;
  readonly reworded: readonly SaidReworded[];
}

/** What a file or a write with no change says. */
export const NO_CHANGE = "No change.";
/** The title of the block of old text found nowhere. */
const REWORDED = "Removed or reworded";

/** The line of a write with no change at all; null when a file of it changed. */
export const writeNoChange = (files: readonly SaidFile[]): string | null =>
  files.every(({ header }) => header === null) ? NO_CHANGE : null;

/** The line naming the Review page, at `shown`. */
export const reviewPageLine = (shown: string): string => `Review page: ${shown}`;

/** The Review page's own words: its document title over the files of the write, its answer line. */
export const REVIEW = {
  title: (files: readonly string[]): string => `Review: ${files.join(", ")}`,
  answer: "Answer yes or no in the chat.",
} as const;

/** The review view's title. */
export const VIEW_TITLE = "Review of this write";

/** The labels of a collapsed card's toggle: a diagram's, and any other card's. */
export const TOGGLE = {
  diagram: { show: "Show the diagram", hide: "Hide the diagram" },
  text: { show: "Show its text", hide: "Hide its text" },
} as const;

/** What joins the two ends of a route: `RoverControl → Telemetry`. */
const ARROW = "→";

/** A place's label in the review view: `line <n>`, or `was line <n>` on the old side. */
export const placeLabel = ({ line, side }: Place): string =>
  side === "old" ? `was line ${line}` : `line ${line}`;

/** The words of context around a changed run of words. */
const CONTEXT = 3;
/** The text of an empty value. */
const NONE = "—";

/** The fixed opening word of each kind of change, written once. */
const VERB = {
  added: "Added",
  removed: "Removed",
  changed: "Changed",
  renamed: "Renamed",
  moved: "Moved",
  restructured: "Restructured",
} as const;

/** `n thing`, or `n things` for any other number than one. */
const counted = (n: number, one: string, more: string): string => `${n} ${n === 1 ? one : more}`;

/** What the cut rule puts after a cut text: how many words it left out. */
export const wordsMore = (n: number): string => `(${counted(n, "word", "words")} more)`;

/** A line with no prose, said: what it brings in and its target, or a code block's length. */
function factText(fact: Fact): string {
  switch (fact.kind) {
    case "include":
      return `included file ${fact.target}`;
    case "image":
      return `image ${fact.target}`;
    case "macro":
      return `${fact.name} ${fact.target}`;
    case "code":
      return `code block (${counted(fact.lines, "line", "lines")})`;
    default:
      return fact satisfies never;
  }
}

const wordText = (word: Word): string => (typeof word === "string" ? word : factText(word));

/** A text said: its words, separated by spaces. */
const textOf = (words: Words): string => words.map(wordText).join(" ");

const maybeText = (words: Words | null): string | null => (words === null ? null : textOf(words));

/** A field's name said. */
function fieldText(name: FieldName): string {
  if (typeof name === "string") return name;
  switch (name.kind) {
    case "column":
      return `column ${name.column}`;
    case "title":
      return "Heading";
    case "prose":
      return "Text";
    default:
      return name satisfies never;
  }
}

/** Why the unit has no effective style, said: its own style not decided, or its system's unread (tool-package.md). */
function unreadWhy(unread: StyleUnread): string {
  switch (unread.kind) {
    case "unrecorded":
      return "this unit records no diagram style; run arc42-setup to record diagram_style in arc42.yml (CR-STY-16)";
    case "recorded-none":
      return "diagram_style: none is no longer a value; run arc42-setup Revise to record the style partial (CR-STY-33)";
    case "no-file":
      return `this unit has no style file ${unread.file}; run arc42-setup to write it (CR-STY-33)`;
    case "checkout-no-folder":
      return `system_checkout ${unread.value} in arc42.local.yml is no folder`;
    case "missing":
      return unread.reason;
    case "not-local":
      return `the System documentation is not on this machine and this command does not fetch ${unread.repositories.join(", ")}; name a local checkout of its repository as system_checkout in arc42.local.yml beside arc42.yml`;
    case "system-unrecorded":
      return "the System documentation records no diagram style; run arc42-setup in it (CR-STY-16)";
    case "no-partial":
      return `${unread.target} does not exist in the System documentation`;
    case "no-style-file":
      return "the System documentation has no diagram style file";
    default:
      return unread satisfies never;
  }
}

/** Why a fence or adopted D2 file whose style block has no end marker is left unwritten, by `d2` and `tree`. */
export const NO_END_MARKER = "its style block has no end marker";

/**
 * The unit's style not decided, or its system's unread, said: what `tree`, `d2` and
 * `d2 preview` stop with, `d2 read-back` prints on its `style:` line and reports a diagram
 * not read for, and a preview of `changes` is not rendered for.
 */
export const unreadText = (unread: StyleUnread): string =>
  `${notDecided(unread) ? "the diagram style is not decided" : "the system's diagram style cannot be read"}: ${unreadWhy(unread)}`;

/** Why a diagram's preview was not rendered, said; `d2 preview` and `d2 read-back` say it so too. */
export function reasonText(why: NotRendered): string {
  switch (why.kind) {
    case "includes":
      return "it includes other files";
    case "style":
      return unreadText(why.unread);
    case "no-unit":
      return "the page is in no unit";
    case "no-engine":
      return "D2.js could not load";
    case "message":
      return why.message;
    default:
      return why satisfies never;
  }
}

/** The counts line: every count that is not zero, in the spec's order; null when all are. */
function countsLine(counts: Counts): string | null {
  const entries = [
    [counts.added, "added"],
    [counts.changed, "changed"],
    [counts.renamed, "renamed"],
    [counts.moved, "moved"],
    [counts.removed, "removed"],
    [counts.restructured, "restructured"],
    [counts.reworded, "reworded"],
  ] as const;
  const sections = [
    [counts.sectionsAdded, "section added", "sections added"],
    [counts.sectionsRemoved, "section removed", "sections removed"],
    [counts.sectionsMoved, "section moved", "sections moved"],
    [counts.diagramsChanged, "diagram changed", "diagrams changed"],
  ] as const;
  const parts = [
    ...entries.filter(([n]) => n > 0).map(([n, word]) => `${n} ${word}`),
    ...sections.filter(([n]) => n > 0).map(([n, one, more]) => counted(n, one, more)),
    ...(counts.sectionTextChanged ? ["section text changed"] : []),
  ];
  return parts.length === 0 ? null : parts.join(" · ");
}

/** The counts of several files summed. */
function summed(all: readonly Counts[]): Counts {
  const sum = (count: (counts: Counts) => number): number =>
    all.reduce((n, counts) => n + count(counts), 0);
  return {
    added: sum((c) => c.added),
    changed: sum((c) => c.changed),
    renamed: sum((c) => c.renamed),
    moved: sum((c) => c.moved),
    removed: sum((c) => c.removed),
    restructured: sum((c) => c.restructured),
    reworded: sum((c) => c.reworded),
    sectionsAdded: sum((c) => c.sectionsAdded),
    sectionsRemoved: sum((c) => c.sectionsRemoved),
    sectionsMoved: sum((c) => c.sectionsMoved),
    diagramsChanged: sum((c) => c.diagramsChanged),
    sectionTextChanged: all.some((c) => c.sectionTextChanged),
  };
}

/**
 * The review view's totals line: `<n> files`, then the counts line of the counts summed over
 * every file; the file count alone with nothing to count; `No change.` for a write with no
 * change at all.
 */
export function totalsLine(files: readonly SaidFile[]): string {
  const none = writeNoChange(files);
  if (none !== null) return none;
  const counts = countsLine(summed(files.map((file) => file.counts)));
  const total = counted(files.length, "file", "files");
  return counts === null ? total : `${total} · ${counts}`;
}

const placeOf = ({ line, old }: { line: number; old: boolean }): Place => ({
  line,
  side: old ? "old" : "new",
});

/**
 * One side of a run, said: its changed words with up to three words of context on each side,
 * all taken from that side's own words, and `…` where words are skipped; `—` when it holds
 * no word at all.
 */
function runSide(words: Words, { from, to }: Span): Line {
  const start = Math.max(0, from - CONTEXT);
  const end = Math.min(words.length, to + CONTEXT);
  const text = words.slice(start, end).map(wordText).join(" ");
  if (text === "") return [NONE];
  return [start > 0 ? "… " : "", { text }, end < words.length ? " …" : ""];
}

/**
 * The lines of a changed field: one per changed run, `<field>: <old side> → <new side>`. A
 * field of a restructured Entry holds only added words (text found nowhere on the old side)
 * and says `<field>: added <new side>`.
 */
function runLines(field: string, change: FieldChange, restructured: boolean): Line[] {
  return change.runs.map(({ before, after }) =>
    restructured
      ? [`${field}: added `, ...runSide(change.after, after)]
      : [`${field}: `, ...runSide(change.before, before), " → ", ...runSide(change.after, after)],
  );
}

/** An Entry item's headline. */
function entryHeadline(item: EntryChange, text: string | null): Line {
  const label = item.entryKind === null ? item.name : `${item.entryKind} ${item.name}`;
  const moved = item.fromSection === null ? "" : ` from ${item.fromSection} to ${item.toSection}`;
  const opening = `${VERB[item.kind]}: ${label}`;
  switch (item.kind) {
    case "added":
      return [opening, ...(text === null ? [] : [": ", { text }])];
    case "removed":
    case "changed":
      return [opening];
    case "renamed":
      return [`${opening} (was ${item.was})${moved}`];
    case "restructured":
      return [`${opening} from :${item.from}${item.was === null ? "" : ` (was ${item.was})`}`];
    case "moved":
      return [`${opening}${moved}`];
    default:
      return item.kind satisfies never;
  }
}

/** Why a diagram D2 rejects was not rendered: `d2 preview` prints D2's problems in its place. */
const REJECTED = "D2 rejects it";

/** Why a preview was not rendered, said: its reason, or that D2 rejects it. */
const notRenderedText = (preview: Previewed & { readonly rendered: false }): string =>
  `Not rendered: ${"reason" in preview ? reasonText(preview.reason) : REJECTED}`;

/** A diagram preview's captions. */
const captionsOf = (preview: Previewed): Captions => ({
  after: `After: ${preview.id}`,
  before: `Before: ${preview.id}`,
  notRendered: preview.rendered ? null : notRenderedText(preview),
});

/** A diagram's edges added and removed; null when D2.js could not count them. */
function edgesText({ edgesAdded, edgesRemoved }: DiagramItem): string | null {
  if (edgesAdded === null || edgesRemoved === null) return null;
  return `${counted(edgesAdded, "edge", "edges")} added, ${edgesRemoved} removed`;
}

/** A diagram item's headline. */
function diagramHeadline(item: DiagramItem): Line {
  return [`Diagram ${item.key}: ${edgesText(item) ?? "changed"}`];
}

/** A route from one section to another: `<from> → <to>`; null when there was no move. */
const route = (from: string | null, to: string | null): string | null =>
  from === null || to === null ? null : `${from} ${ARROW} ${to}`;

/** An Entry item's note: its route, a rename's old id, or where a restructure took it from. */
function entryNote(item: EntryChange): string | null {
  const moved = route(item.fromSection, item.toSection);
  switch (item.kind) {
    case "moved":
      return moved;
    case "renamed":
      return [`was ${item.was}`, ...(moved === null ? [] : [moved])].join(" · ");
    case "restructured":
      return item.was === null ? `from line ${item.from}` : `from ${item.was} · line ${item.from}`;
    case "added":
    case "removed":
    case "changed":
      return null;
    default:
      return item.kind satisfies never;
  }
}

/**
 * A badge's tone from the kind of change of an Entry, diagram or file: added, removed,
 * moved, or changed for every other kind (changed, renamed, restructured).
 */
function toneOf(change: EntryChange["kind"]): Tone {
  switch (change) {
    case "added":
    case "removed":
    case "moved":
      return change;
    case "changed":
    case "renamed":
    case "restructured":
      return "changed";
    default:
      return change satisfies never;
  }
}

/** A unit of section text, said. */
function saidUnit(unit: TextUnit): SaidUnit {
  const place = placeOf(unit);
  const texts = {
    unit,
    text: maybeText(unit.text),
    old: maybeText(unit.before),
    new: maybeText(unit.after),
    note: null,
  };
  switch (unit.kind) {
    case "changed": {
      const headline = [
        `${VERB.changed}: `,
        { text: texts.old ?? "" },
        " → ",
        { text: texts.new ?? "" },
      ];
      return { ...texts, headline, badge: "changed", tone: "changed", place, collapsed: false };
    }
    case "added":
      return {
        ...texts,
        headline: [`${VERB.added}: `, { text: texts.text ?? "" }],
        badge: "added",
        tone: "added",
        place,
        collapsed: false,
      };
    case "removed":
      return {
        ...texts,
        headline: [`${VERB.removed}: `, { text: texts.text ?? "" }],
        badge: "removed",
        tone: "removed",
        place,
        collapsed: true,
      };
    case "template": {
      const paragraphs = counted(unit.paragraphs?.length ?? 0, "paragraph", "paragraphs");
      return {
        ...texts,
        headline: [`${VERB.removed}: template text (${paragraphs})`],
        badge: "template text removed",
        tone: "removed",
        place,
        collapsed: true,
        note: paragraphs,
      };
    }
    default:
      return unit.kind satisfies never;
  }
}

/** An item, its children and units said; a diagram without its preview yet. */
function saidItem(item: Item): SaidItem<never> {
  const place = placeOf(item);
  const plain = {
    item,
    place,
    text: null,
    values: [],
    note: null,
    fields: [],
    runs: [],
    units: [],
    preview: null,
    captions: null,
    children: [],
  };
  switch (item.kind) {
    case "added":
    case "removed":
    case "changed":
    case "renamed":
    case "moved":
    case "restructured": {
      const restructured = item.kind === "restructured";
      const values = item.values.map(({ field, value }) => ({
        field: fieldText(field),
        text: textOf(value),
      }));
      // An added or removed Entry's text: its field values, joined with ` · `.
      const text = values.length === 0 ? null : values.map((value) => value.text).join(" · ");
      return {
        ...plain,
        text,
        values,
        head: { entryKind: item.entryKind, name: item.name },
        note: entryNote(item),
        headline: entryHeadline(item, text),
        badge: item.kind,
        tone: toneOf(item.kind),
        collapsed: item.kind === "removed",
        fields: item.fields.map(({ field, line, old, segments }) => ({
          field: fieldText(field),
          place: placeOf({ line, old }),
          segments: segments.map(({ op, words }) => ({ op, text: textOf(words) })),
        })),
        runs: item.fields.flatMap((change) =>
          runLines(fieldText(change.field), change, restructured),
        ),
        children: item.children.map(saidItem),
      };
    }
    case "section_added":
      return {
        ...plain,
        head: { entryKind: null, name: item.title },
        headline: [`${VERB.added}: section ${item.title}`],
        badge: "section added",
        tone: "added",
        collapsed: false,
      };
    case "section_removed": {
      const lines = counted(item.lines ?? 0, "line", "lines");
      return {
        ...plain,
        head: { entryKind: null, name: item.title },
        note: lines,
        headline: [`${VERB.removed}: section ${item.title} (${lines})`],
        badge: "section removed",
        tone: "removed",
        collapsed: false,
      };
    }
    case "section_moved":
      return {
        ...plain,
        head: { entryKind: null, name: item.title },
        note: route(item.fromSection, item.toSection),
        headline: [
          `${VERB.moved}: section ${item.title} from ${item.fromSection} to ${item.toSection}`,
        ],
        badge: "section moved",
        tone: "moved",
        collapsed: false,
      };
    case "section_text":
      return {
        ...plain,
        head: { entryKind: null, name: item.title },
        headline: [`Section text: ${item.title}`],
        badge: "section text",
        tone: "changed",
        collapsed: false,
        units: item.units.map(saidUnit),
      };
    case "diagram":
      return {
        ...plain,
        head: { entryKind: null, name: item.key },
        note: edgesText(item),
        headline: diagramHeadline(item),
        badge: `diagram ${item.change}`,
        tone: toneOf(item.change),
        collapsed: true,
      };
    case "file": {
      return {
        ...plain,
        head: { entryKind: null, name: null },
        headline: [`${VERB[item.change]}: file ${item.name}`],
        badge: `file ${item.change}`,
        tone: toneOf(item.change),
        collapsed: false,
      };
    }
    default:
      return item satisfies never;
  }
}

/** The change lines of an item: itself, its runs, its units and its children's. */
const linesOf = (item: SaidItem): number =>
  1 + item.runs.length + item.units.length + item.children.reduce((n, c) => n + linesOf(c), 0);

/**
 * One file said. `header` gives the place header of a line on the new side; the file's
 * header names its first item's line, or, for an item on the old side, the new-side line it
 * lands on.
 */
export function saidFile(
  shown: string,
  summary: FileSummary,
  header: (line: number) => string,
): SaidFile<never> {
  const items = summary.items.map(saidItem);
  const reworded = summary.reworded.map((unit) => {
    const text = textOf(unit.text);
    return {
      reworded: unit,
      text,
      headline: [...(unit.id === null ? [] : [`${unit.id}: `]), { text }],
      place: { line: unit.line, side: "old" } as const,
    };
  });
  const first = summary.items[0];
  return {
    shown,
    header: first === undefined ? null : header(first.old ? first.order : first.line),
    noChange: first === undefined ? `${NO_CHANGE} · ${shown}` : null,
    countsLine: countsLine(summary.counts),
    changeLines: items.reduce((n, item) => n + linesOf(item), 0) + reworded.length,
    counts: summary.counts,
    items,
    rewordedTitle: reworded.length === 0 ? null : REWORDED,
    reworded,
  };
}

/** An item with the previews filled into it and its children: a diagram's words for its preview. */
function previewed<P extends Previewed>(
  said: SaidItem<P>,
  previews: ReadonlyMap<Item, P>,
): SaidItem<P> {
  const preview = previews.get(said.item) ?? null;
  const children = said.children.map((child) => previewed(child, previews));
  if (preview === null) return { ...said, children };
  return { ...said, children, preview, captions: captionsOf(preview) };
}

/** A file said, with the rendered previews of its diagrams filled into their items. */
export const withPreviews = <P extends Previewed>(
  file: SaidFile<P>,
  previews: ReadonlyMap<Item, P>,
): SaidFile<P> => ({
  ...file,
  items: file.items.map((item) => previewed(item, previews)),
});
