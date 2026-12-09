/**
 * The unit's effective ADR template (documentation-structure.md section 2): its own
 * `adr_template`, else in a Subsystem documentation its System documentation's, read through
 * the system pointer like `labels:`, else `default`. An inherited path resolves in the
 * System documentation's folder. A custom ADR template file holds the fields of the strict
 * chapter 9 ADR form, written as the form writes them (a two-column table row or a
 * description-list entry) with the Labels of the unit holding the file as names: an
 * inherited file is matched against the System documentation's Labels, not the subsystem's.
 */
import type { AdrTemplateFile, DocumentationUnit } from "../workspace/index.js";
import { ADR_FIELDS, ADR_TEMPLATE_FIELDS, formFields } from "./forms.js";
import { perUnit } from "./memo.js";
import { reachedSystemOf } from "./system.js";

/** A custom ADR template file in effect for a unit. */
export interface CustomAdrTemplate extends AdrTemplateFile {
  /** Where the value comes from: the unit's own record, or the System documentation's. */
  readonly from: "own" | "system";
  /** Whether the unit whose record names the file is a unit of this run, which the check reports on itself. */
  readonly inRun: boolean;
  /** The Labels of the strict chapter 9 fields the file does not write, in the form's order. */
  readonly missingFields: readonly string[];
}

/** The unit's effective ADR template. */
export interface AdrTemplate {
  /**
   * `default`, `nygard`, `madr` or the path of a custom file; null while a Subsystem
   * documentation inherits from a System documentation out of reach (skills use `default`).
   */
  readonly value: string | null;
  /** The custom file when the value is a path; null otherwise. */
  readonly custom: CustomAdrTemplate | null;
}

/** The custom file read with the Labels of `holder`, the unit whose record names it. */
function customOf(
  holder: DocumentationUnit,
  file: AdrTemplateFile,
  from: CustomAdrTemplate["from"],
  inRun: boolean,
): CustomAdrTemplate {
  const { page } = file;
  const found =
    page === null ? {} : formFields(page, 1, page.lines.length + 1, ADR_FIELDS, holder.labels);
  const missingFields = ADR_TEMPLATE_FIELDS.filter((name) => found[name] === undefined).map(
    (name) => holder.labels.text(ADR_FIELDS.fields[name]),
  );
  return { ...file, from, inRun, missingFields };
}

function read(unit: DocumentationUnit): AdrTemplate {
  const own = unit.record.adr_template;
  if (own !== undefined) {
    const file = unit.adrTemplateFile;
    return { value: own, custom: file === null ? null : customOf(unit, file, "own", true) };
  }
  if (unit.record.mode !== "subsystem") return { value: "default", custom: null };
  const system = reachedSystemOf(unit);
  if (system === null) return { value: null, custom: null };
  const file = system.unit.adrTemplateFile;
  return {
    value: system.unit.record.adr_template ?? "default",
    custom: file === null ? null : customOf(system.unit, file, "system", system.inRun),
  };
}

/** The unit's effective ADR template, and its custom file's fields when it names one. */
export const adrTemplate = perUnit(read);
