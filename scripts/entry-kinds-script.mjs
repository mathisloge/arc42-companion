/**
 * CI check: the block of Entry kinds in `shared/companion/arc42-entries.js` equals what the
 * tool's Entry kinds (`ts/entries`) generate. The script runs in the browser and cannot import
 * them, so its block between `// arc42:entry-kinds begin` and `// arc42:entry-kinds end` is
 * generated: the block role of each kind written as a block, by anchor prefix, and the anchor
 * prefixes that open no such Entry.
 *
 * Usage (after `pnpm build`): node scripts/entry-kinds-script.mjs [--write]
 * Exit 0 when current (or written with --write), 1 when stale or without the block.
 */
import { readFileSync, writeFileSync } from "node:fs";

import { ENTRY_KINDS, SECTION_PREFIX } from "../build/entries/index.js";

const NAME = "shared/companion/arc42-entries.js";
const SCRIPT = new URL(`../${NAME}`, import.meta.url);
const BEGIN = "  // arc42:entry-kinds begin";
const END = "  // arc42:entry-kinds end";
const BLOCK = /^ {2}\/\/ arc42:entry-kinds begin\n[\s\S]*?^ {2}\/\/ arc42:entry-kinds end$/mu;

/** A key of an object literal as Prettier writes it: bare when it is a name. */
const key = (prefix) => (/^[a-z]+$/u.test(prefix) ? prefix : JSON.stringify(prefix));

const blocks = ENTRY_KINDS.filter(({ role }) => role !== null);
const rows = ENTRY_KINDS.filter(({ role }) => role === null);
const generated = [
  BEGIN,
  "  // Generated from the tool's Entry kinds by scripts/entry-kinds-script.mjs: do not edit.",
  "",
  "  /** The block role of each Entry kind written as a block, by anchor prefix. */",
  "  const KINDS = {",
  ...blocks.map(({ prefix, role }) => `    ${key(prefix)}: ${JSON.stringify(role)},`),
  "  };",
  "",
  "  /** Anchor prefixes that open no Entry written as a block; any other `<prefix>-<n>` with a Status field is an adopted ADR (`sys-014`). */",
  `  const NOT_ENTRIES = new Set([${[...rows.map(({ prefix }) => prefix), SECTION_PREFIX]
    .map((prefix) => JSON.stringify(prefix))
    .join(", ")}]);`,
  END,
].join("\n");

const text = readFileSync(SCRIPT, "utf8");
if (!BLOCK.test(text)) {
  console.log(`${NAME}: no block of Entry kinds between \`${BEGIN.trim()}\` and \`${END.trim()}\``);
  process.exitCode = 1;
} else if (process.argv.includes("--write")) {
  writeFileSync(
    SCRIPT,
    text.replace(BLOCK, () => generated),
  );
  console.log(`${NAME}: Entry kinds written`);
} else if (BLOCK.exec(text)?.[0] === generated) {
  console.log(`${NAME}: Entry kinds current`);
} else {
  console.log(
    `${NAME}: Entry kinds stale; run pnpm build && node scripts/entry-kinds-script.mjs --write`,
  );
  process.exitCode = 1;
}
