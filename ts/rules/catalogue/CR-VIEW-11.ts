/**
 * CR-VIEW-11 Top-level folder mapped to no block: runs only with `check --code`. A top-level
 * folder of the repository that holds the unit, with tracked files, that no block's *Code*
 * path equals, lies inside or contains. Dot folders, the folders of units and the non-source
 * folders below are not listed. Skipped while no block of the unit has a *Code* field;
 * outside a git repository it decides nothing.
 */
import { buildingBlocks, codePath, codeTree } from "../../domain/index.js";
import { defineRule } from "../rule.js";

/** Top-level folders that hold no source code of a block (check-rules.md, CR-VIEW-11). */
const NON_SOURCE_FOLDERS = new Set([
  "docs",
  "doc",
  "test",
  "tests",
  "scripts",
  "build",
  "dist",
  "vendor",
  "third_party",
  "node_modules",
]);

export default defineRule({
  id: "CR-VIEW-11",
  severity: "info",
  title: "Top-level folder mapped to no block",
  owner: "arc42-views",
  skipsOn: ["5"],
  onlyWithCode: true,
  check({ unit, finding }) {
    const view = buildingBlocks(unit);
    const code = codeTree(unit);
    if (view === null || code === null) return [];
    const paths = view.blocks.flatMap(({ code: written }) =>
      written === null ? [] : [codePath(written.path)],
    );
    if (paths.length === 0) return [];
    const covered = (folder: string): boolean =>
      paths.some(
        (path) =>
          path === "" ||
          path === folder ||
          path.startsWith(`${folder}/`) ||
          folder.startsWith(`${path}/`),
      );
    const unmapped = code.topLevelFolders.filter(
      (folder) =>
        !folder.startsWith(".") &&
        !NON_SOURCE_FOLDERS.has(folder) &&
        !code.unitFolders.has(folder) &&
        !covered(folder),
    );
    if (unmapped.length === 0) return [];
    const listed = unmapped.map((folder) => `${folder}/`).join(", ");
    return [
      finding(`top-level folders that no block's Code path covers: ${listed}`, {
        file: view.file,
        line: view.line,
      }),
    ];
  },
});
