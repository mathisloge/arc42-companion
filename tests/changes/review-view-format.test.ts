/**
 * The review view's `format` (tool-package.md, *The review view*; ADR 0028): it goes up by
 * one with every change to the view's shape. This test holds the SHA-256 of the module of the
 * view's types for the current format, so any edit of that module without a new format
 * fails, an edit to a comment too: a guard that cannot miss. Raising the format: set the
 * literal of `ReviewFormat` and replace the entry below with the new format and hash.
 */
import { createHash } from "node:crypto";
import { readFile } from "node:fs/promises";
import path from "node:path";

import { expect, it } from "vitest";

const TYPES = path.resolve(import.meta.dirname, "../../ts/commands/review-view.ts");

/** The current format and the SHA-256 of the types module at that format. */
const HASHES: Readonly<Record<number, string>> = {
  1: "d281751276c1a609f817269cddf6bbfe0d60eab94a0dfbef7af6b4462c32578c",
};

it("the module of the view's types is the one its format names", async () => {
  // A checkout with CRLF line endings holds the same module.
  const text = (await readFile(TYPES, "utf8")).replaceAll("\r\n", "\n");
  const format = Number(/export type ReviewFormat = (\d+);/u.exec(text)?.[1]);

  expect(Object.keys(HASHES).map(Number)).toEqual([format]);
  expect(createHash("sha256").update(text).digest("hex")).toBe(HASHES[format]);
});
