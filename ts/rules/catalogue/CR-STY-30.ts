/**
 * CR-STY-30 Unknown `arc42-*` class (ADR 0025). The roles the entry stylesheet styles are
 * those of documentation-structure.md section 13; any other `arc42-` role in an AsciiDoc page
 * has no style. One Finding per role and line.
 */
import { ENTRY_KINDS, presentation } from "../../domain/index.js";
import { defineRule, OWNER_OF_THE_PAGE } from "../rule.js";

/** The block roles of the Entry kinds written as a block. */
const BLOCK_ROLES = ENTRY_KINDS.flatMap(({ role }) => (role === null ? [] : [role]));
// The same kinds as `TABLES` in `shared/companion/arc42-entries.js`: change both together.
const TABLE_KINDS = [
  "goal",
  "tradeoff",
  "subsystem-goal",
  "stakeholder",
  "system-stakeholder",
  "constraint",
  "partner",
  "interface",
  "node",
  "fitness-function",
  "term",
  "q42-tag",
];
const CHIP_FIELDS = ["status", "kind", "state", "headline", "priority"];
const KNOWN = new Set(
  [
    "entry",
    "fields",
    "fieldline",
    "table",
    "tag",
    ...BLOCK_ROLES,
    ...TABLE_KINDS,
    ...CHIP_FIELDS,
  ].map((name) => `arc42-${name}`),
);

export default defineRule({
  id: "CR-STY-30",
  severity: "info",
  title: "Unknown `arc42-*` class",
  owner: OWNER_OF_THE_PAGE,
  check({ unit, finding }) {
    return presentation(unit)
      .marks.filter((mark) => mark.format.presentationRoles)
      .flatMap(({ file, line, roles }) =>
        [...new Set(roles)]
          .filter((role) => role.startsWith("arc42-") && !KNOWN.has(role))
          .map((role) =>
            finding(`unknown role ${role}; the stylesheet has no style for it`, { file, line }),
          ),
      );
  },
});
