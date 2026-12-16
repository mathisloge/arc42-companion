/**
 * CR-VIEW-02 Shared element has no home yet (ADR 0023). A `cp-` or `if-` anchor in a
 * Subsystem documentation's chapter 3 whose key has no home of the same kind in its reached
 * System documentation. A kind whose home chapter is written but not in plugin form is not
 * decided: its homes cannot be read.
 */
import { ENTRY, homes, ownElements, systemOf, type SharedKind } from "../../domain/index.js";
import { defineRule } from "../rule.js";

const PARTNER_KINDS: ReadonlySet<SharedKind> = new Set([ENTRY.partner, ENTRY.interface]);

export default defineRule({
  id: "CR-VIEW-02",
  severity: "warning",
  title: "Shared element has no home yet",
  owner: "arc42-views",
  skipsOn: ["3"],
  check({ unit, finding }) {
    const system = systemOf(unit);
    if (system === null) return [];
    const { byAnchor, undecided } = homes(system);
    return ownElements(unit)
      .filter(
        ({ chapter, kind, anchor }) =>
          chapter === "3" &&
          PARTNER_KINDS.has(kind) &&
          !undecided.has(kind) &&
          !byAnchor.has(anchor),
      )
      .map(({ anchor, file, line }) =>
        finding(
          `${anchor} has no home in the System documentation yet: adopt it in the system's chapter 3 through the from subsystems round of arc42-views, then link it here`,
          { file, line },
        ),
      );
  },
});
