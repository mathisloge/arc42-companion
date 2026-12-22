/**
 * CR-VIEW-01 Shared element matches its home (ADR 0023). In a Subsystem documentation whose
 * System documentation is reached: a home link in a View chapter whose text is not the home
 * name; a shape or a port of the same chapter, keyed by such a link's home, whose label is not
 * the home name; an interface row that names the other side in Started by than its home does; a
 * `cp-`, `if-` or `node-` anchor whose key has a home of the same kind; and a title
 * that differs from the label of the subsystem's level-1 entry. A link without text, a home
 * interface in the former form, and a unit without a title are not compared.
 */
import {
  homeLinks,
  homes,
  levelOneEntry,
  ownElements,
  sharedName,
  sharedShapes,
  ENTRY,
  starterMismatches,
  type SharedKind,
  systemOf,
} from "../../domain/index.js";
import { defineRule } from "../rule.js";

/** The kinds a Subsystem documentation never defines again once they have a home. */
const HOMED_KINDS: ReadonlySet<SharedKind> = new Set([ENTRY.partner, ENTRY.interface, ENTRY.node]);

export default defineRule({
  id: "CR-VIEW-01",
  severity: "error",
  title: "Shared element matches its home",
  owner: "arc42-views",
  check({ unit, finding }) {
    const system = systemOf(unit);
    if (system === null) return [];
    const links = homeLinks(unit).flatMap(({ file, line, anchor, text, home }) =>
      text === null || text === home.name
        ? []
        : [
            finding(`link text "${text}" differs from the home name "${home.name}" of ${anchor}`, {
              file,
              line,
            }),
          ],
    );
    const shapes = sharedShapes(unit).flatMap(({ element, key, label, file, line, home }) =>
      label === home.name
        ? []
        : [
            finding(
              `${element} "${key}" is labelled "${label}"; its home ${home.anchor} is named "${home.name}"`,
              { file, line },
            ),
          ],
    );
    const starters = starterMismatches(unit).map(({ file, line, startedBy, home, homeStartedBy }) =>
      finding(
        `row "${home.name}" is started by "${startedBy}"; its home ${home.anchor} in the System documentation (${home.file}:${home.line}) is started by "${homeStartedBy}"`,
        { file, line },
      ),
    );
    const { byAnchor } = homes(system);
    const copies = ownElements(unit).flatMap(({ anchor, kind, file, line }) => {
      const home = byAnchor.get(anchor);
      return !HOMED_KINDS.has(kind) || home === undefined
        ? []
        : [
            finding(
              `anchor ${anchor} defines a Shared element again; its home is in the System documentation (${home.file}:${home.line}): link it instead`,
              { file, line },
            ),
          ];
    });
    const entry = levelOneEntry(unit);
    const title = unit.title === null ? null : sharedName(unit.title.text);
    const titled =
      entry === null || unit.title === null || title === entry.name
        ? []
        : [
            finding(
              `the subsystem's title "${title}" differs from its level-1 entry "${entry.name}" in the System documentation (${entry.file}:${entry.line})`,
              { file: unit.title.file, line: unit.title.line },
            ),
          ];
    return [...titled, ...links, ...shapes, ...starters, ...copies];
  },
});
