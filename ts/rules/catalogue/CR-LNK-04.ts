/**
 * CR-LNK-04 Visible subsystem listed at level 1. Reported from the subsystem the run sees:
 * its System documentation's chapter 5 has no level-1 entry linking to it. Skipped while
 * that chapter 5 is Not yet written or not in plugin form (CR-SET-07 and CR-SET-06 report
 * it), and not decided while the system is out of reach (CR-LNK-08 reports that). The
 * chapter it skips on is the System documentation's, decided here, not this unit's own, so
 * the rule declares no `skipsOn`. The finding sits at the up-link of the subsystem's own
 * chapter 5, else at its heading, else, without that chapter, where unit-wide findings sit.
 */
import { chapter, listsSubsystem, systemOf, upLink } from "../../domain/index.js";
import { defineRule } from "../rule.js";

export default defineRule({
  id: "CR-LNK-04",
  severity: "warning",
  title: "Visible subsystem listed in the system's level-1 list",
  owner: "arc42-setup",
  check({ unit, finding }) {
    const peer = systemOf(unit);
    if (peer === null) return [];
    if (chapter(peer, "5").availability !== "readable") return [];
    if (listsSubsystem(unit)) return [];
    const message =
      "the System documentation's chapter 5 has no level-1 entry linking to this subsystem";
    const own = unit.chapter("5");
    const at =
      own === null
        ? unit.location
        : { file: own.pageName, line: upLink(unit)?.line ?? own.heading.line };
    return [finding(message, at)];
  },
});
