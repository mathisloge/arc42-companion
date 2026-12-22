/**
 * Build step `scripts/bundle-font.mjs`: copies the Source Sans 3 fonts, regular and bold, that `d2 preview`
 * rasterises with, unchanged, from the `source-sans` package into `build/fonts/`, with their
 * licence as `OFL.txt`. A font is larger than the 256 KiB a tracked file may be, so none is
 * ever committed; the package ships the copies.
 */
import { readFile } from "node:fs/promises";
import path from "node:path";

import { expect, it } from "vitest";

import { emptySandbox, runScript, write } from "./support.js";

const SCRIPT = "bundle-font.mjs";
const SOURCE = "node_modules/source-sans";

it("copies the regular and the bold TTF and their licence into build/fonts", async () => {
  const root = await emptySandbox();
  await write(root, `${SOURCE}/TTF/SourceSans3-Regular.ttf`, new Uint8Array([0, 1, 0, 0, 7]));
  await write(root, `${SOURCE}/TTF/SourceSans3-Bold.ttf`, new Uint8Array([0, 1, 0, 0, 9]));
  await write(root, `${SOURCE}/TTF/SourceSans3-It.ttf`, "not copied");
  await write(root, `${SOURCE}/LICENSE.md`, "SIL OPEN FONT LICENSE Version 1.1\n");

  const result = runScript(SCRIPT, [root]);

  expect(result.err).toBe("");
  expect(result.code).toBe(0);
  const fonts = path.join(root, "build", "fonts");
  expect([...(await readFile(path.join(fonts, "SourceSans3-Regular.ttf")))]).toEqual([
    0, 1, 0, 0, 7,
  ]);
  expect([...(await readFile(path.join(fonts, "SourceSans3-Bold.ttf")))]).toEqual([0, 1, 0, 0, 9]);
  expect(await readFile(path.join(fonts, "OFL.txt"), "utf8")).toBe(
    "SIL OPEN FONT LICENSE Version 1.1\n",
  );
  await expect(readFile(path.join(fonts, "SourceSans3-It.ttf"))).rejects.toThrow(/ENOENT/u);
});

it("fails when the font package lacks one of the fonts", async () => {
  const root = await emptySandbox();
  await write(root, `${SOURCE}/TTF/SourceSans3-Regular.ttf`, new Uint8Array([0, 1, 0, 0, 7]));
  await write(root, `${SOURCE}/LICENSE.md`, "SIL OPEN FONT LICENSE Version 1.1\n");

  const result = runScript(SCRIPT, [root]);

  expect(result.code).toBe(1);
  expect(result.err).toContain("SourceSans3-Bold.ttf");
});

it("fails when the font package is not installed", async () => {
  const root = await emptySandbox();

  const result = runScript(SCRIPT, [root]);

  expect(result.code).toBe(1);
  expect(result.err).toContain("source-sans");
});
