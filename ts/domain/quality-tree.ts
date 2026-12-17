/**
 * The quality tree of a unit's chapter 10, as the D2 `arc42-companion tree` prints it and
 * CR-QS-06 compares 10.1 with (skill-arc42-quality-scenarios.md section 5).
 *
 * Shape: goal, then Q42 tag, then scenario. A scenario sits under its goal and its first Q42
 * tag, the other tags in an "also #tag" line; a scenario without a tag sits directly under
 * its goal. Goals come by rank, then the further goals by id; scenarios by id; a goal without
 * a scenario shows a "no scenario" node. Withdrawn goals and scenarios are left out. A
 * scenario's label holds its id and full title, wrapped. Only classes of the unit's diagram
 * style are used (the default style where the unit has none), and a class the style lacks is
 * left out, so the tree never breaks CR-STY-01.
 *
 * The D2 is written the way `d2 fmt` writes it, so running `d2` over the page after
 * `tree --write` changes nothing. The tool draws no subsystem nodes: the System documentation
 * does not read its subsystems (check-rules.md section 2). The `arc42-quality-scenarios` skill
 * writes them into 10.1, and the tree keeps the ones 10.1 holds, as written, at the end of the
 * container of their goal in name order; one under a goal the tree no longer draws is dropped.
 * Both `tree` and CR-QS-06 read the tree this way, so a tree that differs from the tool's
 * output only in its subsystem nodes is not stale.
 */
import { openingLines } from "../diagrams/index.js";
import { plainText } from "../document/index.js";
import type { Labels } from "../labels/index.js";
import { anchorOfId, ENTRY } from "../entries/index.js";
import type { DocumentationUnit } from "../workspace/index.js";
import { perUnit } from "./memo.js";
import { qualityGoals } from "./quality-goals.js";
import { scenarios, type Scenario, type TreeBlock } from "./scenarios.js";
import type { SubsystemNode } from "./subsystem-nodes.js";
import { firstDifference } from "./text.js";

/** The longest line of a scenario's label, in characters; a longer word stands alone. */
const WIDTH = 32;
const MOST_COLUMNS = 3;

/** The quality tree, and what 10.1 holds of it. */
export interface QualityTree {
  /** The D2 source `arc42-companion tree` prints, one element per line. */
  readonly lines: readonly string[];
  /** 10.1 as the page holds it; null when the unit has no 10.1 section. */
  readonly block: TreeBlock | null;
  /**
   * Where the D2 source of 10.1 first differs from `lines`: the file and line it is written at
   * (the page, or the file a `d2::` macro names) and the line of the source; null when they
   * are equal or 10.1 holds no tree.
   */
  readonly staleAt: {
    readonly file: string;
    readonly line: number;
    readonly sourceLine: number;
  } | null;
}

/** A node of the tree: a D2 element with the class it asks of the style. */
interface Element {
  readonly key: string;
  /** The lines of its label. */
  readonly label: readonly string[];
  readonly kind: "boundary" | "block";
  readonly columns: number | null;
  readonly children: readonly (Element | Kept)[];
}

/** A subsystem node of the existing tree, taken over as written. */
interface Kept {
  /** Its lines, the first without indentation. */
  readonly kept: readonly string[];
}

/** A goal as the tree draws it. */
interface TreeGoal {
  /** As written, for example `QG-01`. */
  readonly id: string;
  readonly number: number;
  readonly label: string;
}

/** Greedy line breaks at spaces; a word longer than `width` stays whole on its own line. */
function wrap(text: string, width: number): string[] {
  const lines: string[] = [];
  let current = "";
  for (const word of text.split(/\s+/u).filter((each) => each !== "")) {
    if (current === "") current = word;
    else if (current.length + 1 + word.length <= width) current += ` ${word}`;
    else {
      lines.push(current);
      current = word;
    }
  }
  return current === "" ? lines : [...lines, current];
}

