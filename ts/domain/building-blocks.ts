/**
 * Chapter 5 of a unit as the CR-VIEW rules read it: its block entries with their fields and
 * levels, and its level-1 diagram (documentation-structure.md section 12, chapter 5 forms).
 *
 * A **block entry** is a heading of chapter 5 with a `bb-` anchor; its first `bb-` anchor
 * gives its key. A **level-1 block** sits at the first entry level, the shallowest heading
 * level of the chapter's entries. A **refined block** is followed, before the next entry of
 * its own level or above, by entries one heading level deeper: its sections in the page outline.
 */
import { contains, type DocumentationUnit } from "../workspace/index.js";
import { linksIn, linkTarget } from "../document/index.js";
import { chapterReader } from "./chapters.js";
import { ENTRY, keyOf } from "../entries/index.js";
import { BLOCK_FIELDS, type FieldOf, formFields } from "./forms.js";
import { diagrams, type DrawnDiagram } from "./diagrams.js";
import {
  blockInterfaceRows,
  type BlockInterfaceRow,
  type InterfaceTables,
} from "./interface-rows.js";
import { perUnit } from "./memo.js";
import { chapterOutline, entriesIn, type Entry } from "./outline.js";
import { ownKey, portedShape, type PortedShape } from "./ports.js";
import type { Field } from "./readers.js";

type BlockFieldName = FieldOf<typeof BLOCK_FIELDS>;

/** A block entry of chapter 5. */
export interface BuildingBlock {
  readonly key: string;
  /** Its fixed anchor, `bb-<key>`. */
  readonly anchor: string;
  /** Every anchor of its heading, aliases included. */
  readonly anchors: readonly string[];
  /** The line of its heading. */
  readonly line: number;
  /** Whether it sits at the first entry level. */
  readonly levelOne: boolean;
  /**
   * The anchor of the level-1 block it is or sits in: the last one at or above it in page
   * order, for a plain heading such as "Level 2" may part a block from its parent in the
   * outline. Null above the first level-1 block.
   */
  readonly levelOneAnchor: string | null;
  /** Whether entries one heading level deeper follow it. */
  readonly refined: boolean;
  /** The fields its Entry writes, a refined block's whitebox text among them. */
  readonly fields: Partial<Record<BlockFieldName, Field>>;
  /** The `if-` anchors its *Interfaces* field links. */
  readonly interfaceAnchors: readonly string[];
  /** The *Code* field as written, a link read as its text; null when the entry has none. */
  readonly code: { readonly line: number; readonly path: string } | null;
}

/** The boundary of the level-1 diagram: the system, drawn around its blocks. */
export interface Boundary extends PortedShape {
  /** Its full key. */
  readonly key: string;
  readonly ownKey: string;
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
  /** Its one `boundary` shape; null without a diagram, or with none or several. */
  readonly boundary: Boundary | null;
  /** The key of the level-1 block that a shape, by its full key, is or is nested in; null outside every one. */
  readonly levelOneBlockAt: (path: string) => string | null;
  /** Whether a line lies in the level-1 whitebox: in the chapter, and in no block entry. */
  readonly inLevelOneWhitebox: (line: number) => boolean;
  /** The level-1 *Interfaces* table; the tables below level 1 are no home of an interface. */
  readonly interfaces: InterfaceTables<BlockInterfaceRow>;
  /** The lines of the rows of every *Interfaces* table, those below level 1 included. */
  readonly interfaceLines: readonly number[];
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

/** The block entry an Entry of chapter 5 is: its heading's first `bb-` anchor gives its key. */
function blockOf(entry: Entry) {
  const { heading, section } = entry;
  const anchor = heading?.anchors.find((id) => keyOf(ENTRY.block, id) !== null);
  const key = anchor === undefined ? null : keyOf(ENTRY.block, anchor);
  return heading === null || section === null || anchor === undefined || key === null
    ? null
    : { entry, section, heading, anchor, key };
}

/** The one `boundary` shape of a level-1 diagram; null unless exactly one. */
function boundaryOf(diagram: DrawnDiagram | null): Boundary | null {
  const [boundary, ...others] = (diagram?.board.shapes ?? []).filter(({ classes }) =>
    classes.includes("boundary"),
  );
  if (diagram === null || boundary === undefined || others.length > 0) return null;
  const { key } = boundary;
  return { ...portedShape(diagram.board, key), key, ownKey: ownKey(key) };
}

/** Chapter 5 of the unit. */
export const buildingBlocks = chapterReader("5", (unit, located): BuildingBlockView => {
  const entries = entriesIn(chapterOutline(unit, located)).flatMap((entry) => blockOf(entry) ?? []);
  const firstLevel = Math.min(...entries.map(({ heading }) => heading.level));
  let levelOneAnchor: string | null = null;
  const blocks = entries.map(({ entry, section: own, heading, anchor, key }): BuildingBlock => {
    if (heading.level === firstLevel) levelOneAnchor = anchor;
    const fields = formFields(entry, BLOCK_FIELDS, unit.labels);
    const inside = entriesIn(own).filter((below) => blockOf(below) !== null);
    return {
      key,
      anchor,
      anchors: heading.anchors,
      line: heading.line,
      levelOne: heading.level === firstLevel,
      levelOneAnchor,
      refined: inside.some((below) => below.heading?.level === heading.level + 1),
      fields,
      interfaceAnchors: linksIn(fields.interfaces?.value ?? "", located.page.format)
        .map(({ target }) => linkTarget(target).anchor ?? "")
        .filter((id) => keyOf(ENTRY.interface, id) !== null),
      code: fields.code === undefined ? null : { line: fields.code.line, path: fields.code.text },
    };
  });
  const [first] = diagrams(unit).d2.filter((diagram) => diagram.chapter === "5");
  const levelOneDiagram =
    diagrams(unit).drawn.find((drawn) => drawn.diagram === first?.diagram) ?? null;
  const levelOne = new Set(blocks.flatMap((block) => (block.levelOne ? [block.key] : [])));
  const inLevelOneWhitebox = (line: number): boolean =>
    contains(located.section, line) && !entries.some(({ section }) => contains(section, line));
  return {
    file: located.pageName,
    line: located.heading.line,
    blocks,
    levelOneDiagram,
    boundary: boundaryOf(levelOneDiagram),
    levelOneBlockAt: (path) => path.split(".").findLast((key) => levelOne.has(key)) ?? null,
    inLevelOneWhitebox,
    interfaces: blockInterfaceRows(unit, located, inLevelOneWhitebox),
    interfaceLines: blockInterfaceRows(unit, located).rows.map(({ line }) => line),
  };
});
