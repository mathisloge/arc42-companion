/**
 * What chapters 1.2 and 10 share: QG ids, the heading of a goal's block (`QG-nn <name>`)
 * and the fields below it. A field name is a Label of the unit.
 *
 * QG ids are compared by number: `QG-2` and `QG-02` are the same id (documentation-
 * structure.md section 6).
 */
import { plainText } from "../document/index.js";
import type { DocumentationUnit } from "../workspace/index.js";
import { formFields, GOAL_BLOCK_FIELDS, type FieldOf } from "./forms.js";
import type { Entry } from "./outline.js";
import { ENTRY, idOf, type TitleId } from "../entries/index.js";
import { listedIds, type Field } from "./readers.js";

const TAG = /#[\p{L}\p{N}_-]+/gu;
const LEADING_NUMBER = /^\d+/u;

type GoalField = FieldOf<typeof GOAL_BLOCK_FIELDS>;

/** The number at the start of a text, if it starts with one. */
export function leadingNumber(text: string): number | null {
  const found = LEADING_NUMBER.exec(text);
  return found === null ? null : Number(found[0]);
}

/** The goals a text names, each once, in the order written, with the id's digits as written. */
export function goalsIn(text: string): { id: string; number: number }[] {
  const found = new Map<number, string>();
  for (const [, digits = ""] of plainText(text).matchAll(ENTRY.goal.id.citedAll)) {
    if (!found.has(Number(digits))) found.set(Number(digits), idOf(ENTRY.goal.id, digits));
  }
  return [...found].map(([number, id]) => ({ id, number }));
}

/** The Q42 tags in a field's text, as written. */
export function tagsIn(field: Field | undefined): string[] {
  return field === undefined ? [] : [...field.value.matchAll(TAG)].map(([tag]) => tag);
}

/** A goal's block: a heading `QG-nn <name>` and the fields below it. */
export interface GoalBlock {
  /** The line of the heading. */
  readonly line: number;
  /** As written, for example `QG-01`. */
  readonly id: string;
  readonly number: number;
  readonly name: string;
  /** By field name; only the fields the block has. */
  readonly fields: Readonly<Partial<Record<GoalField, Field>>>;
  /** The stakeholder ids in the Serves field. */
  readonly serves: readonly string[];
  /** The Q42 tags in the Q42 field, as written. */
  readonly q42Tags: readonly string[];
  /** The number at the start of the Rank field. */
  readonly blockRank: number | null;
}

/**
 * The block of a goal: the fields of its Entry or id heading, whose title opens with its id;
 * `name` is the heading's text after the id.
 */
export function goalBlock(
  entry: Entry & { readonly titleId: TitleId },
  unit: DocumentationUnit,
  name: string,
): GoalBlock {
  const fields: Partial<Record<GoalField, Field>> = formFields(
    entry,
    GOAL_BLOCK_FIELDS,
    unit.labels,
  );
  return {
    line: entry.line,
    id: entry.titleId.id,
    number: Number(entry.titleId.digits),
    name,
    fields,
    serves: fields.serves === undefined ? [] : listedIds(fields.serves.value),
    q42Tags: tagsIn(fields.q42),
    blockRank: fields.rank === undefined ? null : leadingNumber(fields.rank.value),
  };
}
