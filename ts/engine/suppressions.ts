/**
 * Inline suppressions: `arc42:ignore <rule-id> <reason>` (check-rules.md section 4).
 *
 * On a page, a comment suppresses the findings of its rule in the section it sits in, from
 * the comment to the next heading of the same or a higher level. A finding on the section's
 * own heading counts as in scope too: no comment can sit between a heading and its section.
 * In an adopted D2 file, which has no sections, a comment covers the whole file. Errors are
 * never suppressed, and a comment needs a reason. Suppressed findings are reported through
 * CR-CHK-01, comments without effect through CR-CHK-02.
 */
import { ruleById, type Finding } from "../rules/index.js";
import {
  anchorAt,
  commentFiles,
  contains,
  sectionAt,
  type CommentFile,
  type DocumentationUnit,
} from "../workspace/index.js";

const IGNORE = /^arc42:ignore\b(.*)$/u;

interface IgnoreComment {
  line: number;
  rule: string;
  reason: string;
}

/** The file's `arc42:ignore` comments: one-line comments that start with the keyword. */
function ignoreComments(file: CommentFile): IgnoreComment[] {
  return file.comments.flatMap(({ text, line }) => {
    const match = text.includes("\n") ? null : IGNORE.exec(text);
    if (match === null) return [];
    const rest = (match[1] ?? "").trim();
    const space = rest.indexOf(" ");
    return space < 0
      ? [{ line, rule: rest, reason: "" }]
      : [{ line, rule: rest.slice(0, space), reason: rest.slice(space + 1).trim() }];
  });
}

/**
 * Whether `line` lies in the comment's scope: on a page its section from the comment on, or
 * the section's heading; in an adopted D2 file anywhere.
 */
function inScope({ page }: CommentFile, comment: IgnoreComment, line: number): boolean {
  if (page === null) return true;
  const section = sectionAt(page, comment.line);
  const onHeading = line === section.start && page.headings.some((h) => h.line === line);
  return contains(section, line) && (line >= comment.line || onHeading);
}

/** Why a comment has no effect, or null when it suppresses something. */
function noEffect(
  file: CommentFile,
  comment: IgnoreComment,
  matched: readonly Finding[],
): string | null {
  if (ruleById(comment.rule)?.severity === "error") {
    return `${comment.rule} is an error rule, and errors cannot be suppressed`;
  }
  if (comment.reason === "") return "it gives no reason";
  const scope = file.page === null ? "file" : "section";
  if (matched.length === 0) return `it matches no finding of its rule in its ${scope}`;
  return null;
}

/** Where a suppressed finding sits: its section's anchor on a page, else its line. */
function whereIn({ file, page }: CommentFile, line: number): string {
  const anchor = page === null ? null : anchorAt(page, line);
  return anchor === null ? `${file}:${line}` : `${file}#${anchor}`;
}

/** Findings are equal by value. */
function key(finding: Finding): string {
  const { rule, severity, owner, unit, file, line, message } = finding;
  return JSON.stringify([rule, severity, owner, unit, file, line, message]);
}

/**
 * Replace the unit's suppressed findings by CR-CHK-01, and add CR-CHK-02.
 * `report` makes a Finding of a CR-CHK rule in the unit.
 */
export function applySuppressions(
  unit: DocumentationUnit,
  findings: readonly Finding[],
  report: (rule: string, message: string, file?: string, line?: number) => Finding,
): Finding[] {
  const candidates = findings.filter((finding) => finding.severity !== "error");
  const suppressed = new Map<string, string>(); // finding → "where — reason"
  const reports: Finding[] = [];
  for (const file of commentFiles(unit)) {
    for (const comment of ignoreComments(file)) {
      const matched = candidates.filter(
        (finding) =>
          finding.file === file.file &&
          finding.rule === comment.rule &&
          finding.line !== null &&
          inScope(file, comment, finding.line),
      );
      const reason = noEffect(file, comment, matched);
      if (reason !== null) {
        const named = comment.rule === "" ? "(no rule id)" : comment.rule;
        reports.push(
          report(
            "CR-CHK-02",
            `arc42:ignore ${named} has no effect: ${reason}`,
            file.file,
            comment.line,
          ),
        );
        continue;
      }
      for (const finding of matched) {
        if (suppressed.has(key(finding))) continue;
        const where = whereIn(file, finding.line ?? 1);
        suppressed.set(key(finding), `${finding.rule} at ${where} — ${comment.reason}`);
      }
    }
  }
  if (suppressed.size > 0) {
    const listed = [...suppressed.values()].join("; ");
    reports.push(report("CR-CHK-01", `${suppressed.size} suppressed: ${listed}`));
  }
  return [...findings.filter((finding) => !suppressed.has(key(finding))), ...reports];
}
