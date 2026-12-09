/**
 * CR-STY-28 Value role agrees with its value (ADR 0025). A chip `[.arc42-<field>.<field>-<value>]#…#`
 * names the field it sits in and the value it wraps, compared without case after the field
 * normaliser. One Finding per disagreement, at the field's line.
 */
import { presentation, type ValueChip } from "../../domain/index.js";
import { defineRule, OWNER_OF_THE_PAGE } from "../rule.js";

const FIELD_ROLE = /^arc42-(.+)$/u;

/** What is wrong with a chip, one message each. */
function problemsOf(chip: ValueChip): string[] {
  const problems: string[] = [];
  const named = chip.roles
    .map((role) => FIELD_ROLE.exec(role)?.[1])
    .find((name) => name !== undefined);
  if (named !== undefined && named !== chip.field) {
    problems.push(`${chip.written} holds a chip of the field ${named} (arc42-${named})`);
  }
  const field = named ?? chip.field;
  const valueRole = chip.roles.find((role) => role.startsWith(`${field}-`));
  const value = valueRole?.slice(field.length + 1);
  if (value !== undefined && value.toLowerCase() !== chip.word.toLowerCase()) {
    problems.push(`${chip.written} chip ${valueRole} wraps "${chip.word}"`);
  }
  return problems;
}

export default defineRule({
  id: "CR-STY-28",
  severity: "error",
  title: "Value role agrees with its value",
  owner: OWNER_OF_THE_PAGE,
  check({ unit, finding }) {
    return presentation(unit).chips.flatMap((chip) =>
      problemsOf(chip).map((message) => finding(message, { file: chip.file, line: chip.line })),
    );
  },
});
