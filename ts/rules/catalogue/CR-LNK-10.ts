/**
 * CR-LNK-10 Work items are links or known short references. Each comma-separated entry of
 * an ADR's or a Risk item's Work items field is a link to an absolute http or https URL, or
 * a short reference whose prefix the unit's effective trackers map names; the longest prefix
 * wins. The ADRs are skipped while chapter 9 is Not yet written, the Risk items while
 * chapter 11 is. The check never calls a tracker. A subsystem's prefix that only its
 * unreached System documentation could name is not decided (CR-LNK-08).
 */
import { chapter, decisions, risks, workItems } from "../../domain/index.js";
import { defineRule, OWNER_OF_THE_PAGE, type Finding, type RuleContext } from "../rule.js";

interface Entry {
  readonly id: string;
  /** The page the entry sits on. */
  readonly file: string;
  readonly workItems: Parameters<typeof workItems>[1] | null;
}

function unknownEntries({ unit, finding }: RuleContext, entries: readonly Entry[]): Finding[] {
  return entries.flatMap(({ id, file, workItems: field }) =>
    field === null
      ? []
      : workItems(unit, field)
          .filter(({ verdict }) => verdict === "unknown")
          .map(({ text }) =>
            finding(
              `${id} Work items entry ${text} is neither a link nor a short reference with a prefix in trackers`,
              { file, line: field.line },
            ),
          ),
  );
}

export default defineRule({
  id: "CR-LNK-10",
  severity: "error",
  title: "Work items are links or known short references",
  owner: OWNER_OF_THE_PAGE,
  check(context) {
    const { unit } = context;
    const adrs = chapter(unit, "9").skipped ? null : decisions(unit);
    const items = chapter(unit, "11").skipped ? null : risks(unit);
    return [
      ...(adrs === null ? [] : unknownEntries(context, adrs.adrs)),
      ...(items === null
        ? []
        : unknownEntries(
            context,
            items.items.map(({ id, fields }) => ({
              id,
              file: items.file,
              workItems: fields.workItems ?? null,
            })),
          )),
    ];
  },
});
