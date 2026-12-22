/**
 * The package tarball (`npm pack`) ships what the installed CLI reads at run time: the built
 * CLI, the English Labels, the Q42 characteristic list with its own LICENSE and ATTRIBUTION.md,
 * the Setup record schema, and the bundled fonts with their licence. Needs the build output
 * (`pnpm test` builds first).
 */
import { execFileSync } from "node:child_process";

import { beforeAll, expect, it } from "vitest";
import { z } from "zod";

import manifest from "../../package.json" with { type: "json" };
import { REPOSITORY } from "./support.js";

const packed = z.array(z.object({ files: z.array(z.object({ path: z.string() })) }));

/** The paths `npm pack` would put into the tarball, from a dry run. */
let paths: string[] = [];

beforeAll(() => {
  const output = execFileSync("npm", ["pack", "--dry-run", "--json", "--ignore-scripts"], {
    cwd: REPOSITORY,
    encoding: "utf8",
  });
  const [first] = packed.parse(JSON.parse(output));
  paths = (first?.files ?? []).map(({ path }) => path);
}, 60_000);

it("holds the built CLI the package's bin names", () => {
  expect(paths).toContain(manifest.bin["arc42-companion"]);
});

it("holds the English Labels the check parses the forms with", () => {
  expect(paths).toContain("shared/arc42-cc-by-sa/en/labels.yml");
});

it("holds the Q42 characteristic list with its own LICENSE and ATTRIBUTION.md", () => {
  for (const file of ["characteristics.yml", "LICENSE", "ATTRIBUTION.md"]) {
    expect(paths).toContain(`data/q42/${file}`);
  }
});

it("holds the Setup record schema and the package's own LICENSE", () => {
  expect(paths).toContain("schema/arc42.schema.json");
  expect(paths).toContain("LICENSE");
});

it("holds the Source Sans 3 fonts d2 preview rasterises with, regular and bold, and their OFL.txt", () => {
  expect(paths).toContain("build/fonts/SourceSans3-Regular.ttf");
  expect(paths).toContain("build/fonts/SourceSans3-Bold.ttf");
  expect(paths).toContain("build/fonts/OFL.txt");
});

it("leaves out the skills, the tests, the scripts, the docs and the evals", () => {
  const outside = paths.filter((file) => /^(skills|tests|scripts|docs|evals)\//u.test(file));

  expect(outside).toEqual([]);
});
