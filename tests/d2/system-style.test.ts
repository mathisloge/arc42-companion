/**
 * The system's style, unread (tool-package.md): `d2`, `d2 read-back`, `d2 preview` and the
 * previews of `changes` read a Subsystem documentation's system style without fetching, on
 * either Site through `system_checkout` in `arc42.local.yml`, and say the first reason that
 * applies when they cannot. Through `run`; the working directory is `work/` and a checkout of
 * the system's repository sits beside it, outside the run.
 */
import { existsSync } from "node:fs";
import { cp, mkdir, readFile, rm, writeFile } from "node:fs/promises";
import path from "node:path";

import { describe, expect, it } from "vitest";

import { cli, plainRecord, tempRoots } from "./unit.js";

const newRoot = tempRoots("arc42-system-style-");

const UNREAD = "the system's diagram style cannot be read: ";
const SYSTEM_REPO = "https://github.com/example/shop-system";
const STYLE = `classes: {
  subject: { shape: rectangle; style: { stroke-width: 3 } }
  external: { shape: rectangle; style: { stroke-dash: 4 } }
}
`;
const BODY = `payment: "Payment" {class: subject}
bank: "Bank" {class: external}
payment -> bank: "charges"
`;

/** Write each file (relative to `root`) with its text. */
async function write(root: string, files: Record<string, string>): Promise<void> {
  for (const [file, text] of Object.entries(files)) {
    await mkdir(path.dirname(path.join(root, file)), { recursive: true });
    await writeFile(path.join(root, file), text);
  }
}

/** A Setup record of `mode` under Antora, with chapters 1 and 3 on `index.adoc` and `context-and-scope.adoc`. */
function antoraRecord(mode: "system" | "subsystem", extra = ""): string {
  return plainRecord("asciidoc", false)
    .replace("mode: single-repo", `mode: ${mode}`)
    .replace(
      "  kind: plain\n  playbook: null",
      "  kind: antora\n  playbook: ../../antora-playbook.yml",
    )
    .replaceAll("01-introduction-and-goals.adoc", "index.adoc")
    .replaceAll("03-context-and-scope.adoc", "context-and-scope.adoc")
    .concat(extra);
}

const INTRO = "[[section-introduction-and-goals]]\n== Introduction and Goals\n\nPayment.\n";
const MD_INTRO =
  '<a id="section-introduction-and-goals"></a>\n# Introduction and Goals\n\nPayment.\n';

// ---------------------------------------------------------------------------------------
// Plain: the `system` pointer names the system's repository; the checkout is read for it.

const PLAIN_PAGE = "docs/payment/03-context-and-scope.md";

/** A plain Subsystem documentation in `work/` whose context diagram follows the Diagram guide. */
async function plainSubsystem(root: string, local: string | null = null): Promise<void> {
  const record = plainRecord("markdown", false)
    .replace("mode: single-repo", "mode: subsystem")
    .replace(
      "language: en",
      `language: en\nsystem:\n  repo: ${SYSTEM_REPO}\n  branch: main\n  path: docs/system`,
    );
  await write(path.join(root, "work"), {
    "docs/payment/arc42.yml": record,
    "docs/payment/01-introduction-and-goals.md": MD_INTRO,
    [PLAIN_PAGE]: `<a id="section-context-and-scope"></a>\n# Context and Scope\n\n\`\`\`d2\n# arc42:style begin\n# arc42:style end\n${BODY}\`\`\`\n`,
    ...(local === null ? {} : { "docs/payment/arc42.local.yml": `system_checkout: ${local}\n` }),
  });
}

/** The System documentation in the checkout `shop-system/` beside `work/`, with or without its style file. */
async function plainSystem(root: string, styled: boolean): Promise<void> {
  await write(path.join(root, "shop-system"), {
    "docs/system/arc42.yml": plainRecord("markdown", false).replace(
      "mode: single-repo",
      "mode: system",
    ),
    "docs/system/01-introduction-and-goals.md": MD_INTRO,
    ...(styled ? { "docs/system/diagram-style.d2": STYLE } : {}),
  });
}

const run = (root: string, ...args: string[]) => cli(path.join(root, "work"), ...args);

// ---------------------------------------------------------------------------------------
// Antora: the playbook names the system by a remote content source; the checkout stands in.

const ANTORA_PAGE = "docs/payment/modules/ROOT/pages/context-and-scope.adoc";
const SHOP_PARTIAL = "shop:ROOT:partial$diagram-style.d2";

