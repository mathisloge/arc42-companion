/**
 * CR-VIEW-09 Refined block has *Why refined*: a block entry followed by entries one heading
 * level deeper needs a non-empty *Why refined* field.
 */
import { buildingBlocks } from "../../domain/index.js";
import { defineRule } from "../rule.js";

export default defineRule({
  id: "CR-VIEW-09",
  severity: "warning",
  title: "Refined block has Why refined",
  owner: "arc42-views",
  skipsOn: ["5"],
  check({ unit, finding }) {
    const view = buildingBlocks(unit);
    if (view === null) return [];
    return view.blocks
      .filter(({ refined, fields }) => refined && (fields.whyRefined?.text ?? "") === "")
      .map(({ anchor, line }) =>
        finding(`block "${anchor}" is refined but has no Why refined`, { file: view.file, line }),
      );
  },
});
