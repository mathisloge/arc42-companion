/**
 * `arc42-companion contrast`: the contrast ratio of colours on their backgrounds, with the
 * limits of the Diagram guide (conventions-and-diagrams.md section 3, Own colours), through
 * `run`. The ratios are WCAG 2's published examples and those of ADR 0030.
 */
import path from "node:path";

import { expect, it } from "vitest";

import { run } from "../../ts/cli/index.js";
import { testIo } from "../cli/io.js";

const REPOSITORY = path.resolve(import.meta.dirname, "..", "..");

/** Run `arc42-companion contrast …args`. */
async function contrast(...args: string[]): Promise<{ code: number; out: string; err: string }> {
  const io = testIo(REPOSITORY);
  const code = await run(["contrast", ...args], io);
  return { code, out: io.out(), err: io.err() };
}

it("prints one line per colour and background, and says which limit a ratio misses", async () => {
  const { code, out } = await contrast(
    "#000000",
    "#0d9488",
    "#ffff00",
    "--on",
    "#ffffff",
    "--on",
    "#000000",
  );

  expect(code).toBe(0);
  expect(out).toBe(
    [
      "#000000 on #ffffff: 21.00:1",
      "#000000 on #000000: 1.00:1, too low for text (4.5:1) and for lines (3:1)",
      "#0d9488 on #ffffff: 3.74:1, too low for text (4.5:1)",
      "#0d9488 on #000000: 5.60:1",
      "#ffff00 on #ffffff: 1.07:1, too low for text (4.5:1) and for lines (3:1)",
      "#ffff00 on #000000: 19.55:1",
      "",
    ].join("\n"),
  );
});

it("never rounds a ratio up to a limit it misses", async () => {
  // #777777 on white is 4.478:1, the best-known near miss; #767676 is the first grey that passes.
  const { out } = await contrast("#777777", "#767676", "--on", "#ffffff");

  expect(out).toBe(
    "#777777 on #ffffff: 4.47:1, too low for text (4.5:1)\n#767676 on #ffffff: 4.54:1\n",
  );
});

it("reads three-digit and upper-case hex colours", async () => {
  const { out } = await contrast("#FFF", "--on", "#000");

  expect(out).toBe("#FFF on #000: 21.00:1\n");
});

it.each([
  ["a colour that is no hex colour", ["teal", "--on", "#ffffff"], "teal"],
  ["a hex colour with alpha", ["#0d948880", "--on", "#ffffff"], "#0d948880"],
  ["a background that is no hex colour", ["#ffffff", "--on", "#12345"], "#12345"],
  ["no background", ["#ffffff"], "--on"],
])("%s is a usage error", async (_, args, named) => {
  const { code, out, err } = await contrast(...args);

  expect(code).toBe(2);
  expect(out).toBe("");
  expect(err).toContain(named);
});
