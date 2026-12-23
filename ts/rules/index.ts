/**
 * The rule registry: every module in `catalogue/`, one per rule and named after its id
 * (`CR-SET-01.ts`). Adding a rule is adding its module there and its good and bad cases
 * under `tests/rules/<rule-id>/`, once `docs/spec/check-rules.md` lists it
 * (`scripts/check-rule-coverage.mjs`). A new family also needs its place in `FAMILIES`
 * (`rule.ts`). A file whose name is no rule id is not loaded.
 */
import { readdirSync } from "node:fs";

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

/** A rule module's file: the id, then `.ts` in development or `.js` when built. */
const MODULE = /^(CR-[A-Z]+-\d+)\.[jt]s$/u;

async function loadCatalogue(): Promise<CheckRule[]> {
  const folder = new URL("catalogue/", import.meta.url);
  const rules: CheckRule[] = [];
  for (const file of readdirSync(folder).toSorted()) {
    const id = MODULE.exec(file)?.[1];
    if (id === undefined) continue;
    // oxlint-disable-next-line typescript/no-unsafe-type-assertion -- every catalogue module default-exports defineRule(...)
    const module = (await import(new URL(file, folder).href)) as { default: CheckRule };
    if (module.default.id !== id) {
      throw new Error(`catalogue/${file} defines ${module.default.id}, not ${id}`);
    }
    rules.push(module.default);
  }
  return rules.toSorted(catalogueOrder);
}

/** Every registered rule, in catalogue order. */
export const catalogue: readonly CheckRule[] = Object.freeze(await loadCatalogue());

/** The registered rule with this id, if any. */
export function ruleById(id: string): CheckRule | undefined {
  return catalogue.find((rule) => rule.id === id);
}
