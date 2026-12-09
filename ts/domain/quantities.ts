/**
 * Numbers with a unit in a scenario's Target and title (check-rules.md, CR-QS-10).
 *
 * A Target reads as an optional operator, a number and a unit (the rest of the cell). A
 * value in a title is a number followed, after at most one space, by a unit of the unit
 * table or by the Target's own unit as written. Numbers take `.` or `,` as the decimal mark;
 * units compare without case, after the unit table maps each spelling to one symbol. Units
 * are never converted into each other.
 */

/** A number and its unit. */
export interface Quantity {
  /** The number and unit as written, for a message. */
  readonly text: string;
  readonly number: number;
  /** The unit in its compared form: the unit table's symbol, else lower case. */
  readonly unit: string;
  /** The unit as written, which a title may repeat. */
  readonly writtenUnit: string;
}

/** The unit table: each spelling with its symbol. */
const UNIT_TABLE: Readonly<Record<string, string>> = {
  ms: "ms",
  millisecond: "ms",
  milliseconds: "ms",
  s: "s",
  sec: "s",
  second: "s",
  seconds: "s",
  min: "min",
  minute: "min",
  minutes: "min",
  h: "h",
  hour: "h",
  hours: "h",
  d: "d",
  day: "d",
  days: "d",
  "%": "%",
  percent: "%",
};

const NUMBER = String.raw`\d+(?:[.,]\d+)?`;
const TARGET = new RegExp(String.raw`^(?:<=|>=|[≤<≥>=])?\s*(${NUMBER})\s*(\S.*)$`, "u");

function unitOf(written: string): string {
  const folded = written.toLowerCase();
  return UNIT_TABLE[folded] ?? folded;
}

function numberOf(written: string): number {
  return Number(written.replace(",", "."));
}

/** A Target written as text without markup; null when it does not read as operator, number and unit. */
export function targetQuantity(text: string): Quantity | null {
  const cell = text.replace(/\s+/gu, " ").trim();
  const found = TARGET.exec(cell);
  if (found === null) return null;
  const [, number = "", unit = ""] = found;
  return { text: cell, number: numberOf(number), unit: unitOf(unit), writtenUnit: unit };
}

/** The values in a title: numbers with a unit of the unit table or the Target's own unit as written. */
export function titleQuantities(title: string, target: Quantity | null): Quantity[] {
  const spellings = [...Object.keys(UNIT_TABLE), ...(target === null ? [] : [target.writtenUnit])]
    .toSorted((a, b) => b.length - a.length)
    .map((spelling) => RegExp.escape(spelling));
  const value = new RegExp(
    String.raw`(?<![\p{L}\p{N}.,])(${NUMBER}) ?(${spellings.join("|")})(?![\p{L}\p{N}])`,
    "giu",
  );
  return [...title.matchAll(value)].map(([text, number = "", unit = ""]) => ({
    text,
    number: numberOf(number),
    unit: unitOf(unit),
    writtenUnit: unit,
  }));
}

/** Whether two quantities have the same number and unit. */
export function sameQuantity(a: Quantity, b: Quantity): boolean {
  return a.number === b.number && a.unit === b.unit;
}