/** A D2 block that includes the style partial `target`. */
const antoraDiagram = (id: string, target: string): string =>
  `[d2,${id}]\n----\ninclude::${target}[]\n${BODY}----\n`;

/**
 * An Antora Subsystem documentation in `work/` whose playbook lists itself locally and the
 * system's repository (and `others`) as remote content sources, branches named.
 */
async function antoraSubsystem(
  root: string,
  {
    local = null,
    diagrams = [antoraDiagram("context-payment", SHOP_PARTIAL)],
    others = [],
  }: {
    local?: string | null;
    diagrams?: readonly string[];
    others?: readonly string[];
  } = {},
): Promise<void> {
  const remote = [`${SYSTEM_REPO}.git`, ...others].map(
    (url) => `    - url: ${url}\n      branches: main\n      start_paths:\n        - docs/system\n`,
  );
  await write(path.join(root, "work"), {
    "antora-playbook.yml": `site:\n  title: Shop\ncontent:\n  sources:\n    - url: '.'\n      start_paths:\n        - docs/payment\n${remote.join("")}`,
    "docs/payment/antora.yml": "name: payment\nversion: ~\n",
    "docs/payment/arc42.yml": antoraRecord("subsystem"),
    "docs/payment/modules/ROOT/pages/index.adoc": INTRO,
    [ANTORA_PAGE]: `[[section-context-and-scope]]\n== Context and Scope\n\n${diagrams.join("\n")}`,
    ...(local === null ? {} : { "docs/payment/arc42.local.yml": `system_checkout: ${local}\n` }),
  });
}

/**
 * The System documentation, component `shop`, in the checkout `shop-system/`, with or
 * without its style partial, which its record names unless `recorded` is false.
 */
async function antoraSystem(
  root: string,
  styled: boolean,
  recorded: string | null = "diagram-style.d2",
): Promise<void> {
  await write(path.join(root, "shop-system"), {
    "docs/system/antora.yml": "name: shop\nversion: ~\n",
    "docs/system/arc42.yml": antoraRecord(
      "system",
      recorded === null ? "" : `diagram_style: ${recorded}\n`,
    ),
    "docs/system/modules/ROOT/pages/index.adoc": INTRO,
    ...(styled ? { "docs/system/modules/ROOT/partials/diagram-style.d2": STYLE } : {}),
  });
}

/** `d2 --json` validated every diagram of the page. */
function validated(out: string): boolean[] {
  // oxlint-disable-next-line typescript/no-unsafe-type-assertion -- the shape of the --json report
  const report = JSON.parse(out) as { diagrams: { validated: boolean; problems: unknown[] }[] };
  return report.diagrams.map((diagram) => diagram.validated && diagram.problems.length === 0);
}

/** Run `d2` on `page`: what it wrote, and whether the page is as it was. */
async function d2On(root: string, page: string) {
  const file = path.join(root, "work", page);
  const before = await readFile(file, "utf8");
  const result = await run(root, "d2", page);
  return { ...result, unchanged: (await readFile(file, "utf8")) === before };
}

/** What `d2` gives when it stops for `why`: a usage error, nothing written. */
const stopped = (why: string) => ({ code: 2, out: "", err: `${UNREAD}${why}\n`, unchanged: true });

