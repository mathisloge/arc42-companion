/**
 * The rule registry: the modules in `catalogue/`, one per rule and named after its id
 * (`CR-SET-01.ts`), as `all.ts` lists them. Adding a rule is adding its module there, its line
 * in `all.ts` and its good and bad cases under `tests/rules/<rule-id>/`, once
 * `docs/spec/check-rules.md` lists it (`scripts/check-rule-coverage.mjs`). A new family also
 * needs its place in `FAMILIES` (`rule.ts`).
 */
import * as rules from "./all.js";
import { catalogueOrder, type CheckRule } from "./rule.js";

export {
  OWNER_OF_THE_PAGE,
  OWNING_SKILL,
  SEVERITIES,
  type CheckRule,
  type Finding,
  type RuleContext,
} from "./rule.js";
export { chapterNumber, ownerName, ownerOfChapter, SKILLS, type Owner } from "./owner.js";

/** Every registered rule, in catalogue order. */
export const catalogue: readonly CheckRule[] = Object.freeze(
  Object.entries(rules)
    .map(([id, rule]) => {
      if (rule.id !== id) throw new Error(`catalogue/${id}.ts defines ${rule.id}`);
      return rule;
    })
    .toSorted(catalogueOrder),
);

/** The registered rule with this id, if any. */
export function ruleById(id: string): CheckRule | undefined {
  return catalogue.find((rule) => rule.id === id);
}
