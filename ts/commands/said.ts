/**
 * The said model of the Change summary (tool-package.md, *The said model*): how each change of
 * the domain's model is said. Every headline, badge, place with its side, `collapsed` flag,
 * counts line and change-line count is worked out here, and the large-write test reads the
 * summed change lines. The domain's model carries facts for the lines with no prose (what a
 * line brings in, a code block's length, a cell's column) and for why a diagram was not
 * rendered; they are worded here too. It is the only place a word of the Change summary is
 * written: the chat text, `--json` and the Review page read the said model and decide only
 * layout, and `d2 preview` takes its not-rendered reasons and the details below a diagram's
 * header from here. Internal to `changes.ts` and `d2-preview.ts`.
 */
import type {
  Counts,
  DiagramItem,
  EntryChange,
  Fact,
  FieldName,
  FileSummary,
  Item,
  Reworded,
  Segment,
  TextUnit,
  Word,
  Words,
} from "../domain/index.js";

/** Why a diagram's preview was not rendered, as a fact; `message` is the rasteriser's or D2's own. */
export type NotRendered =
  | { readonly kind: "includes" | "style" | "no-unit" | "no-engine" }
  | { readonly kind: "message"; readonly message: string };

/**
 * What `d2 preview` and `changes --preview` report for one diagram; paths are relative to
 * the working directory.
 */
export interface DiagramPreview {
  /** The diagram's id, or `<page-stem>-<n>` for one without: its files' name. */
  readonly id: string;
  readonly line: number;
  readonly png: string | null;
  readonly svg_before: string | null;
  readonly svg_after: string | null;
  readonly changes: readonly string[];
  readonly rendered: boolean;
  /** Why it was not rendered; absent when it was, or when D2 rejected it (`problems`). */
  readonly reason?: NotRendered;
  /** D2's errors when it rejects the diagram, at lines of the page. */
  readonly problems?: readonly { line: number; message: string }[];
}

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

/** What every item and unit says: its line, its kind of change, its place, its collapse. */
interface Said {
  readonly headline: Line;
  readonly badge: string;
  readonly place: Place;
  readonly collapsed: boolean;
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
}

