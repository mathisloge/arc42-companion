/**
 * CR-STY-05 Deprecated D2 syntax.
 *
 * The table below is what D2 0.12.0 reports as deprecated (its `deprecated-config-key`,
 * `deprecated-shape-name`, `deprecated-constraint-name`, `deprecated-layout-shape` and
 * `deprecated-sequence-diagram` warnings). The spec names no list: it moves with the target D2
 * version (ADR 0008).
 */
import { diagrams, TARGET_D2_VERSION } from "../../domain/index.js";
import { defineRule, OWNER_OF_THE_PAGE } from "../rule.js";

/** The kind of syntax, the deprecated name, its replacement. */
const DEPRECATED = [
  ["config key", "theme-id", "theme"],
  ["config key", "dark-theme-id", "dark-theme"],
  ["shape", "sql_table", "sql-table"],
  ["shape", "stored_data", "stored-data"],
  ["shape", "sequence_diagram", "layout: sequence"],
  ["shape", "sequence-diagram", "layout: sequence"],
  ["shape", "hierarchy", "layout: hierarchical"],
  ["constraint", "primary_key", "primary-key"],
  ["constraint", "foreign_key", "foreign-key"],
] as const;

export default defineRule({
  id: "CR-STY-05",
  severity: "warning",
  title: "Deprecated D2 syntax",
  owner: OWNER_OF_THE_PAGE,
  check({ unit, finding }) {
    return diagrams(unit).d2.flatMap(({ diagram, configKeys, keywordValues }) => {
      const used = [
        ...configKeys.map(({ line, key }) => ({ line, kind: "config key", name: key })),
        ...keywordValues.map(({ line, keyword, value }) => ({ line, kind: keyword, name: value })),
      ];
      return DEPRECATED.flatMap(([kind, old, replacement]) =>
        used
          .filter((entry) => entry.kind === kind && entry.name === old)
          .map(({ line }) =>
            finding(
              `${kind} "${old}" is deprecated in D2 ${TARGET_D2_VERSION}; use "${replacement}"`,
              diagram.source.at(line),
            ),
          ),
      );
    });
  },
});
