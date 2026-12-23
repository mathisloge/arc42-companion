/**
 * CI check `scripts/check-licence-notices.mjs`: every licence, attribution header and credit
 * the packaging spec asks for. The Q42 characteristic list (`data/q42/`) is covered like the
 * CC BY-SA folder, and the package manifest names its licences and ships the list's LICENSE.
 */
import { readdir, unlink } from "node:fs/promises";
import path from "node:path";

import { describe, expect, it } from "vitest";

import { edit, editJson, REPOSITORY, runScript, sandbox, write } from "./support.js";

const SCRIPT = "check-licence-notices.mjs";
const CC = "shared/arc42-cc-by-sa";
const THIRD_PARTY = ["shared/companion/writing-for-agents", "shared/companion/domain-modeling"];
const Q42 = "data/q42";
const PIN = /[0-9a-f]{40}|\d{4}-\d{2}-\d{2}/u;
const COMMIT = /[0-9a-f]{40}/u;
const HEADER_PARTS = ["Source:", "Adapted from", "CC BY-SA 4.0", "Changes:"];

/** A copy of everything the check reads. */
const copy = () => sandbox([CC, ...THIRD_PARTY, Q42, "README.md", "package.json"]);

const check = (root: string) => runScript(SCRIPT, [root]);

/** Drop the comment lines of a file that hold `part`. */
const withoutHeaderLine = (part: string) => (text: string) =>
  text
    .split("\n")
    .filter((line) => !(line.startsWith("#") && line.includes(part)))
    .join("\n");

it("passes on the repository", () => {
  const result = check(REPOSITORY);

  expect(result.out).toContain("licences, attribution headers and credits are in place");
  expect(result.code).toBe(0);
});

it("defaults to the working directory", async () => {
  const root = await copy();

  const result = runScript(SCRIPT, [], { cwd: root });

  expect(result.code).toBe(0);
});

describe("the CC BY-SA folder", () => {
  it("fails without its LICENSE", async () => {
    const root = await copy();
    await unlink(path.join(root, CC, "LICENSE"));

    const result = check(root);

    expect(result.code).toBe(1);
    expect(result.out).toContain(`${CC}/LICENSE: missing`);
  });

  it("fails on a LICENSE that is another licence", async () => {
    const root = await copy();
    await write(root, `${CC}/LICENSE`, "MIT License\n");

    const result = check(root);

    expect(result.code).toBe(1);
    expect(result.out).toContain(`${CC}/LICENSE: not the CC BY-SA 4.0 legal code`);
  });

  it("fails without its ATTRIBUTION.md", async () => {
    const root = await copy();
    await unlink(path.join(root, CC, "ATTRIBUTION.md"));

    const result = check(root);

    expect(result.code).toBe(1);
    expect(result.out).toContain(`${CC}/ATTRIBUTION.md: missing`);
  });

  it("fails on a source row without a commit or date pin", async () => {
    const root = await copy();
    await edit(root, `${CC}/ATTRIBUTION.md`, (text) =>
      text.replaceAll(new RegExp(PIN, "gu"), "unpinned"),
    );

    const result = check(root);

    expect(result.code).toBe(1);
    expect(result.out).toContain(`${CC}/ATTRIBUTION.md: no upstream pin (commit or date) in:`);
  });

  it("fails on an adapted file without its attribution header", async () => {
    const root = await copy();
    await edit(root, `${CC}/en/labels.yml`, (text) =>
      text
        .split("\n")
        .filter((line) => !line.startsWith("#"))
        .join("\n"),
    );

    const result = check(root);

    expect(result.code).toBe(1);
    expect(result.out).toContain(`${CC}/en/labels.yml: attribution header lacks`);
  });

  it.each(HEADER_PARTS)("fails on a header without %s", async (part) => {
    const root = await copy();
    await edit(root, `${CC}/en/labels.yml`, withoutHeaderLine(part));

    const result = check(root);

    expect(result.code).toBe(1);
    expect(result.out).toContain(`${CC}/en/labels.yml: attribution header lacks "${part}"`);
  });
});

describe.each(THIRD_PARTY)("the third-party text in %s", (folder) => {
  it("fails without its MIT notice", async () => {
    const root = await copy();
    await unlink(path.join(root, folder, "LICENSE"));

    const result = check(root);

    expect(result.code).toBe(1);
    expect(result.out).toContain(`${folder}/LICENSE: missing`);
  });

  it("fails on a notice that is not the MIT licence", async () => {
    const root = await copy();
    await write(root, `${folder}/LICENSE`, "All rights reserved.\n");

    const result = check(root);

    expect(result.code).toBe(1);
    expect(result.out).toContain(`${folder}/LICENSE: not the MIT licence`);
  });

  it("fails on a text whose source is not at an exact commit", async () => {
    const root = await copy();
    const [file] = (await readdir(path.join(root, folder))).filter((name) => name !== "LICENSE");
    await edit(root, `${folder}/${file}`, (text) => text.replace(new RegExp(COMMIT, "u"), "main"));

    const result = check(root);

    expect(result.code).toBe(1);
    expect(result.out).toContain(`${folder}/${file}: source is not pinned to a commit`);
  });
});

