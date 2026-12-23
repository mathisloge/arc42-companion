/**
 * Where the facts of a System documentation are read from. Quality goals (ADR 0002), the
 * Writing guide, own Q42 tags and other system-wide facts (ADR 0009) live in the System
 * documentation only; a Subsystem documentation reads them there once its system pointer
 * is reached (check-rules.md section 2). While it is not, CR-LNK-02 or CR-LNK-08 reports
 * that, and nothing that needs the system is decided. No other reader reads the pointer.
 */
import type { DocumentationUnit, Location } from "../workspace/index.js";

/** A Subsystem documentation's reached System documentation. */
export interface ReachedSystem {
  readonly unit: DocumentationUnit;
  /** Whether the System documentation is a unit of this run, which the check reports on itself. */
  readonly inRun: boolean;
  /** The links on the System documentation's pages that lead to the subsystem. */
  readonly linkedBy: readonly Location[];
}

/** A Subsystem documentation's reached System documentation; null for any other unit, or while it is not reached. */
export function reachedSystemOf(unit: DocumentationUnit): ReachedSystem | null {
  if (unit.record.mode !== "subsystem") return null;
  const reach = unit.system?.reach;
  return reach?.state === "reached"
    ? { unit: reach.unit, inRun: reach.inRun, linkedBy: reach.linkedBy }
    : null;
}

/** A Subsystem documentation's System documentation; null for any other unit, or while it is not reached. */
export function systemOf(unit: DocumentationUnit): DocumentationUnit | null {
  return reachedSystemOf(unit)?.unit ?? null;
}

/**
 * The unit that holds the system-wide facts for this unit: the unit itself, unless it is a
 * Subsystem documentation, then its System documentation; null while that is not reached.
 */
export function holderOf(unit: DocumentationUnit): DocumentationUnit | null {
  return unit.record.mode === "subsystem" ? systemOf(unit) : unit;
}
