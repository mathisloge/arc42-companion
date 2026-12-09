/**
 * CR-LNK-01 Cross-document links resolve. A target the check cannot reach is CR-LNK-08's,
 * and the up-link of a Subsystem documentation's chapter 5 is CR-LNK-03's; neither is
 * reported here.
 */
import { linkProblem, upLink } from "../../domain/index.js";
import { defineRule, OWNER_OF_THE_PAGE } from "../rule.js";

export default defineRule({
  id: "CR-LNK-01",
  severity: "error",
  title: "Cross-document links resolve",
  owner: OWNER_OF_THE_PAGE,
  check({ unit, finding }) {
    const skipped = upLink(unit);
    return unit.crossLinks.flatMap((link) => {
      const problem = link === skipped ? null : linkProblem(link);
      return problem === null
        ? []
        : [finding(`${link.text}: ${problem}`, { file: link.file, line: link.line })];
    });
  },
});
