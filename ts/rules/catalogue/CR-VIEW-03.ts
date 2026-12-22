/**
 * CR-VIEW-03 Partner edges agree between chapters 3 and 5. For each partner of chapter 3
 * that the level-1 diagram shows, and each direction: an edge between a level-1 block and
 * the partner needs an edge between the subject and the partner in the context diagram, and
 * the other way round. A two-way edge counts for both directions, an undirected edge for
 * neither; an edge into a shape nested in the subject is an edge to the subject. Nothing is
 * decided without one subject in the context diagram.
 */
import { arrowsOf, buildingBlocks, context, ownKey } from "../../domain/index.js";
import { defineRule } from "../rule.js";

export default defineRule({
  id: "CR-VIEW-03",
  severity: "warning",
  title: "Partner edges agree between chapters 3 and 5",
  owner: "arc42-views",
  skipsOn: ["3", "5"],
  check({ unit, finding }) {
    const outside = context(unit);
    const inside = buildingBlocks(unit);
    const contextDiagram = outside?.diagram ?? null;
    const subject = outside?.subject ?? null;
    const levelOne = inside?.levelOneDiagram ?? null;
    if (outside === null || inside === null || subject === null || levelOne === null) return [];
    if (contextDiagram === null) return [];
    const blocks = new Set(inside.blocks.filter(({ levelOne: one }) => one).map(({ key }) => key));
    const levelOneArrows = arrowsOf(levelOne.board);
    const shown = new Set(levelOne.board.shapes.map(({ key }) => ownKey(key)));
    const partners = new Set(
      outside.interfaces.rows.flatMap(({ partner: { key } }) =>
        key !== null && shown.has(key) ? [key] : [],
      ),
    );
    return [...partners].flatMap((partner) =>
      [true, false].flatMap((inbound) => {
        const inContext = subject.arrow(partner, inbound);
        const inLevelOne = levelOneArrows.find(({ from, to }) =>
          inbound ? from === partner && blocks.has(to) : blocks.has(from) && to === partner,
        );
        const [from, to] = inbound ? [partner, subject.name] : [subject.name, partner];
        if (inLevelOne !== undefined && inContext === null) {
          const block = inbound ? inLevelOne.to : inLevelOne.from;
          const [shownFrom, shownTo] = inbound ? [partner, block] : [block, partner];
          return [
            finding(
              `the level-1 diagram has an edge from "${shownFrom}" to "${shownTo}", but the context diagram has none from "${from}" to "${to}"`,
              levelOne.diagram.source.at(inLevelOne.line),
            ),
          ];
        }
        if (inContext !== null && inLevelOne === undefined) {
          const wanted = inbound
            ? `from "${partner}" to a level-1 block`
            : `from a level-1 block to "${partner}"`;
          return [
            finding(
              `the context diagram has an edge from "${from}" to "${to}", but the level-1 diagram has none ${wanted}`,
              contextDiagram.diagram.source.at(inContext.line),
            ),
          ];
        }
        return [];
      }),
    );
  },
});