describe("the README", () => {
  it("fails without its Credits & licences section", async () => {
    const root = await copy();
    await edit(root, "README.md", (text) => text.replace("Credits & licences", "Licence"));

    const result = check(root);

    expect(result.code).toBe(1);
    expect(result.out).toContain('README.md: no "Credits & licences" section');
  });

  it("fails without the no-endorsement statement", async () => {
    const root = await copy();
    await edit(root, "README.md", (text) =>
      text.replaceAll("not affiliated with or endorsed by", "friends of"),
    );

    const result = check(root);

    expect(result.code).toBe(1);
    expect(result.out).toContain(
      "README.md: no statement that it is not endorsed by the arc42 authors",
    );
  });

  it("fails when its credits do not name the bundled font and its licence", async () => {
    const root = await copy();
    await edit(root, "README.md", (text) => text.replaceAll("Source Sans 3", "a font"));

    const result = check(root);

    expect(result.code).toBe(1);
    expect(result.out).toContain(
      "README.md: the credits do not name the bundled font Source Sans 3 and the SIL Open Font License 1.1",
    );
  });
});

describe("the Q42 characteristic list", () => {
  it("fails without its own LICENSE", async () => {
    const root = await copy();
    await unlink(path.join(root, Q42, "LICENSE"));

    const result = check(root);

    expect(result.code).toBe(1);
    expect(result.out).toContain(`${Q42}/LICENSE: missing`);
  });

  it("fails on a LICENSE that is not the CC BY-SA 4.0 legal code", async () => {
    const root = await copy();
    await write(root, `${Q42}/LICENSE`, "MIT License\n");

    const result = check(root);

    expect(result.code).toBe(1);
    expect(result.out).toContain(`${Q42}/LICENSE: not the CC BY-SA 4.0 legal code`);
  });

  it("fails without its own ATTRIBUTION.md", async () => {
    const root = await copy();
    await unlink(path.join(root, Q42, "ATTRIBUTION.md"));

    const result = check(root);

    expect(result.code).toBe(1);
    expect(result.out).toContain(`${Q42}/ATTRIBUTION.md: missing`);
  });

  it("fails on a source row without a pin", async () => {
    const root = await copy();
    await edit(root, `${Q42}/ATTRIBUTION.md`, (text) =>
      text.replaceAll(new RegExp(PIN, "gu"), "unpinned"),
    );

    const result = check(root);

    expect(result.code).toBe(1);
    expect(result.out).toContain(`${Q42}/ATTRIBUTION.md: no upstream pin (commit or date) in:`);
  });

  it("fails without the list", async () => {
    const root = await copy();
    await unlink(path.join(root, Q42, "characteristics.yml"));

    const result = check(root);

    expect(result.code).toBe(1);
    expect(result.out).toContain(`${Q42}/characteristics.yml: missing`);
  });

  it.each(HEADER_PARTS)("fails on a list header without %s", async (part) => {
    const root = await copy();
    await edit(root, `${Q42}/characteristics.yml`, withoutHeaderLine(part));

    const result = check(root);

    expect(result.code).toBe(1);
    expect(result.out).toContain(`${Q42}/characteristics.yml: attribution header lacks "${part}"`);
  });

  it("fails on a list from another commit than the pin", async () => {
    const root = await copy();
    await edit(root, `${Q42}/characteristics.yml`, (text) =>
      text.replace(new RegExp(COMMIT, "u"), "0".repeat(40)),
    );

    const result = check(root);

    expect(result.code).toBe(1);
    expect(result.out).toContain(`${Q42}/characteristics.yml: source is not the commit that`);
  });

  it("fails on an ATTRIBUTION.md that pins another commit than the shared one", async () => {
    const root = await copy();
    await edit(root, `${Q42}/ATTRIBUTION.md`, (text) =>
      text.replace(new RegExp(COMMIT, "u"), "0".repeat(40)),
    );

    const result = check(root);

    expect(result.code).toBe(1);
    expect(result.out).toContain(`${Q42}/ATTRIBUTION.md: does not pin the commit that`);
  });
});

describe("the package manifest", () => {
  it("fails on a licence that is not MIT AND ISC AND CC-BY-SA-4.0 AND OFL-1.1", async () => {
    const root = await copy();
    await editJson(root, "package.json", (data) => void (data["license"] = "MIT"));

    const result = check(root);

    expect(result.code).toBe(1);
    expect(result.out).toContain(
      "package.json: licence is not MIT AND ISC AND CC-BY-SA-4.0 AND OFL-1.1",
    );
  });

  it("fails when its files do not ship the list's LICENSE", async () => {
    const root = await copy();
    await editJson(root, "package.json", (data) => {
      // oxlint-disable-next-line typescript/no-unsafe-type-assertion -- files is a list of strings
      data["files"] = (data["files"] as string[]).filter((entry) => !entry.startsWith("data"));
    });

    const result = check(root);

    expect(result.code).toBe(1);
    expect(result.out).toContain(`package.json: files does not ship ${Q42}/LICENSE`);
  });

  it("passes when files name the list's folder in another spelling", async () => {
    const root = await copy();
    await editJson(root, "package.json", (data) => {
      // oxlint-disable-next-line typescript/no-unsafe-type-assertion -- files is a list of strings
      const others = (data["files"] as string[]).filter((entry) => !entry.startsWith("data"));
      data["files"] = [...others, "./data/q42/"];
    });

    const result = check(root);

    expect(result.code).toBe(0);
  });
});