export interface SaidItem extends Said {
  readonly item: Item;
  /** An added or removed Entry's text: its field values after its name; null for none. */
  readonly text: string | null;
  /** An Entry item's changed fields; empty for other kinds. */
  readonly fields: readonly SaidField[];
  /** One line per changed run of its fields, as the chat text prints them below it. */
  readonly runs: readonly Line[];
  /** A section-text item's units. */
  readonly units: readonly SaidUnit[];
  /** A diagram's preview, where it was rendered; null otherwise. */
  readonly preview: DiagramPreview | null;
  /** A diagram's words for its preview, where it has one; null otherwise. */
  readonly captions: Captions | null;
  /** The details `d2 preview` prints below a diagram's header; empty without a preview. */
  readonly details: readonly string[];
  readonly children: readonly SaidItem[];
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
export interface SaidFile {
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
  readonly items: readonly SaidItem[];
  /** The title of its Removed or reworded block; null when it has no such unit. */
  readonly rewordedTitle: string | null;
  readonly reworded: readonly SaidReworded[];
}

/** What a file or a write with no change says. */
const NO_CHANGE = "No change.";
/** The title of the block of old text found nowhere. */
const REWORDED = "Removed or reworded";

/** The line of a write with no change at all; null when a file of it changed. */
export const writeNoChange = (files: readonly SaidFile[]): string | null =>
  files.every(({ header }) => header === null) ? NO_CHANGE : null;

/** The line naming the Review page, at `shown`. */
export const reviewPageLine = (shown: string): string => `Review page: ${shown}`;

/** The Review page's own words: its title over the files of the write, its heading, its answer. */
export const REVIEW = {
  title: (files: readonly string[]): string => `Review: ${files.join(", ")}`,
  heading: "Review of this write",
  answer: "Answer yes or no in the chat.",
} as const;

/** The summed change lines from which a write is large. */
const LARGE_WRITE_LINES = 10;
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

/** Why a diagram's preview was not rendered, said; `d2 preview` says it so too. */
export function reasonText(why: NotRendered): string {
  switch (why.kind) {
    case "includes":
      return "it includes other files";
    case "style":
      return "the system's diagram style cannot be read; see system_checkout";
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

/** A diagram's preview as `d2 preview --json` names a diagram, its reason said. */
export function previewReport({ reason, ...preview }: DiagramPreview) {
  return reason === undefined ? preview : { ...preview, reason: reasonText(reason) };
}

/**
 * The details `d2 preview` prints below a diagram's header, for the page shown as `name`: D2's
 * problems, the PNG's path, the change lines, and why it was not rendered.
 */
export function previewDetails(name: string, preview: DiagramPreview): string[] {
  return [
    ...(preview.problems ?? []).map(({ line, message }) => `${name}:${line}  d2: ${message}`),
    ...(preview.png === null ? [] : [preview.png]),
    ...preview.changes,
    ...(preview.reason === undefined
      ? []
      : [`preview: not rendered (${reasonText(preview.reason)})`]),
  ];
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

const placeOf = ({ line, old }: { line: number; old: boolean }): Place => ({
  line,
  side: old ? "old" : "new",
});

/** The words of a run, said. */
const runWords = ({ words }: Segment): string[] => words.map(wordText);

/**
 * The lines of a changed field: one per changed run of words, with up to three words of
 * context on each side. A field of a restructured Entry holds only added words (text found
 * nowhere on the old side) and says `<field>: added <run>`.
 */
function runLines(field: string, segments: readonly Segment[], restructured: boolean): Line[] {
  const lines: Line[] = [];
  for (const [index, segment] of segments.entries()) {
    // A run starts at a changed segment after a same one, or at the start.
    if (segment.op === "same" || (segments[index - 1]?.op ?? "same") !== "same") continue;
    let end = index;
    while ((segments[end + 1]?.op ?? "same") !== "same") end += 1;
    const run = segments.slice(index, end + 1);
    const lead = segments.slice(0, index).flatMap(runWords);
    const trail = segments.slice(end + 1).flatMap(runWords);
    const before = lead.slice(-CONTEXT);
    const after = trail.slice(0, CONTEXT);
    const side = (op: Segment["op"]): Line => {
      const changed = run.filter((part) => part.op === op).flatMap(runWords);
      const text = [...before, ...changed, ...after].join(" ");
      if (text === "") return [NONE];
      const open = lead.length > before.length ? "… " : "";
      const close = trail.length > after.length ? " …" : "";
      return [open, { text }, close];
    };
    lines.push(
      restructured
        ? [`${field}: added `, ...side("add")]
        : [`${field}: `, ...side("del"), " → ", ...side("add")],
    );
  }
  return lines;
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

/** A diagram preview's captions. */
const captionsOf = ({ id, rendered, reason }: DiagramPreview): Captions => ({
  after: `After: ${id}`,
  before: `Before: ${id}`,
  notRendered: rendered ? null : `Not rendered: ${reason === undefined ? "" : reasonText(reason)}`,
});

/** A diagram item's headline. */
function diagramHeadline({ key, edgesAdded, edgesRemoved }: DiagramItem): Line {
  if (edgesAdded === null || edgesRemoved === null) return [`Diagram ${key}: changed`];
  return [`Diagram ${key}: ${counted(edgesAdded, "edge", "edges")} added, ${edgesRemoved} removed`];
}

/** A unit of section text, said. */
function saidUnit(unit: TextUnit): SaidUnit {
  const place = placeOf(unit);
  const texts = {
    unit,
    text: maybeText(unit.text),
    old: maybeText(unit.before),
    new: maybeText(unit.after),
  };
  switch (unit.kind) {
    case "changed": {
      const headline = [
        `${VERB.changed}: `,
        { text: texts.old ?? "" },
        " → ",
        { text: texts.new ?? "" },
      ];
      return { ...texts, headline, badge: "changed", place, collapsed: false };
    }
    case "added":
      return {
        ...texts,
        headline: [`${VERB.added}: `, { text: texts.text ?? "" }],
        badge: "added",
        place,
        collapsed: false,
      };
    case "removed":
      return {
        ...texts,
        headline: [`${VERB.removed}: `, { text: texts.text ?? "" }],
        badge: "removed",
        place,
        collapsed: true,
      };
    case "template": {
      const paragraphs = counted(unit.paragraphs?.length ?? 0, "paragraph", "paragraphs");
      const headline = [`${VERB.removed}: template text (${paragraphs})`];
      return { ...texts, headline, badge: "template text removed", place, collapsed: true };
    }
    default:
      return unit.kind satisfies never;
  }
}

/** An item, its children and units said; `previews` holds the rendered diagrams. */
function saidItem(
  item: Item,
  previews: ReadonlyMap<Item, DiagramPreview>,
  shown: string,
): SaidItem {
  const place = placeOf(item);
  const plain = {
    item,
    place,
    text: null,
    fields: [],
    runs: [],
    units: [],
    preview: null,
    captions: null,
    details: [],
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
      // An added or removed Entry's text: its field values, joined with ` · `.
      const text = item.text === null ? null : item.text.map(textOf).join(" · ");
      return {
        ...plain,
        text,
        headline: entryHeadline(item, text),
        badge: item.kind,
        collapsed: item.kind === "removed",
        fields: item.fields.map(({ field, line, old, segments }) => ({
          field: fieldText(field),
          place: placeOf({ line, old }),
          segments: segments.map(({ op, words }) => ({ op, text: textOf(words) })),
        })),
        runs: item.fields.flatMap(({ field, segments }) =>
          runLines(fieldText(field), segments, restructured),
        ),
        children: item.children.map((child) => saidItem(child, previews, shown)),
      };
    }
    case "section_added":
      return {
        ...plain,
        headline: [`${VERB.added}: section ${item.title}`],
        badge: "section added",
        collapsed: false,
      };
    case "section_removed":
      return {
        ...plain,
        headline: [
          `${VERB.removed}: section ${item.title} (${counted(item.lines ?? 0, "line", "lines")})`,
        ],
        badge: "section removed",
        collapsed: false,
      };
    case "section_moved":
      return {
        ...plain,
        headline: [
          `${VERB.moved}: section ${item.title} from ${item.fromSection} to ${item.toSection}`,
        ],
        badge: "section moved",
        collapsed: false,
      };
    case "section_text":
      return {
        ...plain,
        headline: [`Section text: ${item.title}`],
        badge: "section text",
        collapsed: false,
        units: item.units.map(saidUnit),
      };
    case "diagram": {
      const preview = previews.get(item) ?? null;
      return {
        ...plain,
        headline: diagramHeadline(item),
        badge: `diagram ${item.change}`,
        collapsed: true,
        preview,
        captions: preview === null ? null : captionsOf(preview),
        details: preview === null ? [] : previewDetails(shown, preview),
      };
    }
    case "file": {
      return {
        ...plain,
        headline: [`${VERB[item.change]}: file ${item.name}`],
        badge: `file ${item.change}`,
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
  previews: ReadonlyMap<Item, DiagramPreview> = new Map(),
): SaidFile {
  const items = summary.items.map((item) => saidItem(item, previews, shown));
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

/**
 * Whether a write is large: a diagram changed; a section was added, removed or moved; or its
 * files' change lines sum to 10 or more.
 */
export function isLarge(files: readonly SaidFile[]): boolean {
  const counts = files.map((file) => file.counts);
  if (counts.some((each) => each.diagramsChanged > 0)) return true;
  if (counts.some((each) => each.sectionsAdded + each.sectionsRemoved + each.sectionsMoved > 0)) {
    return true;
  }
  return files.reduce((n, file) => n + file.changeLines, 0) >= LARGE_WRITE_LINES;
}
