/**
 * The engine: the registered Check rules over every unit of a workspace, synchronously. It
 * decides which rules run on a unit (from `skipsOn` and the other fields a rule declares),
 * makes each Finding with its rule's severity and owner, applies `arc42:ignore` suppressions,
 * sorts the Findings and narrows them to `--unit` and `--owner`.
 */
import { openPoints, type OpenPoint } from "../domain/index.js";
import {
  catalogue,
  OWNER_OF_THE_PAGE,
  OWNING_SKILL,
  ruleById,
  SEVERITIES,
  type CheckRule,
  type Finding,
  type Owner,
  type RuleContext,
} from "../rules/index.js";
import type { DocumentationUnit, Workspace } from "../workspace/index.js";
import { ownedBy, ownerAt, ownerOfOpenPoint, OWNERS, type SkillOwner } from "./owner.js";
import { applySuppressions } from "./suppressions.js";

export { ownerName, type Finding, type Owner } from "../rules/index.js";
export { countByOwner, OWNERS, type SkillOwner } from "./owner.js";

/** The outcome of one run: the units checked and their unsuppressed Findings. */
export interface CheckResult {
  readonly units: readonly DocumentationUnit[];
  readonly findings: readonly Finding[];
  /** 1 on any unsuppressed error, otherwise 0. */
  readonly exitCode: 0 | 1;
}

/** The owner of a Finding of `rule` at `file:line`, as the catalogue's owner column says. */
function catalogueOwner(
  rule: CheckRule,
  unit: DocumentationUnit,
  file: string | null,
  line: number | null,
): Owner | null {
  if (rule.owner === null) return null;
  if (rule.owner === OWNER_OF_THE_PAGE || rule.owner === OWNING_SKILL) {
    return ownerAt(unit, file, line);
  }
  return { skill: rule.owner };
}

function contextFor(rule: CheckRule, unit: DocumentationUnit): RuleContext {
  return {
    unit,
    finding(message, where = {}) {
      const file = where.file ?? null;
      const line = where.line ?? null;
      return Object.freeze({
        rule: rule.id,
        severity: rule.severity,
        owner: where.owner ?? catalogueOwner(rule, unit, file, line),
        unit: unit.name,
        file,
        line,
        message,
      });
    },
  };
}

function order(finding: Finding): readonly [number, number] {
  return ruleById(finding.rule)?.order ?? [0, 0];
}

/** Severity, catalogue order, file, line. */
function compareFindings(a: Finding, b: Finding): number {
  const [familyA, numberA] = order(a);
  const [familyB, numberB] = order(b);
  const fileA = a.file ?? "";
  const fileB = b.file ?? "";
  return (
    SEVERITIES.indexOf(a.severity) - SEVERITIES.indexOf(b.severity) ||
    familyA - familyB ||
    numberA - numberB ||
    (fileA < fileB ? -1 : fileA > fileB ? 1 : 0) ||
    (a.line ?? 0) - (b.line ?? 0)
  );
}

function exitCodeOf(findings: readonly Finding[]): 0 | 1 {
  return findings.some((finding) => finding.severity === "error") ? 1 : 0;
}

/** What `--unit` and `--owner` report; an empty list narrows nothing. */
export interface Narrowing {
  /** Unit folders, relative to the working directory, as the report writes them. */
  readonly units: readonly string[];
  readonly owners: readonly SkillOwner[];
}

/** One Open point with the unit it sits in and its owner, the owner of its chapter. */
export interface OwnedOpenPoint {
  /** The unit folder, relative to the working directory. */
  readonly unit: string;
  readonly point: OpenPoint;
  readonly owner: Owner;
}

