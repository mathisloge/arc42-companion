/**
 * Chapter 6 of a unit as the CR-VIEW rules read it: its runtime scenarios with their
 * *Why kept* field and the actors of their sequence diagrams (documentation-structure.md
 * section 12, chapter 6 runtime scenario).
 *
 * A **runtime scenario** is a heading of chapter 6 whose text opens with `RS-<n>` or that
 * carries an `rs-<n>` anchor. It reaches down to the next heading of its own level or above;
 * its fields sit between its heading and the next heading, and its diagrams anywhere in its
 * reach. An **actor** is a shape D2 places as an actor of a sequence diagram, by its own key.
 */
import type { DocumentationUnit } from "../workspace/index.js";
import { readableChapter } from "./chapters.js";
import { diagrams } from "./diagrams.js";
import { ENTRY, idOf } from "../entries/index.js";
import { formFields, RUNTIME_FIELDS } from "./forms.js";
import { perUnit } from "./memo.js";
import { headingsBelow, type Field } from "./readers.js";
import { context, ownKey } from "./views.js";

const ACTOR_ANCHOR = /^(?:cp|bb)-(.+)$/u;

/** An actor of a scenario's sequence diagram. */
interface Actor {
  /** Its own key. */
  readonly key: string;
  /** The page of its diagram, relative to the unit folder. */
  readonly file: string;
  readonly line: number;
}

/** A runtime scenario of chapter 6. */
interface RuntimeScenario {
  /** `RS-<n>` as its heading writes it, or from its anchor. */
  readonly id: string;
  /** The line of its heading. */
  readonly line: number;
  readonly whyKept: Field | null;
  /** The actors of the compiled sequence diagrams in its reach, in source order. */
  readonly actors: readonly Actor[];
}

/** Chapter 6 of a unit. */
interface RuntimeView {
  /** The page holding chapter 6, relative to the unit folder. */
  readonly file: string;
  readonly scenarios: readonly RuntimeScenario[];
  /** The keys an actor may have: of the unit's `cp-` and `bb-` anchors, on every page, and of the context diagram's shapes. */
  readonly knownKeys: ReadonlySet<string>;
}

/** The scenario id a heading names; null when it is no runtime scenario. */
function scenarioId(text: string, anchors: readonly string[]): string | null {
  const written = ENTRY.runtime.id.title.exec(text.trim())?.[1];
  if (written !== undefined) return idOf(ENTRY.runtime.id, written);
  for (const anchor of anchors) {
    const digits = ENTRY.runtime.id.anchor.exec(anchor)?.[1];
    if (digits !== undefined) return idOf(ENTRY.runtime.id, digits);
  }
  return null;
}

/** Chapter 6 of the unit, written and in plugin form; null otherwise. */
export const runtimeScenarios = perUnit((unit: DocumentationUnit): RuntimeView | null => {
  const located = readableChapter(unit, "6");
  if (located === null) return null;
  const { page, section, pageName } = located;
  const headings = headingsBelow(located);
  const drawn = diagrams(unit).drawn.filter(
    ({ chapter: key, diagram }) => key === "6" && diagram.page === pageName,
  );
  const scenarios = headings.flatMap((heading, index): RuntimeScenario[] => {
    const id = scenarioId(heading.text, heading.anchors);
    if (id === null) return [];
    const later = headings.slice(index + 1);
    const next = later[0]?.line ?? section.end;
    const end = later.find(({ level }) => level <= heading.level)?.line ?? section.end;
    const { whyKept } = formFields(page, heading.line, next, RUNTIME_FIELDS, unit.labels);
    const actors = drawn
      .filter(({ diagram }) => diagram.line > heading.line && diagram.line < end)
      .flatMap(({ diagram, board }) =>
        board.shapes
          .filter(({ role }) => role === "actor")
          .map(({ key, line }) => ({ key: ownKey(key), ...diagram.source.at(line) })),
      );
    return [{ id, line: heading.line, whyKept: whyKept ?? null, actors }];
  });
  const anchored = [...unit.pages.values()].flatMap(({ anchors }) =>
    anchors.flatMap(({ id }) => ACTOR_ANCHOR.exec(id)?.[1] ?? []),
  );
  const shown = (context(unit)?.diagram?.board.shapes ?? []).map(({ key }) => ownKey(key));
  return { file: pageName, scenarios, knownKeys: new Set([...anchored, ...shown]) };
});
