/**
 * `todos`: the Open points of every unit under the working directory, in unit, chapter-map
 * and line order (an Open point outside every chapter-map section last, with an empty chapter).
 * Read-only, and it fetches nothing. Text output is one tab-separated line per
 * Open point (`file:line` relative to the working directory, chapter key, `marker` or
 * `field`, text); `--json` gives an object whose `open_points` hold one object per Open
 * point, its `file` relative to the unit folder as in `check --json`. Exit 0 whether or not
 * Open points exist; CR-BP-09 counts the same list.
 */
import path from "node:path";

import { narrowedOpenPoints, type SkillOwner } from "../engine/index.js";
import { selected, unitsFor, writeJson, type Io } from "./io.js";

/**
 * `todos [--json] [--unit <folder>]… [--owner <skill>]…`; the filters narrow the list as for
 * `check`, an Open point's owner being the owner of its chapter.
 */
export async function todos(
  options: { json: boolean; units: readonly string[]; owners: readonly SkillOwner[] },
  io: Io,
): Promise<number> {
  const units = await selected(unitsFor(io), options.units, io);
  const listed = narrowedOpenPoints(units, options.owners).map(({ unit, point }) => ({
    unit,
    ...point,
  }));
  if (options.json) {
    writeJson(io, { open_points: listed });
  } else {
    for (const point of listed) {
      const file = path.posix.join(point.unit, point.file);
      io.stdout.write(
        `${[`${file}:${point.line}`, point.chapter, point.kind, point.text].join("\t")}\n`,
      );
    }
  }
  return 0;
}
