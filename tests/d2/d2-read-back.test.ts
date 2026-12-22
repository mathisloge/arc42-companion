/**
 * `arc42-companion d2 read-back <page>`: the diagrams of a page read back as text from
 * D2's compiled graph, so the architect confirms what was drawn. Read-only, through `run`.
 */
import { mkdir, readFile, writeFile } from "node:fs/promises";
import path from "node:path";

import { expect, it } from "vitest";

import { run } from "../../ts/cli/index.js";
import { testIo } from "../cli/io.js";
import { plainRecord, tempRoots } from "./unit.js";

const STYLE = `classes: {
  subject: { shape: rectangle; style: { stroke-width: 3 } }
  actor: { shape: person }
}
`;
const MD_INTRO = `<a id="section-introduction-and-goals"></a>
# Introduction and Goals

The Shop sells goods.
`;
const ADOC_INTRO = `[[section-introduction-and-goals]]
== Introduction and Goals

The Shop sells goods.
`;
const MD_HEAD = `<a id="section-context-and-scope"></a>
# Context and Scope

The Shop talks to the payment provider.
`;
const ADOC_HEAD = `[[section-context-and-scope]]
== Context and Scope

The Shop talks to the payment provider.
`;
/** Every kind of edge, a container, a two-line label and a shape without an edge. */
const BODY = `customer: "Customer\\nbuys goods" {class: actor}
shop: "Shop" {
  class: subject
  payment: "Payment"
}
bank: "Bank"
customer -> shop: "orders goods"
shop.payment -- bank
shop <-> bank: ""
bank <- shop.payment: "settles"
audit: "Audit log"
`;
const BODY_READ = [
  "  5 shapes, 4 edges, 1 container",
  "  Customer [customer] → Shop [shop]: orders goods",
  "  Payment [shop.payment] — Bank [bank]: (no label)",
  "  Shop [shop] ↔ Bank [bank]: (no label)",
  "  Payment [shop.payment] → Bank [bank]: settles",
  "  Audit log [audit]",
];

const newRoot = tempRoots("arc42-read-back-");

/** A Markdown D2 fence with the style block. */
function fence(body: string): string {
  return `\`\`\`d2\n# arc42:style begin\n${STYLE}# arc42:style end\n${body}\`\`\`\n`;
}

/** An AsciiDoc D2 block with the style include. */
function block(id: string, body: string): string {
  return `[d2,${id}]\n----\ninclude::diagram-style.d2[]\n${body}----\n`;
}

/** A unit whose chapter 3 page holds `context`; returns the working directory and the page. */
async function unit(
  context: string,
  format: "markdown" | "asciidoc" = "markdown",
): Promise<{ root: string; page: string }> {
  const root = await newRoot();
  const extension = format === "markdown" ? "md" : "adoc";
  const folder = path.join(root, "docs", "system");
  await mkdir(folder, { recursive: true });
  await writeFile(path.join(folder, "arc42.yml"), plainRecord(format, false));
  await writeFile(
    path.join(folder, `01-introduction-and-goals.${extension}`),
    format === "markdown" ? MD_INTRO : ADOC_INTRO,
  );
  await writeFile(path.join(folder, `03-context-and-scope.${extension}`), context);
  await writeFile(path.join(folder, "diagram-style.d2"), STYLE);
  return { root, page: `docs/system/03-context-and-scope.${extension}` };
}

async function readBack(root: string, args: string[], loader?: Parameters<typeof testIo>[2]) {
  const io = testIo(root, undefined, loader);
  const code = await run(["d2", "read-back", ...args], io);
  return { code, out: io.out(), err: io.err() };
}

it("reads a Markdown diagram back: counts, one line per edge, then shapes without an edge", async () => {
  const context = `${MD_HEAD}\n${fence(BODY)}`;
  const { root, page } = await unit(context);

  const result = await readBack(root, [page]);

  expect(result.err).toBe("");
  expect(result.code).toBe(0);
  expect(result.out).toBe(
    [`03-context-and-scope.md:6  diagram 1`, ...BODY_READ, "D2 0.12.0", ""].join("\n"),
  );
  expect(await readFile(path.join(root, page), "utf8")).toBe(context);
});