describe("d2 stops with the first why that applies and writes nothing", () => {
  it("a plain unit whose system only a fetch reaches names the repository and system_checkout", async () => {
    const root = await newRoot();
    await plainSubsystem(root);

    expect(await d2On(root, PLAIN_PAGE)).toEqual(
      stopped(
        `the System documentation is not on this machine and this command does not fetch ${SYSTEM_REPO}; name a local checkout of its repository as system_checkout in arc42.local.yml beside arc42.yml`,
      ),
    );
  });

  it("a system_checkout that names no folder is named as written", async () => {
    const root = await newRoot();
    await plainSubsystem(root, "../../../nowhere");

    expect(await d2On(root, PLAIN_PAGE)).toEqual(
      stopped("system_checkout ../../../nowhere in arc42.local.yml is no folder"),
    );
  });

  it("a checkout without the pointer's path gives the resolution's own reason", async () => {
    const root = await newRoot();
    await plainSubsystem(root, "../../../shop-system");
    await mkdir(path.join(root, "shop-system"));
    const checkout = path.join(root, "shop-system");

    expect(await d2On(root, PLAIN_PAGE)).toEqual(
      stopped(`docs/system does not exist in the local checkout ${checkout}`),
    );
  });

  it("a reached System documentation without a style file says so", async () => {
    const root = await newRoot();
    await plainSubsystem(root, "../../../shop-system");
    await plainSystem(root, false);

    expect(await d2On(root, PLAIN_PAGE)).toEqual(
      stopped("the System documentation has no diagram style file"),
    );
  });

  it("a subsystem whose system records no diagram style stops with the system's message", async () => {
    const root = await newRoot();
    await antoraSubsystem(root, { local: "../../../shop-system" });
    await antoraSystem(root, true, null);

    expect(await d2On(root, ANTORA_PAGE)).toEqual(
      stopped(
        "the System documentation records no diagram style; run arc42-setup in it (CR-STY-16)",
      ),
    );
  });

  it("a subsystem whose system records none stops: the system has no diagram style file", async () => {
    const root = await newRoot();
    await antoraSubsystem(root, { local: "../../../shop-system" });
    await antoraSystem(root, true, "none");

    expect(await d2On(root, ANTORA_PAGE)).toEqual(
      stopped("the System documentation has no diagram style file"),
    );
  });

  it("an Antora unit without a checkout names every remote content source", async () => {
    const root = await newRoot();
    await antoraSubsystem(root, { others: ["https://github.com/example/station.git"] });

    expect(await d2On(root, ANTORA_PAGE)).toEqual(
      stopped(
        `the System documentation is not on this machine and this command does not fetch ${SYSTEM_REPO}.git, https://github.com/example/station.git; name a local checkout of its repository as system_checkout in arc42.local.yml beside arc42.yml`,
      ),
    );
  });

  it("an Antora checkout that holds no System documentation says where it looked", async () => {
    const root = await newRoot();
    await antoraSubsystem(root, { local: "../../../shop-system" });
    await write(path.join(root, "shop-system"), { "docs/other/README.md": "Not the system.\n" });
    const checkout = path.join(root, "shop-system");

    expect(await d2On(root, ANTORA_PAGE)).toEqual(
      stopped(
        `${checkout} holds no unit with mode system at the start paths of the playbook's remote content sources`,
      ),
    );
  });

  it("an Antora partial the system's component does not hold is named as included", async () => {
    const root = await newRoot();
    await antoraSubsystem(root, { local: "../../../shop-system" });
    await antoraSystem(root, false);

    expect(await d2On(root, ANTORA_PAGE)).toEqual(
      stopped(`${SHOP_PARTIAL} does not exist in the System documentation`),
    );
  });

  it("an Antora system_checkout that names no folder is named as written", async () => {
    const root = await newRoot();
    await antoraSubsystem(root, { local: "~/../no-such-checkout-here" });

    expect(await d2On(root, ANTORA_PAGE)).toEqual(
      stopped("system_checkout ~/../no-such-checkout-here in arc42.local.yml is no folder"),
    );
  });
});

