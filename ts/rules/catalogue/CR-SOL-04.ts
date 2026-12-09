/**
 * CR-SOL-04 Shown ADR status equals the ADR's Status. After a *Details* link to an ADR, the
 * status word shown (read through the field normaliser, compared without case, a reason after
 * `:` not read; a first word that is no ADR status, such as prose, shows none) must be the
 * ADR's Status; none is shown for an `accepted` ADR. An ADR without
 * a Status field is not decided. On the chapter 9 page of a unit with an ADR folder, a status
 * word after a link to an ADR page must be that ADR's Status too; there the word is optional
 * for every status. Skipped while chapter 9 is Not yet written; the *Details* links also while
 * chapter 4 is, for the chapter 9 index does not read chapter 4.
 */
import { approaches, chapter, decisions } from "../../domain/index.js";
import { defineRule } from "../rule.js";

export default defineRule({
  id: "CR-SOL-04",
  severity: "error",
  title: "Shown ADR status equals the ADR's Status",
  owner: "arc42-decisions",
  skipsOn: ["9"],
  check({ unit, finding }) {
    const chapter9 = decisions(unit);
    const onIndex =
      chapter9 === null
        ? []
        : chapter9.index.flatMap(({ adr, line, shownStatus }) =>
            shownStatus === null || adr.status === null || shownStatus === adr.status
              ? []
              : [
                  finding(
                    `chapter 9 shows ${adr.id} as ${shownStatus}, but its Status is ${adr.status}`,
                    { file: chapter9.file, line },
                  ),
                ],
          );
    const found = chapter(unit, "4").skipped ? null : approaches(unit);
    if (found === null) return onIndex;
    const inApproaches = found.approaches.flatMap(({ id, details, detailLinks }) =>
      detailLinks.flatMap(({ adr, shownStatus }) => {
        const status = adr?.status ?? null;
        if (adr === null || status === null) return [];
        const wanted = status === "accepted" ? null : status;
        if (shownStatus === wanted) return [];
        const shown =
          shownStatus === null
            ? `shows no status after ${adr.id}`
            : `shows ${adr.id} as ${shownStatus}`;
        return [
          finding(`${id} ${shown}, but its Status is ${status}`, {
            file: found.file,
            line: details?.line ?? found.line,
          }),
        ];
      }),
    );
    return [...inApproaches, ...onIndex];
  },
});
