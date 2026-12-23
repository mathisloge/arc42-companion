/**
 * Check rules and their Findings. A rule module in `catalogue/` default-exports one
 * `defineRule({...})`: the catalogue columns (id, severity, title, owner, the chapters it
 * skips on) and `check`, a pure synchronous function from one unit to that rule's Findings.
 * Severity and owner always come from the catalogue: a rule makes its Findings with
 * `context.finding`. A fact that no `domain` view offers goes into the view, not into the rule.
 *
 * Rejected: rule classes with inheritance. A rule is a condition, not an object with state.
 */
import { chapter } from "../domain/index.js";
import type { ChapterKey, DocumentationUnit, Location } from "../workspace/index.js";
import type { Owner, Skill } from "./owner.js";

export { Q42 } from "../q42/index.js";
export { CHAPTER_KEYS, RECORD_NAME } from "../workspace/index.js";
export { ownerOfChapter } from "./owner.js";

/** How serious a Finding is; fixed per rule. */
export type Severity = "error" | "warning" | "info";

export const SEVERITIES: readonly Severity[] = ["error", "warning", "info"];

/** One problem a Check rule found, located in a unit's file. */
export interface Finding {
  readonly rule: string;
  readonly severity: Severity;
  /** The skill, or the user, that fixes it; null for report-only rules. */
  readonly owner: Owner | null;
  /** The unit folder, relative to the working directory. */
  readonly unit: string;
  /** Path relative to the unit folder; null for unit-wide findings. */
  readonly file: string | null;
  readonly line: number | null;
  readonly message: string;
}

/** Where a rule's Finding sits; `owner` overrides the catalogue's for "owning skill" rules. */
export interface FindingPlace extends Partial<Location> {
  owner?: Owner;
}

/** What a rule's `check` reads: the unit, and how to make a Finding of the rule. */
export interface RuleContext {
  readonly unit: DocumentationUnit;
  readonly finding: (message: string, where?: FindingPlace) => Finding;
}

interface RuleDefinition {
  /** `CR-<FAMILY>-<NN>`, the name of the rule's module in `catalogue/`. */
  id: string;
  severity: Severity;
  title: string;
  /**
   * The skill that owns the fix; `OWNER_OF_THE_PAGE`; `OWNING_SKILL` when each Finding names
   * its owner (`FindingPlace.owner`); or null for report-only rules.
   */
  owner: Skill | typeof OWNER_OF_THE_PAGE | typeof OWNING_SKILL | null;
  /**
   * Chapters whose state skips the rule: it does not run on a unit while any of them is Not
   * yet written or written but not in plugin form (check-rules.md section 5, CR-SET-06). The
   * engine applies it, so no rule has to remember it. A rule reads a chapter's state itself
   * where a chapter skips a part of it, or where the catalogue still decides while the chapter
   * is Not yet written.
   */
  skipsOn?: readonly ChapterKey[];
  /** Reported once per run, for the first unit that reports it (CR-STY-15). */
  oncePerRun?: boolean;
  /** Runs only on demand, with `check --code` (CR-VIEW-11). */
  onlyWithCode?: boolean;
  /** Runs on a unit waiting for its Setup record too, where no other rule runs (CR-SET-01). */
  runsBeforeSetup?: boolean;
  /** The rule's Findings in one unit; none when the check itself reports the rule (CR-CHK-*). */
  check?: (context: RuleContext) => Finding[];
}

/** A Check rule as the catalogue defines it. */
export interface CheckRule extends Readonly<Omit<RuleDefinition, "skipsOn">> {
  /** Position in the catalogue: family, then number. */
  readonly order: readonly [number, number];
  readonly skipsOn: readonly ChapterKey[];
  /** Whether a chapter the rule skips on is Not yet written or not in plugin form in the unit. */
  skippedOn(unit: DocumentationUnit): boolean;
}

/**
 * The catalogue's owner column for a rule whose fix belongs to whoever owns the page the
 * Finding sits in; the engine decides from the Finding's location (check-rules.md section 1).
 */
export const OWNER_OF_THE_PAGE = "owner of the page";

/**
 * The catalogue's owner column for a rule whose Findings each name their owner; without one,
 * a Finding goes to the owner of the page it sits in.
 */
export const OWNING_SKILL = "owning skill";

/** Rule families in catalogue order. */
const FAMILIES = [
  "SET",
  "BP",
  "STK",
  "CON",
  "VIEW",
  "SOL",
  "CPT",
  "QG",
  "QS",
  "RSK",
  "LNK",
  "STY",
  "GLO",
  "CHK",
];
const RULE_ID = /^CR-([A-Z]+)-(\d+)$/u;

/** Define a Check rule; its module default-exports the result. */
export function defineRule(definition: RuleDefinition): CheckRule {
  const match = RULE_ID.exec(definition.id);
  const family = FAMILIES.indexOf(match?.[1] ?? "");
  if (match === null || family < 0) throw new Error(`not a rule id: ${definition.id}`);
  const { skipsOn = [] } = definition;
  return Object.freeze({
    ...definition,
    order: [family, Number(match[2])] as const,
    skipsOn,
    skippedOn: (unit: DocumentationUnit) => skipsOn.some((key) => chapter(unit, key).skipped),
  });
}

/**
 * The items whose key an earlier item already has, in order, each with the first item of
 * that key: what a rule reports as "written twice". An item whose key is null is skipped.
 */
export function repeats<Item>(
  items: Iterable<Item>,
  keyOf: (item: Item) => unknown,
): { item: Item; first: Item }[] {
  const firsts = new Map<unknown, Item>();
  const found: { item: Item; first: Item }[] = [];
  for (const item of items) {
    const key = keyOf(item);
    if (key === null) continue;
    const first = firsts.get(key);
    if (first === undefined) firsts.set(key, item);
    else found.push({ item, first });
  }
  return found;
}

/** Compare two rules by their position in the catalogue. */
export function catalogueOrder(a: CheckRule, b: CheckRule): number {
  return a.order[0] - b.order[0] || a.order[1] - b.order[1];
}
