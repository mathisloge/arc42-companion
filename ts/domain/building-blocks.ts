/**
 * Chapter 5 of a unit as the CR-VIEW rules read it: its block entries with their fields and
 * levels, and its level-1 diagram (documentation-structure.md section 12, chapter 5 forms).
 *
 * A **block entry** is a heading of chapter 5 with a `bb-` anchor; its first `bb-` anchor
 * gives its key. A **level-1 block** sits at the first entry level, the shallowest heading
 * level of the chapter's entries. A **refined block** is followed, before the next entry of
 * its own level or above, by entries one heading level deeper: its sections in the page outline.
 */
import { plainText } from "../document/index.js";
import type { DocumentationUnit } from "../workspace/index.js";
import { readableChapter } from "./chapters.js";
import { ENTRY, keyOf } from "../entries/index.js";
import { BLOCK_FIELDS, type FieldOf, formFields, formTables, INTERFACE_TABLE } from "./forms.js";
import { diagrams, type DrawnDiagram } from "./diagrams.js";
import { perUnit } from "./memo.js";
import {
  chapterOutline,
  ownEnd,
  sectionsBelow,
  type Section as OutlineSection,
} from "./outline.js";
import { textOf, type Field } from "./readers.js";

type BlockFieldName = FieldOf<typeof BLOCK_FIELDS>;

/** A block entry of chapter 5. */
export interface BuildingBlock {
  readonly key: string;
  /** Its fixed anchor, `bb-<key>`. */
  readonly anchor: string;
  /** The line of its heading. */
  readonly line: number;
  /** Whether it sits at the first entry level. */
  readonly levelOne: boolean;
  /** Whether entries one heading level deeper follow it. */
  readonly refined: boolean;
  /** The fields of the entry it writes, between its heading and the next heading. */
  readonly fields: Partial<Record<BlockFieldName, Field>>;
  /** The *Code* field as written, a link read as its text; null when the entry has none. */
  readonly code: { readonly line: number; readonly path: string } | null;
}

/** Chapter 5 of a unit. */
export interface BuildingBlockView {
  /** The page holding chapter 5, relative to the unit folder. */
  readonly file: string;
  /** The line of the chapter heading. */
  readonly line: number;
  readonly blocks: readonly BuildingBlock[];
  /** The first D2 diagram of chapter 5, compiled; null when there is none or D2.js did not compile it. */
  readonly levelOneDiagram: DrawnDiagram | null;
  /** The lines of the rows of the level-1 *Interfaces* tables (Interface, From, To, Data). */
  readonly interfaceRows: ReadonlySet<number>;
}

/** The code of the repository that holds a unit, as the *Code* rules read it. */
export interface CodeTree {
  /** Whether git tracks `path` (relative to the repository root) as a file or a folder. */
  tracks(path: string): boolean;
  /** The top-level folders holding tracked files, in git's order. */
  readonly topLevelFolders: readonly string[];
  /** The top-level folders that are the folder of a unit: this one, or one with a tracked `arc42.yml`. */
  readonly unitFolders: ReadonlySet<string>;
}

/** A *Code* path as compared with the tracked files: no `./` or `/` around it; empty for the root. */
export function codePath(written: string): string {
  return written.replace(/^(?:\.\/|\/)+/u, "").replace(/\/+$/u, "");
}

/** The code of the repository that holds the unit; null outside a git repository. */
export const codeTree = perUnit((unit: DocumentationUnit): CodeTree | null => {
  const { repository } = unit;
  if (repository === null) return null;
  const folders = new Set<string>();
  for (const file of repository.files) {
    const at = file.indexOf("/");
    if (at > 0) folders.add(file.slice(0, at));
  }
  const unitFolders = new Set(
    [...folders].filter(
      (folder) =>
        folder === repository.unitFolder || repository.files.includes(`${folder}/arc42.yml`),
    ),
  );
  return {
    tracks(path) {
      const wanted = codePath(path);
      return repository.files.some(
        (file) => wanted === "" || file === wanted || file.startsWith(`${wanted}/`),
      );
    },
    topLevelFolders: [...folders],
    unitFolders,
  };
});

/** The block entry a section of chapter 5 opens: its heading carries a `bb-` anchor. */
function entryOf(outline: OutlineSection) {
  const { heading } = outline;
  const anchor = heading?.anchors.find((id) => keyOf(ENTRY.block, id) !== null);
  const key = anchor === undefined ? null : keyOf(ENTRY.block, anchor);
  return heading === null || anchor === undefined || key === null
    ? null
    : { outline, heading, anchor, key };
}

/** Chapter 5 of the unit, written and in plugin form; null otherwise. */
export const buildingBlocks = perUnit((unit: DocumentationUnit): BuildingBlockView | null => {
  const located = readableChapter(unit, "5");
  if (located === null) return null;
  const { page, section } = located;
  const entries = sectionsBelow(chapterOutline(unit, located)).flatMap(
    (outline) => entryOf(outline) ?? [],
  );
  const firstLevel = Math.min(...entries.map(({ heading }) => heading.level));
  const blocks = entries.map(({ outline, heading, anchor, key }): BuildingBlock => {
    const fields = formFields(page, heading.line, ownEnd(outline), BLOCK_FIELDS, unit.labels);
    const inside = sectionsBelow(outline).filter((below) => entryOf(below) !== null);
    return {
      key,
      anchor,
      line: heading.line,
      levelOne: heading.level === firstLevel,
      refined: inside.some((below) => below.heading?.level === heading.level + 1),
      fields,
      code:
        fields.code === undefined
          ? null
          : { line: fields.code.line, path: textOf(plainText(fields.code.value)) },
    };
  });
  const [first] = diagrams(unit).d2.filter((diagram) => diagram.chapter === "5");
  const levelOneDiagram =
    diagrams(unit).drawn.find((drawn) => drawn.diagram === first?.diagram) ?? null;
  const interfaceRows = new Set(
    formTables(page, section, INTERFACE_TABLE, unit.labels).flatMap(({ rows }) =>
      rows.map(({ line }) => line),
    ),
  );
  return {
    file: located.pageName,
    line: located.heading.line,
    blocks,
    levelOneDiagram,
    interfaceRows,
  };
});
