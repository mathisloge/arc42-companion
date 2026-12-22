/**
 * The interface names the edges of the View chapters give after `via`
 * (conventions-and-diagrams.md section 5, *Interface edges without a port*), each with whether
 * the unit knows it: whether an Interface cell of chapter 3 or of chapter 5's *Interfaces*
 * tables holds that name. In an edge label `via` stands for nothing else.
 */
import type { DocumentationUnit } from "../workspace/index.js";
import type { BoardEdge } from "../diagrams/index.js";
import { buildingBlocks } from "./building-blocks.js";
import { chapter } from "./chapters.js";
import { diagrams } from "./diagrams.js";
import { perUnit } from "./memo.js";
import { homeLinks } from "./shared-elements.js";
import { interfaceAfterVia } from "./text.js";
import { context, VIEW_CHAPTERS } from "./views.js";

/** An edge, or a message of a sequence diagram, whose label holds the word `via`. */
interface InterfaceMention {
  readonly edge: BoardEdge;
  /** The text after the last `via`, without the technology; empty when there is none. */
  readonly name: string;
  /** Whether an Interface cell holds the name; null when a home link without a text names one out of reach. */
  readonly known: boolean | null;
  /** The page of its diagram, relative to the unit folder. */
  readonly file: string;
  readonly line: number;
}

/** What an Interface cell holds when the partner has no named interface. */
const NO_INTERFACE = "—";

/** The interface names in the edge labels of the unit's readable View chapters, in page order. */
export const interfaceMentions = perUnit((unit: DocumentationUnit): readonly InterfaceMention[] => {
  const cells = [
    ...(context(unit)?.interfaces.rows ?? []),
    ...(buildingBlocks(unit)?.interfaces.rows ?? []),
  ].map((row) => row.interface);
  const written = cells.map((cell): string | null => {
    if (cell.text !== "" || cell.by !== "home-link") return cell.text;
    // A home link without a text of its own shows the home name.
    return homeLinks(unit).find(({ anchor }) => anchor === cell.anchor)?.home.name ?? null;
  });
  const names = new Set(written.filter((name) => name !== NO_INTERFACE));
  const isKnown = (name: string): boolean | null => {
    if (name === "") return false;
    return names.has(name) || (names.has(null) ? null : false);
  };
  return diagrams(unit).drawn.flatMap(({ chapter: key, diagram, edges }) =>
    key === null || !VIEW_CHAPTERS.includes(key) || chapter(unit, key).skipped
      ? []
      : edges.flatMap(({ edge, description }): InterfaceMention[] => {
          const name = interfaceAfterVia(description);
          return name === null
            ? []
            : [
                {
                  edge,
                  name,
                  known: isKnown(name),
                  ...diagram.source.at(edge.line),
                },
              ];
        }),
  );
});
