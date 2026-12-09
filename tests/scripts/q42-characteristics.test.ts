/**
 * Build step `scripts/build-q42-characteristics.mjs`: the Q42 characteristic list is generated
 * from the pages of quality.arc42.org-site at the commit the shared ATTRIBUTION.md pins. The
 * cases give it a small site in a folder (`--from`), so no test reaches the network; the list
 * the repository ships was generated from the real site at the pin.
 */
import { readFile } from "node:fs/promises";
import path from "node:path";

import { beforeEach, expect, it } from "vitest";
import { parse } from "yaml";
import { z } from "zod";

import { edit, emptySandbox, runScript, write } from "./support.js";

const SCRIPT = "build-q42-characteristics.mjs";
const PIN = "0123456789abcdef0123456789abcdef01234567";
const OUTPUT = "data/q42/characteristics.yml";
const DIMENSIONS = [
  "efficient",
  "flexible",
  "maintainable",
  "operable",
  "reliable",
  "safe",
  "secure",
  "suitable",
  "usable",
];

const list = z.object({
  dimensions: z.array(z.object({ tag: z.string(), url: z.string() })),
  characteristics: z.array(
    z.object({
      tag: z.string(),
      name: z.string(),
      dimensions: z.array(z.string()),
      url: z.string(),
    }),
  ),
  synonyms: z.record(z.string(), z.string()),
});

/** A quality page: front matter, then a definition the list must not copy. */
const page = (front: string) => `---\n${front}\n---\nA definition that stays on the site.\n`;

let root = "";
let site = "";

const build = () => runScript(SCRIPT, ["--from", site, root]);

/** A repository root that pins a commit, and a site of three characteristics and an alias. */
beforeEach(async () => {
  root = await emptySandbox();
  site = path.join(root, "site");
  await write(
    root,
    "shared/arc42-cc-by-sa/ATTRIBUTION.md",
    `| Source | By | Pin |\n|---|---|---|\n| [Q42](https://github.com/arc42/quality.arc42.org-site) | the arc42 community | \`${PIN}\` (2026-12-02) |\n`,
  );
  await write(
    site,
    "_data/standard_tags.yaml",
    `tags:\n${DIMENSIONS.map((d) => `  - ${d}`).join("\n")}\n`,
  );
  await write(
    site,
    "_qualities/a/availability.md",
    page(
      "title: Availability\npermalink: /qualities/availability\ntags: [reliable, usable]\naka: [Uptime, High Availability]",
    ),
  );
  await write(
    site,
    "_qualities/b/backup.md",
    page("title: Backup\npermalink: /qualities/backup\ntags: [safe]"),
  );
  await write(
    site,
    "_qualities/u/uptime-alias.md",
    page("title: Uptime\npermalink: /qualities/uptime\nalias_of: Availability\ntags: []"),
  );
});

async function written() {
  return list.parse(parse(await readFile(path.join(root, OUTPUT), "utf8")));
}

it("writes the dimensions, the characteristics and the synonyms, from front matter only", async () => {
  const result = build();
  const text = await readFile(path.join(root, OUTPUT), "utf8");

  expect(result.out).toContain(`${OUTPUT}: written from arc42/quality.arc42.org-site at ${PIN}`);
  expect(result.code).toBe(0);
  expect(await written()).toEqual({
    dimensions: DIMENSIONS.map((name) => ({
      tag: `#${name}`,
      url: `https://quality.arc42.org/tag-${name}`,
    })),
    characteristics: [
      {
        tag: "#availability",
        name: "Availability",
        dimensions: ["#reliable", "#usable"],
        url: "https://quality.arc42.org/qualities/availability",
      },
      {
        tag: "#backup",
        name: "Backup",
        dimensions: ["#safe"],
        url: "https://quality.arc42.org/qualities/backup",
      },
    ],
    synonyms: { "#high-availability": "#availability", "#uptime": "#availability" },
  });
  expect(text).not.toContain("A definition that stays on the site");
});

