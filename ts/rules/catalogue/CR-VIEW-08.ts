/**
 * CR-VIEW-08 *Code* path exists: a block's *Code* field names a path, relative to the root of
 * the repository that holds the unit, that git does not track as a file or folder. A value
 * with a space in it (an Open point, a sentence) names no path. Outside a git repository
 * the rule decides nothing.
 */
import { buildingBlocks, codeTree } from "../../domain/index.js";
import { defineRule } from "../rule.js";

export default defineRule({
  id: "CR-VIEW-08",
  severity: "warning",
  title: "Code path exists",
  owner: "arc42-views",
  skipsOn: ["5"],
  check({ unit, finding }) {
    const view = buildingBlocks(unit);
    const code = codeTree(unit);
    if (view === null || code === null) return [];
    return view.blocks.flatMap(({ anchor, code: written }) => {
      if (written === null) return [];
      const { path, line } = written;
      if (path === "" || /\s/u.test(path) || code.tracks(path)) return [];
      return [
        finding(`block "${anchor}" names the Code path ${path}, which git does not track`, {
          file: view.file,
          line,
        }),
      ];
    });
  },
});