it("reads an AsciiDoc diagram selected by --id and names it by its id", async () => {
  const context = `${ADOC_HEAD}\n${block("first", 'shop: "Shop"\n')}\n${block("context-shop", BODY)}`;
  const { root, page } = await unit(context, "asciidoc");

  const result = await readBack(root, [page, "--id", "context-shop"]);

  expect(result.code).toBe(0);
  expect(result.out).toBe(
    [`03-context-and-scope.adoc:12  context-shop`, ...BODY_READ, "D2 0.12.0", ""].join("\n"),
  );
  expect(await readFile(path.join(root, page), "utf8")).toBe(context);
});

it("a message inside a sequence diagram's group joins the actors, which count once", async () => {
  const body = `checkout: "Checkout" {
  layout: sequence
  customer: "Customer"
  payment: "Payment"
  customer -> payment: "pays"
  declined: "card declined" {
    shape: edge-group
    payment -> customer: "declines"
  }
}
`;
  const { root, page } = await unit(`${MD_HEAD}\n${fence(body)}`);

  const result = await readBack(root, [page]);

  expect(result.code).toBe(0);
  expect(result.out).toBe(
    [
      "03-context-and-scope.md:6  diagram 1",
      "  4 shapes, 2 edges, 1 container",
      "  Customer [checkout.customer] → Payment [checkout.payment]: pays",
      "  Payment [checkout.payment] → Customer [checkout.customer]: declines",
      "  Checkout [checkout]",
      "  card declined [checkout.declined]",
      "D2 0.12.0",
      "",
    ].join("\n"),
  );
});

it("a branch of a sequence diagram's group is read as a group, and no line D2 draws between branches is an edge", async () => {
  const body = `layout: sequence
customer: "Customer"
payment: "Payment"
customer -> payment: "pays"
outcome: "payment result" {
  shape: edge-group {branched: true}
  accepted: "card accepted" {
    payment -> customer: "confirms"
  }
  declined: "[card] declined" {
    payment -> customer: "declines"
  }
}
`;
  const { root, page } = await unit(`${MD_HEAD}\n${fence(body)}`);

  const result = await readBack(root, [page]);

  expect(result.err).toBe("");
  expect(result.out).toBe(
    [
      "03-context-and-scope.md:6  diagram 1",
      "  5 shapes, 3 edges, 1 container",
      "  Customer [customer] → Payment [payment]: pays",
      "  Payment [payment] → Customer [customer]: confirms",
      "  Payment [payment] → Customer [customer]: declines",
      "  payment result [outcome]",
      "  card accepted [outcome.accepted]",
      "  [card] declined [outcome.declined]",
      "D2 0.12.0",
      "",
    ].join("\n"),
  );
});

/** The context view and level 1 of the Shop: a port is drawn, but it is no shape. */
const PORTS = `shop: "Shop\\nsells goods" {
  class: subject
  if-storefront: "Storefront" {shape: port}
  if-card-payment: "Card payment" {shape: port}
}
payment-provider: "Payment provider" {class: external}
shop.if-card-payment -> payment-provider: "requests card payment (REST)"
`;

it("a port is counted apart, an end at it names its shape, and one without an edge is listed", async () => {
  const { root, page } = await unit(`${MD_HEAD}\n${fence(PORTS)}`);

  const result = await readBack(root, [page]);

  expect(result.err).toBe("");
  expect(result.out).toBe(
    [
      "03-context-and-scope.md:6  diagram 1",
      "  2 shapes, 1 edge, 0 containers, 2 ports",
      "  Shop · Card payment [shop.if-card-payment] → Payment provider [payment-provider]: requests card payment (REST)",
      "  Shop · Storefront [shop.if-storefront]",
      "D2 0.12.0",
      "",
    ].join("\n"),
  );
  expect(JSON.parse((await readBack(root, [page, "--json"])).out)).toMatchObject({
    diagrams: [
      {
        counts: { shapes: 2, edges: 1, containers: 0, ports: 2 },
        edges: [
          {
            from: { key: "shop.if-card-payment", label: "Shop · Card payment" },
            to: { key: "payment-provider", label: "Payment provider" },
          },
        ],
        unconnected: [{ key: "shop.if-storefront", label: "Shop · Storefront" }],
      },
    ],
  });
});

