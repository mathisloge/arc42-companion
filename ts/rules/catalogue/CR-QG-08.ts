/**
 * CR-QG-08 Known Q42 tags, own tags one to one. Each of 1.2, chapter 10 and chapter 12 is
 * skipped on its own while Not yet written or not in plugin form: the goal definitions leave
 * out such a 1.2 or chapter 10, and the rule reads the state of chapter 12 and of chapter 10
 * for its scenarios itself. A subsystem reads the own tags of its System documentation; the
 * system's own run reports that table. Without the System documentation, or with a chapter 12
 * that is written but not in plugin form, an unknown tag may be an own tag, so no tag is
 * decided.
 */
import { chapter, holderOf, ownTags, qualityGoals, type OwnTags } from "../../domain/index.js";
import { defineRule, Q42, type Finding, type RuleContext } from "../rule.js";

/** A goal or scenario with the Q42 tags it carries. */
interface Tagged {
  /** `QG-02` or `QS-01` */
  label: string;
  file: string;
  /** The line of the Q42 field. */
  line: number;
  tags: readonly string[];
}

/** What carries Q42 tags in 1.2 and chapter 10, unless the chapter is skipped. */
function tagged({ unit }: RuleContext): Tagged[] {
  const { definitions, chapter10 } = qualityGoals(unit);
  const found: Tagged[] = [];
  for (const { id, file, block } of definitions) {
    const field = block?.fields.q42;
    if (block !== null && field !== undefined) {
      found.push({ label: id, file, line: field.line, tags: block.q42Tags });
    }
  }
  if (chapter10 !== null && chapter(unit, "10").availability === "readable") {
    for (const { id, q42, q42Tags } of chapter10.scenarios) {
      if (q42 !== null) {
        found.push({ label: id, file: chapter10.file, line: q42.line, tags: q42Tags });
      }
    }
  }
  return found;
}

/** Own tags that map to an unknown tag, to several Q42 tags, or share one Q42 tag. */
function ownTagRows({ finding }: RuleContext, table: OwnTags): Finding[] {
  const found: Finding[] = [];
  // A synonym and its canonical tag are one Q42 tag, so rows compare by canonical tag.
  // own tag → canonical Q42 tag → the Q42 tag as written
  const mapsTo = new Map<string, Map<string, string>>();
  // canonical Q42 tag → the own tag first mapped to it, normalised and as written
  const firstOwner = new Map<string, { own: string; written: string }>();
  for (const row of table.rows) {
    const own = Q42.tagOf(row.own);
    const known = Q42.resolve(row.q42);
    const target = known?.tag ?? Q42.tagOf(row.q42);
    const where = { file: table.file, line: row.line };
    if (known === null) {
      found.push(
        finding(`own tag \`${row.own}\` maps to \`${row.q42}\`, which is not a Q42 tag`, where),
      );
    }
    const targets = mapsTo.get(own) ?? new Map<string, string>();
    mapsTo.set(own, targets);
    if (!targets.has(target)) {
      targets.set(target, row.q42);
      if (targets.size > 1) {
        const all = [...targets.values()].join("`, `");
        found.push(
          finding(`own tag \`${row.own}\` stands for more than one Q42 tag (\`${all}\`)`, where),
        );
      }
    }
    const first = firstOwner.get(target) ?? { own, written: row.own };
    firstOwner.set(target, first);
    if (first.own !== own) {
      const message = `own tags \`${first.written}\` and \`${row.own}\` both stand for \`${target}\``;
      found.push(finding(message, where));
    }
  }
  return found;
}

export default defineRule({
  id: "CR-QG-08",
  severity: "error",
  title: "Known Q42 tags, own tags one to one",
  owner: "arc42-quality-goals",
  check(context) {
    const { unit, finding } = context;
    const holder = holderOf(unit);
    const decided = holder !== null && chapter(holder, "12").availability !== "not-in-form";
    const table = holder !== null && !chapter(holder, "12").skipped ? ownTags(holder) : null;
    const found = table !== null && holder === unit ? ownTagRows(context, table) : [];
    if (!decided) return found;
    const own = new Set((table?.rows ?? []).map((row) => Q42.tagOf(row.own)));
    for (const item of tagged(context)) {
      for (const tag of item.tags) {
        if (Q42.resolve(tag) !== null || own.has(Q42.tagOf(tag))) continue;
        const message =
          `${item.label}: Q42 tag \`${tag}\` is neither a Quality dimension or` +
          " quality characteristic of Q42 nor an own tag in the Q42 tags" +
          " table of chapter 12";
        found.push(finding(message, { file: item.file, line: item.line }));
      }
    }
    return found;
  },
});
