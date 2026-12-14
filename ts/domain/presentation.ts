/**
 * The presentation of a unit's pages (ADR 0025, documentation-structure.md section 13): the
 * roles and classes each page writes, and the chips in its field values with the field each
 * sits in, which CR-STY-28 to CR-STY-30 read; and the entry stylesheet, which CR-STY-31
 * and CR-STY-32 read.
 */
import { blocksIn, chipsIn, presentationIn, type Format } from "../document/index.js";
import { labelsFor } from "../labels/index.js";
import type { DocumentationUnit, EntryFile, EntryStylesheet } from "../workspace/index.js";
import { perUnit } from "./memo.js";
import { closedValue, labelForm } from "./readers.js";
import { systemOf } from "./system.js";

/** The Label keys of the chip fields that have a Label; their English text is the field's class name. */
const CHIP_FIELD_LABELS = [
  "adr.status",
  "scenario.kind",
  "scenario.state",
  "scenario.headline",
  "risk.kind",
  "risk.priority",
  "risk.status",
];
const ENGLISH = labelsFor("en", {});
/** The role of a Q42 tag's wrapper: an open set of values, so no chip (documentation-structure.md section 13). */
const TAG_ROLE = "arc42-tag";

/** A chip in a field value: `Status:: [.arc42-status.status-rejected]#rejected#`. */
export interface ValueChip {
  /** The page, relative to the unit folder. */
  readonly file: string;
  /** The line of the field. */
  readonly line: number;
  /** The field name as written. */
  readonly written: string;
  /** The field in class form: the English name of a chip field, else the written name; lower case, `-` for spaces. */
  readonly field: string;
  readonly roles: readonly string[];
  /** The value the chip wraps, after the field normaliser. */
  readonly word: string;
}

/** The roles (AsciiDoc) or classes (Markdown) one line of a page writes. */
export interface RoleMark {
  readonly file: string;
  readonly line: number;
  readonly format: Format;
  readonly roles: readonly string[];
}

/** The unit's presentation markup. */
interface PresentationView {
  readonly chips: readonly ValueChip[];
  readonly marks: readonly RoleMark[];
}

function classForm(name: string): string {
  return name.toLowerCase().replace(/\s+/gu, "-");
}

function read(unit: DocumentationUnit): PresentationView {
  const englishOf = new Map(
    CHIP_FIELD_LABELS.map((key) => [labelForm(unit.labels.text(key)), ENGLISH.text(key)]),
  );
  const chips: ValueChip[] = [];
  const marks: RoleMark[] = [];
  for (const [file, page] of unit.pages) {
    for (const { line, roles } of presentationIn(page)) {
      marks.push({ file, line, format: page.format, roles });
    }
    if (!page.format.presentationRoles) continue;
    for (const block of blocksIn(page.outline)) {
      if (block.kind !== "field" || block.written !== "description") continue;
      const { name, start: line } = block;
      const value = block.values.join(" ");
      const field = classForm(englishOf.get(labelForm(name)) ?? labelForm(name));
      for (const chip of chipsIn(value)) {
        if (chip.roles.includes(TAG_ROLE)) continue;
        chips.push({
          file,
          line,
          written: name,
          field,
          roles: chip.roles,
          word: closedValue(chip.text),
        });
      }
    }
  }
  return { chips, marks };
}

/** The unit's presentation: every page's role marks, and the chips in its AsciiDoc field values. */
export const presentation = perUnit(read);

/** A Subsystem documentation's copy of an entry stylesheet file, with its System documentation's. */
interface StylesheetCopy extends EntryFile {
  /** The file's name (`arc42-entries.css`). */
  readonly name: string;
  /** The System documentation's file of that name; null when it holds none. */
  readonly system: EntryFile | null;
}

/** The entry stylesheet of a unit (conventions-and-diagrams.md section 9). */
interface StylesheetView {
  /** Whether the unit's own Setup record says `site.presentation: styled`; an absent value reads as `plain`. */
  readonly styled: boolean;
  /** The `site.presentation` line of `arc42.yml`. */
  readonly line: number;
  /** The unit's readable build file; null when there is none. */
  readonly buildFile: EntryStylesheet["buildFile"];
  /** A Subsystem documentation's own copies, each with its system's file; empty while the System documentation is not reached. */
  readonly copies: readonly StylesheetCopy[];
}

const baseName = (file: string): string => file.slice(file.lastIndexOf("/") + 1);

/** The unit's entry stylesheet: whether it is `styled`, its build file, and a subsystem's copies. */
export const entryStylesheet = perUnit((unit): StylesheetView => {
  const system = systemOf(unit);
  const systemFiles = system?.entryStylesheet.files ?? [];
  return {
    styled: !unit.detected && unit.record.site.presentation === "styled",
    line: unit.recordFile?.lineOf("site", "presentation") ?? 1,
    buildFile: unit.entryStylesheet.buildFile,
    copies:
      system === null
        ? []
        : unit.entryStylesheet.files.map((own) => ({
            ...own,
            name: baseName(own.file),
            system: systemFiles.find((file) => baseName(file.file) === baseName(own.file)) ?? null,
          })),
  };
});