it("an edge at a boundary's port has no label by design, any other says it lacks one", async () => {
  const body = `shop: "Shop" {
  class: boundary
  if-card-payment: "Card payment" {shape: port}
  ordering: "Ordering" {
    if-refund: "Refund" {shape: port}
  }
  payment: "Payment"
  if-card-payment <- payment
  ordering.if-refund -> payment
}
`;
  const { root, page } = await unit(`${MD_HEAD}\n${fence(body)}`);

  const result = await readBack(root, [page]);

  expect(result.out).toBe(
    [
      "03-context-and-scope.md:6  diagram 1",
      "  3 shapes, 2 edges, 1 container, 2 ports",
      "  Payment [shop.payment] → Shop · Card payment [shop.if-card-payment]",
      "  Ordering · Refund [shop.ordering.if-refund] → Payment [shop.payment]: (no label)",
      "D2 0.12.0",
      "",
    ].join("\n"),
  );
});

it("a diagram D2 rejects is reported with D2's message, the others are still read: exit 1", async () => {
  const context = `${MD_HEAD}\n${fence('shop: "Shop" {\n')}\n${fence('shop: "Shop"\n')}`;
  const { root, page } = await unit(context);

  const result = await readBack(root, [page]);

  expect(result.code).toBe(1);
  expect(result.out).toBe(
    [
      "03-context-and-scope.md:6  diagram 1",
      "  03-context-and-scope.md:13  d2: maps must be terminated with }",
      "03-context-and-scope.md:16  diagram 2",
      "  1 shape, 0 edges, 0 containers",
      "  Shop [shop]",
      "D2 0.12.0",
      "",
    ].join("\n"),
  );
  expect(await readFile(path.join(root, page), "utf8")).toBe(context);
});

it("a diagram that includes other files is not read and fails nothing", async () => {
  const context = `${ADOC_HEAD}\n${block("context-shop", 'include::other.d2[]\nshop: "Shop"\n')}`;
  const { root, page } = await unit(context, "asciidoc");

  const result = await readBack(root, [page]);

  expect(result.code).toBe(0);
  expect(result.out).toBe(
    [
      "03-context-and-scope.adoc:6  context-shop",
      "  not read, it includes other files",
      "D2 0.12.0",
      "",
    ].join("\n"),
  );
  expect(JSON.parse((await readBack(root, [page, "--json"])).out)).toMatchObject({
    diagrams: [{ id: "context-shop", kind: "skipped", reason: "it includes other files" }],
    exit_code: 0,
  });
});

it("a D2.js that cannot load is an environment error: exit 2", async () => {
  const { root, page } = await unit(`${MD_HEAD}\n${fence(BODY)}`);

  const result = await readBack(root, [page], () => Promise.reject(new Error("no wasm")));

  expect(result.code).toBe(2);
  expect(result.err).toContain("D2.js could not load");
});

it("--json gives the same as objects", async () => {
  const { root, page } = await unit(`${MD_HEAD}\n${fence("a -> b\nc\n")}`);

  const result = await readBack(root, [page, "--json"]);

  expect(result.code).toBe(0);
  expect(JSON.parse(result.out)).toEqual({
    page: "03-context-and-scope.md",
    d2: "0.12.0",
    style: null,
    exit_code: 0,
    diagrams: [
      {
        id: null,
        position: 1,
        line: 6,
        kind: "read",
        counts: { shapes: 3, edges: 1, containers: 0, ports: 0 },
        edges: [
          {
            from: { key: "a", label: "a" },
            to: { key: "b", label: "b" },
            kind: "directed",
            label: "",
            atBoundary: false,
          },
        ],
        unconnected: [{ key: "c", label: "c" }],
      },
    ],
  });
});

it("an id that names no diagram of the page is a usage error", async () => {
  const { root, page } = await unit(`${MD_HEAD}\n${fence(BODY)}`);

  const result = await readBack(root, [page, "--id", "missing"]);

  expect(result.code).toBe(2);
  expect(result.err).toContain("no diagram with id missing");
});

it("a style block with no end marker opens no block: the fence is read as written", async () => {
  const context = `${MD_HEAD}\n\`\`\`d2\n# arc42:style begin\n${STYLE}shop: "Shop" {class: subject}\n\`\`\`\n`;
  const { root, page } = await unit(context);

  const result = await readBack(root, [page]);

  expect(result.code).toBe(0);
  expect(result.out).toBe(
    [
      "03-context-and-scope.md:6  diagram 1",
      "  1 shape, 0 edges, 0 containers",
      "  Shop [shop]",
      "D2 0.12.0",
      "",
    ].join("\n"),
  );
});
