/**
 * The `check` report: text grouped unit → severity → rule for chat, or JSON for graders
 * and CI. Under every warning and info finding on a page or in an adopted D2 file, a ready-to-paste
 * `arc42:ignore` comment with the reason left for the user.
 */
import { createColors } from "picocolors";

import {
  countByOwner,
  ownerName,
  type CheckResult,
  type Finding,
  type NarrowedCheck,
  type OwnedOpenPoint,
} from "../engine/index.js";
import { commentIn } from "../workspace/index.js";

const MODE_NAMES: Readonly<Record<string, string>> = {
  "single-repo": "Single-repo documentation",
  system: "System documentation",
  subsystem: "Subsystem documentation",
};

/**
 * The `arc42:ignore` comment for a finding, in the comment form of its file (a page's, or
 * D2's in an adopted D2 file), or null: errors cannot be suppressed, a comment cannot sit
 * in any other file (the Setup record, a playbook), and the check's own CR-CHK findings
 * have none.
 */
function ignoreComment(result: CheckResult, finding: Finding): string | null {
  if (finding.severity === "error" || finding.file === null || finding.rule.startsWith("CR-CHK-")) {
    return null;
  }
  const unit = result.units.find(({ name }) => name === finding.unit);
  return unit === undefined ? null : commentIn(unit, finding.file, `arc42:ignore ${finding.rule}`);
}

/**
 * The Hand-off block: per owner with Findings or Open points in hand-off order, its counts
 * (a zero count left out); a report-only rule's Finding has no owner and is not counted.
 */
function handOff(result: CheckResult, openPoints: readonly OwnedOpenPoint[]): string[] {
  const units = new Set(result.units.map(({ name }) => name));
  const findingOwners = result.findings.map(({ owner }) => owner);
  const openOwners = openPoints.filter(({ unit }) => units.has(unit)).map(({ owner }) => owner);
  const findings = countByOwner(findingOwners);
  const open = countByOwner(openOwners);
  const owners = [...countByOwner([...findingOwners, ...openOwners]).keys()];
  if (owners.length === 0) return ["Next: nothing to hand off."];
  return [
    "Hand-off:",
    ...owners.map((owner) => {
      const counts = [
        [findings.get(owner) ?? 0, "finding"],
        [open.get(owner) ?? 0, "Open point"],
      ] as const;
      const parts = counts.filter(([count]) => count > 0).map(([n, noun]) => counted(n, noun));
      return `  ${owner}: ${parts.join(", ")}`;
    }),
  ];
}

/**
 * The report as text, ending with the Hand-off block; `colour` marks the severities (off when
 * the output is piped). It holds every owner's Findings of the units named, and their Open points.
 */
function renderText({ inUnits: result, openPoints }: NarrowedCheck, colour: boolean): string {
  const colours = createColors(colour);
  const severityColour = { error: colours.red, warning: colours.yellow, info: colours.cyan };
  const lines: string[] = [];
  for (const unit of result.units) {
    const mode = MODE_NAMES[unit.record.mode] ?? unit.record.mode;
    lines.push(unit.detected ? `${unit.name} (${mode}, detected)` : `${unit.name} (${mode})`);
    const own = result.findings.filter((finding) => finding.unit === unit.name);
    if (own.length === 0) lines.push("  no findings");
    let severity: string | null = null;
    for (const finding of own) {
      if (finding.severity !== severity) {
        severity = finding.severity;
        lines.push(`  ${severityColour[finding.severity](finding.severity)}`);
      }
      const where = finding.file === null ? null : `${finding.file}:${finding.line}`;
      const owner = finding.owner === null ? null : `→ ${ownerName(finding.owner)}`;
      const parts = [finding.rule, where, finding.message, owner].filter(Boolean);
      lines.push(`    ${parts.join("  ")}`);
      const comment = ignoreComment(result, finding);
      if (comment !== null) lines.push(`      ${comment}`);
    }
  }
  lines.push("", ...handOff(result, openPoints));
  return `${lines.join("\n")}\n`;
}

function counted(count: number, singular: string): string {
  return `${count} ${singular}${count === 1 ? "" : "s"}`;
}

/** `<owner> <n>, …` for each owner with Findings, in hand-off order; `none` when there is none. */
function ownerCounts(findings: readonly Finding[]): string {
  const counts = [...countByOwner(findings.map(({ owner }) => owner))];
  return counts.length === 0 ? "none" : counts.map(([owner, n]) => `${owner} ${n}`).join(", ");
}

function byFileAndLine(a: Finding, b: Finding): number {
  const fileA = a.file ?? "";
  const fileB = b.file ?? "";
  return (fileA < fileB ? -1 : fileA > fileB ? 1 : 0) || (a.line ?? 0) - (b.line ?? 0);
}

/**
 * The report of `check --owner` (check-rules.md section 3): per unit a header with the
 * selected owners' Findings and errors, their Findings grouped by file in line order, then the
 * other owners' Findings counted; a unit with none of its own is one line, never nothing.
 */
function renderOwnerText({ inUnits: result, reported, selected }: NarrowedCheck): string {
  const header = selected.join(", ");
  const isSelected = new Set(reported.findings);
  const lines: string[] = [];
  for (const unit of result.units) {
    const inUnit = result.findings.filter((finding) => finding.unit === unit.name);
    const own = inUnit.filter((finding) => isSelected.has(finding)).toSorted(byFileAndLine);
    const others = ownerCounts(inUnit.filter((finding) => !isSelected.has(finding)));
    if (own.length === 0) {
      lines.push(`${unit.name} · ${header}: no findings (other owners: ${others})`);
      continue;
    }
    const errors = own.filter((finding) => finding.severity === "error").length;
    lines.push(
      `${unit.name} · ${header}: ${counted(own.length, "finding")} (${counted(errors, "error")})`,
    );
    for (const finding of own) {
      const where = finding.file === null ? null : `${finding.file}:${finding.line}`;
      lines.push(`  ${[finding.rule, where, finding.message].filter(Boolean).join("  ")}`);
      const comment = ignoreComment(result, finding);
      if (comment !== null) lines.push(`    ${comment}`);
    }
    lines.push(`  Other owners: ${others}`);
  }
  return `${lines.join("\n")}\n`;
}

/** The report as JSON: the units named and the reported Findings. */
function renderJson({ reported: result }: NarrowedCheck): string {
  const document = {
    units: result.units.map((unit) => ({
      folder: unit.name,
      mode: unit.record.mode,
      site: unit.record.site.kind,
      detected: unit.detected,
    })),
    findings: result.findings.map((finding) => ({
      unit: finding.unit,
      rule: finding.rule,
      severity: finding.severity,
      owner: finding.owner === null ? null : ownerName(finding.owner),
      file: finding.file,
      line: finding.line,
      message: finding.message,
      ignore: ignoreComment(result, finding),
    })),
    exit_code: result.exitCode,
  };
  return `${JSON.stringify(document, null, 2)}\n`;
}

/**
 * The report of a narrowed check: JSON with `json`; with `--owner`, the owner report;
 * otherwise the text report ending with the Hand-off block, `colour` marking the severities.
 */
export function renderCheck(
  check: NarrowedCheck,
  { json, colour }: { json: boolean; colour: boolean },
): string {
  if (json) return renderJson(check);
  return check.selected.length > 0 ? renderOwnerText(check) : renderText(check, colour);
}
