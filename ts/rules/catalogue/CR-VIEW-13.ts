/**
 * CR-VIEW-13 Block without a Responsibility: a chapter 5 block entry with no non-empty
 * *Responsibility* field. An entry `arc42-setup` wrote on attach is reported too (ADR 0013).
 */
import { buildingBlocks } from "../../domain/index.js";
import { defineRule } from "../rule.js";

export default defineRule({
  id: "CR-VIEW-13",
  severity: "info",
  title: "Block without a Responsibility",
  owner: "arc42-views",
  skipsOn: ["5"],
  check({ unit, finding }) {
    const view = buildingBlocks(unit);
    if (view === null) return [];
    return view.blocks
      .filter(({ fields }) => (fields.responsibility?.text ?? "") === "")
      .map(({ anchor, line }) =>
        finding(`block "${anchor}" has no Responsibility`, { file: view.file, line }),
      );
  },
});