describe("system_checkout reaches the system's style without a fetch", () => {
  it("on a plain Site, d2 validates with the system's style", async () => {
    const root = await newRoot();
    await plainSubsystem(root, "../../../shop-system");
    await plainSystem(root, true);

    const result = await run(root, "d2", PLAIN_PAGE, "--json");

    expect(result.code).toBe(0);
    expect(validated(result.out)).toEqual([true]);
    expect(await readFile(path.join(root, "work", PLAIN_PAGE), "utf8")).toContain(STYLE);
  });

  it("under Antora, d2 and d2 read-back read the partial from the checkout", async () => {
    const root = await newRoot();
    await antoraSubsystem(root, { local: "../../../shop-system" });
    await antoraSystem(root, true);

    const result = await run(root, "d2", ANTORA_PAGE, "--json");
    const readBack = await run(root, "d2", "read-back", ANTORA_PAGE);

    expect(result.code).toBe(0);
    expect(validated(result.out)).toEqual([true]);
    expect(readBack.code).toBe(0);
    expect(readBack.out).toContain("  Payment [payment] → Bank [bank]: charges\n");
  });

  it("under Antora, the first remote source that leads to the system in the checkout is its repository", async () => {
    const root = await newRoot();
    await antoraSubsystem(root, { local: "../../../shop-system" });
    await antoraSystem(root, true);
    // A remote source of another repository comes first; its start path leads nowhere there.
    const playbook = path.join(root, "work", "antora-playbook.yml");
    const text = await readFile(playbook, "utf8");
    await writeFile(
      playbook,
      text.replace(
        `    - url: ${SYSTEM_REPO}.git`,
        `    - url: https://github.com/example/station\n      start_paths:\n        - docs/station\n    - url: ${SYSTEM_REPO}.git`,
      ),
    );

    const result = await run(root, "d2", ANTORA_PAGE, "--json");

    expect(result.code).toBe(0);
    expect(validated(result.out)).toEqual([true]);
  });

  it("under Antora, a local content source that holds the system comes before the checkout", async () => {
    const root = await newRoot();
    await antoraSubsystem(root, { local: "../../../shop-system" });
    await mkdir(path.join(root, "shop-system"));
    await antoraSystem(root, true);
    // The system moves into the working directory as a local source; the checkout is left empty.
    await cp(path.join(root, "shop-system", "docs"), path.join(root, "work", "docs"), {
      recursive: true,
    });
    await rm(path.join(root, "shop-system", "docs"), { recursive: true });
    const playbook = path.join(root, "work", "antora-playbook.yml");
    const text = await readFile(playbook, "utf8");
    await writeFile(
      playbook,
      text.replace("        - docs/payment\n", "        - docs/payment\n        - docs/system\n"),
    );

    const result = await run(root, "d2", ANTORA_PAGE, "--json");

    expect(result.code).toBe(0);
    expect(validated(result.out)).toEqual([true]);
  });
});

describe("the other helpers say the same why", () => {
  const notLocal = `${UNREAD}the System documentation is not on this machine and this command does not fetch ${SYSTEM_REPO}; name a local checkout of its repository as system_checkout in arc42.local.yml beside arc42.yml`;
  const antoraNotLocal = notLocal.replace(SYSTEM_REPO, `${SYSTEM_REPO}.git`);

  it("d2 read-back prints it on its style line, reports each diagram that includes the system's style not read with it, and keeps its exit code", async () => {
    const root = await newRoot();
    await antoraSubsystem(root);

    const text = await run(root, "d2", "read-back", ANTORA_PAGE);
    const json = await run(root, "d2", "read-back", ANTORA_PAGE, "--json");

    expect(text.code).toBe(0);
    expect(text.out).toContain(
      `style: ${antoraNotLocal}\nmodules/ROOT/pages/context-and-scope.adoc:4  context-payment\n  not read, ${antoraNotLocal}\nD2 `,
    );
    expect(JSON.parse(json.out)).toMatchObject({
      style: { reason: antoraNotLocal },
      diagrams: [{ kind: "skipped", reason: antoraNotLocal }],
      exit_code: 0,
    });
  });

  it("d2 read-back reads a Markdown fence with its own style block, as published, though the system's style is unread", async () => {
    const root = await newRoot();
    await plainSubsystem(root);

    const json = await run(root, "d2", "read-back", PLAIN_PAGE, "--json");

    expect(JSON.parse(json.out)).toMatchObject({
      diagrams: [{ kind: "read", counts: { shapes: 2, edges: 1 } }],
      exit_code: 0,
    });
  });

  it("d2 preview stops with it as a usage error and writes nothing", async () => {
    const root = await newRoot();
    await plainSubsystem(root);

    expect(await run(root, "d2", "preview", PLAIN_PAGE)).toEqual({
      code: 2,
      out: "",
      err: `${notLocal}\n`,
    });
    expect(existsSync(path.join(root, "work", ".arc42"))).toBe(false);
  });

  it("changes --preview gives a diagram that includes the system's style no preview, with it as the not-rendered reason", async () => {
    const root = await newRoot();
    await antoraSubsystem(root);
    const page = await readFile(path.join(root, "work", ANTORA_PAGE), "utf8");
    const copy = "proposed/context-and-scope.adoc";
    await write(path.join(root, "work"), { [copy]: page.replace('"charges"', '"pays"') });

    const result = await run(
      root,
      "changes",
      ANTORA_PAGE,
      "--proposed",
      copy,
      "--json",
      "--preview",
    );

    expect(result.code).toBe(0);
    expect(JSON.parse(result.out)).toMatchObject({
      files: [
        { items: [{ kind: "diagram", preview: { rendered: false, reason: antoraNotLocal } }] },
      ],
    });
  });
});