it("starts with the attribution header naming the pinned commit", async () => {
  build();
  const text = await readFile(path.join(root, OUTPUT), "utf8");

  expect(text).toMatch(
    new RegExp(
      `^# Source: https://github.com/arc42/quality.arc42.org-site/tree/${PIN}/_qualities\n`,
      "u",
    ),
  );
  for (const part of ["Adapted from", "CC BY-SA 4.0", "Changes:"]) expect(text).toContain(part);
});

it("writes the same list twice", async () => {
  build();
  const first = await readFile(path.join(root, OUTPUT), "utf8");
  build();

  expect(await readFile(path.join(root, OUTPUT), "utf8")).toBe(first);
});

it("defaults to the working directory", async () => {
  const result = runScript(SCRIPT, ["--from", site], { cwd: root });

  expect(result.code).toBe(0);
  expect((await written()).characteristics).toHaveLength(2);
});

it("fails when ATTRIBUTION.md pins no commit of the site", async () => {
  await write(
    root,
    "shared/arc42-cc-by-sa/ATTRIBUTION.md",
    "| Source | By | Pin |\n|---|---|---|\n",
  );

  const result = build();

  expect(result.out).toContain("no pinned commit for arc42/quality.arc42.org-site");
  expect(result.code).toBe(1);
});

it("fails on a page without front matter", async () => {
  await write(site, "_qualities/c/cache.md", "No front matter here.\n");

  const result = build();

  expect(result.out).toContain("_qualities/c/cache.md: no front matter");
  expect(result.code).toBe(1);
});

it("fails on a page tagged with something that is not a dimension", async () => {
  await edit(site, "_qualities/b/backup.md", (text) => text.replace("[safe]", "[fast]"));

  const result = build();

  expect(result.out).toContain("_qualities/b/backup.md: tags [fast] are not Q42 dimensions");
  expect(result.code).toBe(1);
});

it("fails on two pages with the same tag", async () => {
  await write(
    site,
    "_qualities/z/backup-again.md",
    page("title: Backup\npermalink: /qualities/backup\ntags: [safe]"),
  );

  const result = build();

  expect(result.out).toContain("the tag #backup is taken");
  expect(result.code).toBe(1);
});

it("fails on a characteristic that is named like a dimension", async () => {
  await write(
    site,
    "_qualities/s/safe.md",
    page("title: Safe\npermalink: /qualities/safe\ntags: [safe]"),
  );

  const result = build();

  expect(result.out).toContain("the tag #safe is taken");
  expect(result.code).toBe(1);
});

it("fails on an alias of something that is not a characteristic", async () => {
  await edit(site, "_qualities/u/uptime-alias.md", (text) =>
    text.replace("Availability", "Nothing"),
  );

  const result = build();

  expect(result.out).toContain("#uptime is an alias of #nothing, not a characteristic");
  expect(result.code).toBe(1);
});

it("fails on a synonym that is also a characteristic", async () => {
  await edit(site, "_qualities/b/backup.md", (text) =>
    text.replace("tags: [safe]", "tags: [safe]\naka: [Availability]"),
  );

  const result = build();

  expect(result.out).toContain("#availability is also a characteristic or dimension");
  expect(result.code).toBe(1);
});

it("fails on a synonym of two characteristics", async () => {
  await edit(site, "_qualities/b/backup.md", (text) =>
    text.replace("tags: [safe]", "tags: [safe]\naka: [Uptime]"),
  );

  const result = build();

  expect(result.out).toContain("#uptime is a synonym of #availability and #backup");
  expect(result.code).toBe(1);
});

it("fails unless the site has nine dimensions", async () => {
  await write(site, "_data/standard_tags.yaml", "tags:\n  - efficient\n  - safe\n");

  const result = build();

  expect(result.out).toContain("_data/standard_tags.yaml: expected nine dimensions");
  expect(result.code).toBe(1);
});
