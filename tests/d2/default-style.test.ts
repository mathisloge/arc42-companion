/**
 * The default style exists twice: `shared/companion/diagram-style.d2`, which `arc42-setup`
 * copies into a unit, and the tool's built-in default style, which a unit without a style
 * file follows (packaging-and-releases.md section 3). Through `run`: a bridge rendered with
 * the copied file stays current once the file is gone, because both styles hash alike.
 */
import { mkdir, readFile, rm, writeFile } from "node:fs/promises";
import path from "node:path";

import { expect, it } from "vitest";

import { cli, plainRecord, tempRoots } from "./unit.js";

const SHARED_STYLE = path.join(
  import.meta.dirname,
  "..",
  "..",
  "shared",
  "companion",
  "diagram-style.d2",
);

const INTRO = `<a id="section-introduction-and-goals"></a>
# Introduction and Goals

The Shop sells goods.
`;
const CONTEXT = `<a id="section-context-and-scope"></a>
# Context and Scope

The Shop talks to the payment provider.

<!-- arc42:d2 begin id=context-shop src=000000000000 -->
![Context of the shop](diagrams/context-shop.svg)

<details><summary>D2 source</summary>

\`\`\`d2
shop: "Shop" {class: subject}
payment-provider: "Payment provider" {class: external}
shop -> payment-provider: "card payment" {class: key}
\`\`\`

</details>
<!-- arc42:d2 end -->
`;
const PAGE = "docs/system/03-context-and-scope.md";
const DEPLOYMENT = `<a id="section-context-and-scope"></a>
# Context and Scope

<!-- arc42:d2 begin id=deployment src=000000000000 -->
![Deployment of the shop](diagrams/deployment.svg)

<details><summary>D2 source</summary>

\`\`\`d2
server: "Server" {class: node}
\`\`\`

</details>
<!-- arc42:d2 end -->
`;

const tempRoot = tempRoots("arc42-default-style-");

/** A plain unit with the bridge on, holding `context` as its chapter 3 page. */
async function bridgeUnit(context: string): Promise<{ root: string; folder: string }> {
  const root = await tempRoot();
  const folder = path.join(root, "docs", "system");
  await mkdir(folder, { recursive: true });
  await writeFile(path.join(folder, "arc42.yml"), plainRecord("markdown", true));
  await writeFile(path.join(folder, "01-introduction-and-goals.md"), INTRO);
  await writeFile(path.join(root, PAGE), context);
  return { root, folder };
}

it("the built-in default style equals the style file arc42-setup copies", async () => {
  const { root, folder } = await bridgeUnit(CONTEXT);
  await writeFile(path.join(folder, "diagram-style.d2"), await readFile(SHARED_STYLE, "utf8"));
  expect((await cli(root, "d2", PAGE)).code).toBe(0);

  await rm(path.join(folder, "diagram-style.d2"));
  const verified = await cli(root, "bridge", "verify");

  expect(verified.out).not.toContain("stale");
  expect(verified.code).toBe(0);
});

it("a unit without a style file draws with the default style: filled subject, visible boundary, bold key label, own palettes for light and dark", async () => {
  const { root, folder } = await bridgeUnit(
    CONTEXT.replace(
      "shop -> payment-provider",
      'warehouse: "Warehouse" {class: boundary; stock: "Stock" {class: block}}\nshop -> payment-provider',
    ),
  );

  expect((await cli(root, "d2", PAGE)).code).toBe(0);

  const svg = await readFile(path.join(folder, "diagrams", "context-shop.svg"), "utf8");
  expect(svg).toMatch(/<rect[^>]*fill="#0f766e"/iu); // the subject is the filled block
  const boundary = /<rect[^>]*stroke="#0d9488"[^>]*stroke-dasharray[^>]*>/iu.exec(svg)?.[0];
  expect(boundary).toBeDefined();
  expect(boundary).not.toContain("opacity"); // D2 0.11 drew it at 30 %
  expect(svg).toMatch(/<path[^>]*stroke="#0d9488"[^>]*stroke-width:\s?3/iu); // the key edge
  expect(svg).toMatch(/<text[^>]*class="text-bold[^>]*>card payment/u);
  expect(svg).toContain("#172033"); // N1 of the light palette
  expect(svg).toContain("#e8edf5"); // N1 of the dark palette
});

it("the default style draws a deployment node as a 3D box, which a cylinder is not", async () => {
  const { root, folder } = await bridgeUnit(DEPLOYMENT);
  await writeFile(path.join(folder, "diagram-style.d2"), await readFile(SHARED_STYLE, "utf8"));

  expect((await cli(root, "d2", PAGE)).code).toBe(0);

  const svg = await readFile(path.join(folder, "diagrams", "deployment.svg"), "utf8");
  expect(svg).toContain("<polygon"); // the side and top faces of the box
  expect(svg).not.toMatch(/ C \d/u); // a cylinder is drawn with curves
});
