/**
 * CI check: the shipped Setup record JSON Schema equals what the zod schema generates.
 *
 * Usage (after `pnpm build`): node scripts/setup-record-schema.mjs [--write]
 * Exit 0 when current (or written with --write), 1 when stale.
 */
import { existsSync, readFileSync, writeFileSync } from "node:fs";

import { setupRecordJsonSchema } from "../build/workspace/setup-record.js";

const SCHEMA = new URL("../schema/arc42.schema.json", import.meta.url);

const generated = setupRecordJsonSchema();
if (process.argv.includes("--write")) {
  writeFileSync(SCHEMA, generated);
  console.log("schema/arc42.schema.json: written");
} else if ((existsSync(SCHEMA) ? readFileSync(SCHEMA, "utf8") : "") === generated) {
  console.log("schema/arc42.schema.json: current");
} else {
  console.log(
    "schema/arc42.schema.json: stale; run pnpm build && node scripts/setup-record-schema.mjs --write",
  );
  process.exitCode = 1;
}
