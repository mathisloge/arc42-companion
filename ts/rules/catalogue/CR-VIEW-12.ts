/**
 * CR-VIEW-12 Diagram element without an Entry, or Entry without a shape. Per chapter 3, 5
 * and 7: a shape (not `subject`, not `boundary`) whose own key is no `cp-`, `bb-` or `node-`
 * anchor of the unit and no home link's key in that chapter; and a partner row, block entry
 * or node row whose key no diagram of its chapter shows. When 3.2 holds a technical context
 * diagram: a 3.2 row whose partner (that of the interface it links) it does not show, and a
 * shape of it whose key is a partner key of the interface table and has no 3.2 row. Once per
 * key. Every part but the first decides nothing for a chapter with a D2 diagram that D2.js did
 * not compile; 3.2 marked Not applicable is not compared.
 */
import {
  context,
  elementKeys,
  isScopeShape,
  ownKey,
  viewChapters,
  type DrawnDiagram,
} from "../../domain/index.js";
import { defineRule, type Finding, type RuleContext } from "../rule.js";

/** A finding with the key it names. */
interface Keyed {
  readonly key: string;
  readonly finding: Finding;
}

/** The first finding of each key. */
function oncePerKey(findings: readonly Keyed[]): Finding[] {
  const first = new Map<string, Finding>();
  for (const { key, finding } of findings) if (!first.has(key)) first.set(key, finding);
  return [...first.values()];
}

/** The shapes of the diagrams, each by its own key and its place. */
function shapesOf(drawn: readonly DrawnDiagram[]) {
  return drawn.flatMap(({ diagram, board }) =>
    board.shapes.map((shape) => ({
      ...shape,
      own: ownKey(shape.key),
      at: diagram.source.at(shape.line),
    })),
  );
}

/**
 * The 3.2 part: the technical context diagram against the 3.2 rows. Chapter 3's diagrams are
 * all compiled here; 3.2 without the diagram, or marked Not applicable, is not compared.
 */
function technicalFindings(
  { unit, finding }: RuleContext,
  drawn: readonly DrawnDiagram[],
): Keyed[] {
  const chapter = context(unit);
  const technical = chapter?.technical ?? null;
  if (chapter === null || technical === null || technical.notApplicable) return [];
  const diagram = drawn.filter((one) => one.diagram === technical.diagram?.diagram);
  if (diagram.length === 0) return [];
  const shapes = shapesOf(diagram);
  const shown = new Set(shapes.map(({ own }) => own));
  const rows = new Set(
    technical.rows.flatMap(({ partnerKey: key }) => (key === null ? [] : [key])),
  );
  const partners = new Set(
    chapter.interfaces.rows.flatMap(({ partner: { key } }) => (key === null ? [] : [key])),
  );
  const withoutRow = shapes
    .filter(({ own }) => partners.has(own) && !rows.has(own))
    .map(({ own, at }) => ({
      key: own,
      finding: finding(
        `shape "${own}" of the technical context diagram has no 3.2 row: no row is for an interface of this partner`,
        at,
      ),
    }));
  const withoutShape = technical.rows.flatMap(({ partnerKey: key, line }) =>
    key === null || shown.has(key)
      ? []
      : [
          {
            key,
            finding: finding(
              `3.2 row "${key}" has no shape: the technical context diagram does not show the key "${key}"`,
              { file: chapter.file, line },
            ),
          },
        ],
  );
  return [...withoutRow, ...withoutShape];
}

export default defineRule({
  id: "CR-VIEW-12",
  severity: "info",
  title: "Diagram element without an Entry, or Entry without a shape",
  owner: "arc42-views",
  check(rule) {
    const { unit, finding } = rule;
    const known = elementKeys(unit);
    const findings = viewChapters(unit).flatMap((chapter): Keyed[] => {
      const { key, file, entries, homeLinkKeys, drawn, allDrawn } = chapter;
      const shapes = shapesOf(drawn);
      const withoutEntry = shapes
        .filter(
          (shape) => !isScopeShape(shape) && !known.has(shape.own) && !homeLinkKeys.has(shape.own),
        )
        .map(({ own, at }) => ({
          key: own,
          finding: finding(
            `shape "${own}" has no Entry: no cp-, bb- or node- anchor of the unit and no home link in chapter ${key} has its key`,
            at,
          ),
        }));
      if (!allDrawn) return withoutEntry;
      const shown = new Set(shapes.map(({ own }) => own));
      const withoutShape = entries
        .filter((entry) => !shown.has(entry.key))
        .map(({ anchor, key: entryKey, line }) => ({
          key: entryKey,
          finding: finding(
            `Entry "${anchor}" has no shape: no diagram of chapter ${key} shows the key "${entryKey}"`,
            { file, line },
          ),
        }));
      const technical = key === "3" ? technicalFindings(rule, drawn) : [];
      return [...withoutEntry, ...withoutShape, ...technical];
    });
    return oncePerKey(findings);
  },
});
