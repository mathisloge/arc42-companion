/**
 * CR-VIEW-15 Block links the interfaces it handles (ADR 0023): each level-1 block that the
 * level-1 diagram joins to a port of the boundary links that port's chapter 3 interface in its
 * *Interfaces* field, by the fixed anchor or an alias. The direction of the edge does not
 * matter, and a table in the former form names no interface here.
 */
import { buildingBlocks, context, matchPorts } from "../../domain/index.js";
import { defineRule } from "../rule.js";

export default defineRule({
  id: "CR-VIEW-15",
  severity: "warning",
  title: "Block links the interfaces it handles",
  owner: "arc42-views",
  skipsOn: ["3", "5"],
  check({ unit, finding }) {
    const inside = buildingBlocks(unit);
    if (!inside?.boundary) return [];
    const { file, blocks, boundary, levelOneBlockAt } = inside;
    const { rowsAt } = matchPorts(boundary, context(unit)?.interfaces.present ?? []);
    const handled = boundary.ports.flatMap((port) => {
      const [row] = rowsAt(port);
      const by = new Set(port.joins.map(({ other }) => levelOneBlockAt(other)));
      return row === undefined ? [] : [{ port: port.key, named: row.interface, by }];
    });
    return blocks
      .filter(({ levelOne }) => levelOne)
      .flatMap(({ key, line, interfaceAnchors }) =>
        handled
          .filter(
            ({ named, by }) =>
              by.has(key) && !named.anchors.some((anchor) => interfaceAnchors.includes(anchor)),
          )
          .map(({ port, named }) =>
            finding(
              `the level-1 diagram joins "${key}" to the port "${port}", but its Interfaces field does not link "${named.shownName}"`,
              { file, line },
            ),
          ),
      );
  },
});
