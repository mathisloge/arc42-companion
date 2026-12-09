/**
 * Presentation roles change no Finding (ADR 0025, tool-package.md "Closed-vocabulary
 * fields"). `styled/` is `plain/` with the roles, chips and emoji of a styled AsciiDoc unit
 * written in, every line at the line it has in `plain/`. The check reports the same
 * Findings on both, so every rule that passes on the plain unit passes on its styled copy.
 */
import path from "node:path";

import { expect, it } from "vitest";

import { run } from "../../ts/cli/index.js";
import { testIo } from "../cli/io.js";

const HERE = import.meta.dirname;

async function findings(name: string): Promise<{ code: number; report: unknown }> {
  const io = testIo(path.join(HERE, name));
  const code = await run(["check", "--offline", "--json"], io);
  expect(io.err()).toBe("");
  return { code, report: JSON.parse(io.out()) };
}

it("a styled AsciiDoc unit gives the Findings of its plain twin", async () => {
  const plain = await findings("plain");
  expect(plain.code).toBe(0);
  expect(await findings("styled")).toEqual(plain);
});
