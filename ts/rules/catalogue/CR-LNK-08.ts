/**
 * CR-LNK-08 Cross-document target unverified. Every target the check could not reach by
 * any step of the resolution order is reported once per unit, at the first place that
 * needs it, and never counted as passed.
 */
import { defineRule, OWNER_OF_THE_PAGE } from "../rule.js";

export default defineRule({
  id: "CR-LNK-08",
  severity: "info",
  title: "Cross-document target unverified",
  owner: OWNER_OF_THE_PAGE,
  check({ unit, finding }) {
    const needed = unit.crossLinks.flatMap(({ reach, file, line }) =>
      reach.state === "unverified" ? [{ reach, file, line }] : [],
    );
    const system = unit.system;
    if (system?.reach.state === "unverified") {
      needed.push({ reach: system.reach, file: system.file, line: system.line });
    }
    const reported = new Set<string>();
    return needed.flatMap(({ reach, file, line }) => {
      if (reported.has(reach.target)) return [];
      reported.add(reach.target);
      return [finding(`unverified: ${reach.target} (${reach.reason})`, { file, line })];
    });
  },
});
