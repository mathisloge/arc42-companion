/**
 * The package tarball (`npm pack`) ships what the installed CLI reads at run time: the bundled
 * CLI with the licences of what it bundles, the English Labels, the Q42 characteristic list with
 * its own LICENSE and ATTRIBUTION.md, the Setup record schema, and the fonts with their licence.
 * Unpacked outside the repository beside its `dependencies` alone, it runs: in the repository a
 * development dependency would hide a missing one. Needs the build output (`pnpm test` builds
 * first).
 */
import { execFileSync } from "node:child_process";
import { cp, mkdir, mkdtemp, rm, symlink, writeFile } from "node:fs/promises";
import os from "node:os";
import path from "node:path";

import { afterAll, beforeAll, describe, expect, it } from "vitest";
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
  paths = (first?.files ?? []).map((file) => file.path);
}, 60_000);

it("holds the built CLI the package's bin names", () => {
  expect(paths).toContain(manifest.bin["arc42-companion"]);
});

it("holds the licences of the packages bundled into the CLI", () => {
  expect(paths).toContain("build/cli/THIRD-PARTY-LICENSES.txt");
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

describe("installed", () => {
  let folder = "";

  /** Run the installed CLI in the folder of the working copy. */
  const cli = (...args: string[]): string =>
    execFileSync(
      process.execPath,
      [path.join(folder, "node_modules/arc42-companion", manifest.bin["arc42-companion"]), ...args],
      { cwd: path.join(folder, "work"), encoding: "utf8", stdio: ["ignore", "pipe", "pipe"] },
    );

  beforeAll(async () => {
    folder = await mkdtemp(path.join(os.tmpdir(), "arc42-installed-"));
    const modules = path.join(folder, "node_modules");
    const installed = path.join(modules, "arc42-companion");
    for (const file of paths) {
      await mkdir(path.dirname(path.join(installed, file)), { recursive: true });
      await cp(path.join(REPOSITORY, file), path.join(installed, file));
    }
    for (const name of Object.keys(manifest.dependencies)) {
      await mkdir(path.dirname(path.join(modules, name)), { recursive: true });
      await symlink(path.join(REPOSITORY, "node_modules", name), path.join(modules, name));
    }
    const work = path.join(folder, "work");
    await cp(path.join(REPOSITORY, "tests/changes/before/docs"), path.join(work, "docs"), {
      recursive: true,
    });
    await writeFile(
      path.join(work, "docs/asciidoc/03-context-and-scope.adoc"),
      "[[section-context-and-scope]]\n== Context and Scope\n\n[d2]\n----\nrover -> station\n----\n",
    );
  }, 60_000);

  afterAll(async () => {
    await rm(folder, { recursive: true, force: true });
  });

  it("prints its version", () => {
    expect(cli("--version").trim()).toBe(manifest.version);
  });

  it("reads Markdown, AsciiDoc and D2", () => {
    const glossary = "docs/markdown/12-glossary.md";
    expect(cli("place", `${glossary}:6`)).toContain(`${glossary}:6`);
    expect(cli("d2", "read-back", "docs/asciidoc/03-context-and-scope.adoc")).toContain("station");
    expect(cli("q42", "--json")).toContain("#reliable");
  });

  it("renders and rasterises a diagram", () => {
    const report = cli("d2", "preview", "docs/asciidoc/03-context-and-scope.adoc", "--json");

    expect(JSON.parse(report)).toMatchObject({ diagrams: [{ rendered: true }] });
  });
});