/** A check narrowed by `--unit` and `--owner`: every unit was still read and checked. */
export interface NarrowedCheck {
  /** The units named and every owner's Findings in them; its exit code over those Findings. */
  readonly inUnits: CheckResult;
  /** `inUnits` narrowed to the selected owners' Findings; its exit code is the run's. */
  readonly reported: CheckResult;
  /** The Open points of the units named, of the selected owners, as `narrowedOpenPoints`. */
  readonly openPoints: readonly OwnedOpenPoint[];
  /** The owners `--owner` selected, each once, in hand-off order; empty without `--owner`. */
  readonly selected: readonly SkillOwner[];
}

/**
 * Whether the narrowing reports what sits in `unit` and is owned by `owner`; an empty list
 * narrows nothing, and without `owner` only the unit counts.
 */
function reports({ units, owners }: Narrowing, unit: string, owner?: Owner | null): boolean {
  return (
    (units.length === 0 || units.includes(unit)) &&
    (owner === undefined ||
      owners.length === 0 ||
      owners.some((selected) => ownedBy(owner, selected)))
  );
}

/** The result narrowed to what is reported, with the exit code computed over its Findings. */
function narrow(result: CheckResult, narrowing: Narrowing): CheckResult {
  const findings = result.findings.filter((finding) =>
    reports(narrowing, finding.unit, finding.owner),
  );
  return Object.freeze({
    units: result.units.filter((unit) => reports(narrowing, unit.name)),
    findings: Object.freeze(findings),
    exitCode: exitCodeOf(findings),
  });
}

/**
 * The Open points of the workspace in unit, chapter-map and line order, each with its unit
 * and owner, narrowed as Findings are: to the units named and the selected owners.
 */
export function narrowedOpenPoints(workspace: Workspace, narrowing: Narrowing): OwnedOpenPoint[] {
  return workspace.units
    .flatMap((unit) =>
      openPoints(unit).map((point) => ({
        unit: unit.name,
        point,
        owner: ownerOfOpenPoint(point.chapter),
      })),
    )
    .filter(({ unit, owner }) => reports(narrowing, unit, owner));
}

/**
 * Run the check over every unit of the workspace and narrow it to what `--unit` and
 * `--owner` report; the rules that run only with `--code` only when `code` is set.
 */
export function narrowedCheck(
  workspace: Workspace,
  { code, narrowing }: { code: boolean; narrowing: Narrowing },
): NarrowedCheck {
  const inUnits = narrow(runCheck(workspace, { code }), { units: narrowing.units, owners: [] });
  return Object.freeze({
    inUnits,
    reported: narrow(inUnits, { units: [], owners: narrowing.owners }),
    openPoints: Object.freeze(narrowedOpenPoints(workspace, narrowing)),
    selected: OWNERS.filter((owner) => narrowing.owners.includes(owner)),
  });
}

/**
 * Run every registered Check rule over every unit of the workspace; the rules that run only
 * on demand with `--code` only when `code` is set.
 */
function runCheck(workspace: Workspace, options: { code: boolean }): CheckResult {
  const findings: Finding[] = [];
  const reported = new Set<string>(); // rules reported once per run, already reported
  const rules = catalogue.filter((rule) => options.code || rule.onlyWithCode !== true);
  for (const unit of workspace.units) {
    const raw = rules
      .filter(
        (rule) =>
          (unit.waitingForSetup === null || rule.runsBeforeSetup === true) &&
          !rule.skippedOn(unit) &&
          !(rule.oncePerRun === true && reported.has(rule.id)),
      )
      .flatMap((rule) => rule.check?.(contextFor(rule, unit)) ?? []);
    for (const finding of raw) {
      if (ruleById(finding.rule)?.oncePerRun === true) reported.add(finding.rule);
    }
    const report = (id: string, message: string, file?: string, line?: number): Finding => {
      const rule = ruleById(id);
      if (rule === undefined) throw new Error(`${id} is not registered`);
      return contextFor(rule, unit).finding(message, { file: file ?? null, line: line ?? null });
    };
    findings.push(...applySuppressions(unit, raw, report).toSorted(compareFindings));
  }
  return Object.freeze({
    units: workspace.units,
    findings: Object.freeze(findings),
    exitCode: exitCodeOf(findings),
  });
}