/** A line of a D2 string with what D2 reads specially escaped: `\`, `"` and `${`. */
function escapeD2(line: string): string {
  return line
    .replace(/\\/gu, String.raw`\\`)
    .replace(/"/gu, String.raw`\"`)
    .replace(/\$\{/gu, "\\${");
}

/** A D2 string of the lines: quoted, with `\n` between them. */
function quoted(lines: readonly string[]): string {
  return `"${lines.map(escapeD2).join(String.raw`\n`)}"`;
}

/** An element as D2 lines, `depth` levels in; one with nothing inside it is one line. */
function render(element: Element, depth: number, classes: ReadonlyMap<string, number>): string[] {
  const pad = "  ".repeat(depth);
  const inner = [
    ...(classes.has(element.kind) ? [`${pad}  class: ${element.kind}`] : []),
    ...(element.columns === null ? [] : [`${pad}  grid-columns: ${element.columns}`]),
    ...element.children.flatMap((child) =>
      "kept" in child
        ? child.kept.map((line) => `${pad}  ${line}`)
        : render(child, depth + 1, classes),
    ),
  ];
  const head = `${pad}${element.key}: ${quoted(element.label)}`;
  return inner.length === 0 ? [head] : [`${head} {`, ...inner, `${pad}}`];
}

/** The ranked goals by rank and the further goals that stand by id, each goal once. */
function goalsOf(unit: DocumentationUnit): TreeGoal[] {
  const { ranked, chapter10 } = qualityGoals(unit);
  const further = unit.labels.text("quality-goals.further-goal");
  const byRank = ranked.toSorted(
    (a, b) => (a.rank ?? Infinity) - (b.rank ?? Infinity) || a.number - b.number,
  );
  const byId = (chapter10?.goals ?? [])
    .filter((goal) => !goal.withdrawn)
    .toSorted((a, b) => a.number - b.number);
  const candidates = [
    ...byRank.map(({ id, number, name }) => ({ id, number, label: `${id} ${name}` })),
    ...byId.map(({ id, number, name }) => ({ id, number, label: `${id} ${name} (${further})` })),
  ];
  const seen = new Set<number>();
  const goals: TreeGoal[] = [];
  for (const { id, number, label } of candidates) {
    if (seen.has(number)) continue;
    seen.add(number);
    goals.push({ id, number, label: label.replace(/`/gu, "") });
  }
  return goals;
}

/** The tags without repeats (`#Safe` is `#safe`), as first written. */
function distinct(tags: readonly string[]): string[] {
  const byKey = new Map<string, string>();
  for (const tag of tags) {
    if (!byKey.has(tag.toLowerCase())) byKey.set(tag.toLowerCase(), tag);
  }
  return [...byKey.values()];
}

function scenarioElement(scenario: Scenario, also: string): Element {
  const title = plainText(scenario.title).replace(/`/gu, "");
  const [, ...others] = distinct(scenario.q42Tags);
  return {
    key: anchorOfId(ENTRY.scenario, scenario.id),
    label: [
      ...wrap(`${scenario.id} ${title}`, WIDTH),
      ...(others.length === 0 ? [] : [`${also} ${others.join(", ")}`]),
    ],
    kind: "block",
    columns: null,
    children: [],
  };
}

/** `tag-<slug>`, made different from the keys already taken in the goal. */
function tagKey(tag: string, taken: ReadonlySet<string>): string {
  const slug = tag
    .toLowerCase()
    .replace(/[^\p{L}\p{N}]+/gu, "-")
    .replace(/^-+|-+$/gu, "");
  const base = `tag-${slug === "" ? "tag" : slug}`;
  let key = base;
  for (let count = 2; taken.has(key); count += 1) key = `${base}-${count}`;
  return key;
}

/** What hangs under a goal: its tags with their scenarios, then the scenarios without a tag. */
function underGoal(own: readonly Scenario[], labels: Labels): Element[] {
  if (own.length === 0) {
    const label = [labels.text("quality-tree.no-scenario")];
    return [{ key: "no-scenario", label, kind: "block", columns: null, children: [] }];
  }
  const also = labels.text("quality-tree.also");
  const tagged = new Map<string, { key: string; tag: string; scenarios: Scenario[] }>();
  const taken = new Set<string>();
  for (const scenario of own) {
    const [tag] = scenario.q42Tags;
    if (tag === undefined) continue;
    const group = tagged.get(tag.toLowerCase()) ?? { key: tagKey(tag, taken), tag, scenarios: [] };
    taken.add(group.key);
    group.scenarios.push(scenario);
    tagged.set(tag.toLowerCase(), group);
  }
  return [
    ...[...tagged.values()].map(({ key, tag, scenarios: inTag }): Element => ({
      key,
      label: [tag],
      kind: "boundary",
      columns: 1,
      children: inTag.map((scenario) => scenarioElement(scenario, also)),
    })),
    ...own
      .filter((scenario) => scenario.q42Tags.length === 0)
      .map((scenario) => scenarioElement(scenario, also)),
  ];
}

/** Subsystem nodes by name: their keys, which all start with `subsystem-`, without case. */
function bySubsystemName(a: SubsystemNode, b: SubsystemNode): number {
  const [x, y] = [a.key.toLowerCase(), b.key.toLowerCase()];
  return x < y ? -1 : x > y ? 1 : 0;
}

/** The subsystem nodes the existing tree holds in the container of a goal, by name. */
function keptUnder(nodes: readonly SubsystemNode[], goalNumber: number): Kept[] {
  return nodes
    .filter((node) => node.goalNumber === goalNumber)
    .toSorted(bySubsystemName)
    .map(({ lines }) => ({ kept: lines }));
}

function build(
  unit: DocumentationUnit,
  standing: readonly Scenario[],
  subsystems: readonly SubsystemNode[],
): string[] {
  const goals = goalsOf(unit);
  const children = goals.map(({ id, number, label }): Element => ({
    key: anchorOfId(ENTRY.goal, id),
    label: [label],
    kind: "block",
    columns: 1,
    children: [
      ...underGoal(
        standing
          .filter((scenario) => scenario.goalNumber === number)
          .toSorted((a, b) => a.number - b.number),
        unit.labels,
      ),
      ...keptUnder(subsystems, number),
    ],
  }));
  const top: Element = {
    key: "tree",
    label: [unit.labels.text("section.1.2")],
    kind: "boundary",
    columns: goals.length === 0 ? null : Math.min(goals.length, MOST_COLUMNS),
    children,
  };
  // The effective style is null for a Subsystem documentation, which has no tree, and while
  // the style is not decided: the tree then uses no class, and a written block keeps its style.
  return render(top, 0, unit.diagramStyle.effective?.classes ?? new Map());
}

/** The lines without the blank ones at the end. */
function withoutTrailingBlanks(lines: readonly string[]): readonly string[] {
  let end = lines.length;
  while (end > 0 && (lines[end - 1] ?? "").trim() === "") end -= 1;
  return lines.slice(0, end);
}

/** The first line (from 1) where the sources differ, ignoring trailing blank lines; null when they are equal. */
function firstDifferingLine(a: readonly string[], b: readonly string[]): number | null {
  const index = firstDifference(withoutTrailingBlanks(a), withoutTrailingBlanks(b));
  return index === null ? null : index + 1;
}

/** The unit's quality tree; null when the unit maps no chapter 10. */
export const qualityTree = perUnit((unit: DocumentationUnit): QualityTree | null => {
  const chapter = scenarios(unit);
  if (chapter === null) return null;
  const { tree: block } = chapter;
  const lines = build(
    unit,
    chapter.scenarios.filter((scenario) => !scenario.withdrawn),
    block?.subsystems ?? [],
  );
  // A style block with no end marker leaves the tree's source unknown: CR-QS-06 decides nothing.
  const written = block?.diagram ?? null;
  const diagram = written?.unterminated === null ? written : null;
  // An adopted tree file keeps its opening comment lines above the tree (`tree --write`).
  const body = diagram === null ? [] : diagram.body.slice(openingLines(diagram));
  const difference =
    diagram === null
      ? null
      : firstDifferingLine(
          body.map(({ text }) => text),
          lines,
        );
  return {
    lines,
    block,
    staleAt:
      diagram === null || difference === null
        ? null
        : {
            ...diagram.source.at(body[difference - 1]?.number ?? diagram.source.end),
            sourceLine: difference,
          },
  };
});
