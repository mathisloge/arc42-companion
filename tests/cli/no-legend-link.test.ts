/**
 * No 1.4, no legend link (conventions-and-diagrams.md section 3): while the unit records 1.4
 * `absent`, a skill writes no Notation line under its diagrams, and the check, run through
 * `run`, asks for none.
 */
import { mkdir, readFile, writeFile } from "node:fs/promises";
import path from "node:path";

import { expect, it } from "vitest";

import { cli, plainRecord, tempRoots } from "../d2/unit.js";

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

The Shop sells goods to customers.
`;

/** Chapter 3 with a context and a technical context diagram, neither followed by a Notation line. */
function contextPage(style: string): string {
  const fence = (body: string): string =>
    `\`\`\`d2\n# arc42:style begin\n${style}# arc42:style end\n${body}\`\`\`\n`;
  return `<a id="section-context-and-scope"></a>
# Context and Scope

${fence(`shop: "Shop\\nsells goods to customers" { class: subject
  if-storefront: "Storefront" { shape: port }
}
customer: "Customer\\nbuys goods" { class: actor }
customer -> shop.if-storefront: "places orders" { class: key }
`)}
| Partner | Interface | Started by | Input | Output |
|---|---|---|---|---|
| <a id="cp-customer"></a>Customer | <a id="if-storefront"></a>Storefront | Customer | orders | — |

## Technical Context

${fence(`shop: "Shop\\nsells goods to customers" { class: subject
  if-storefront: "Storefront" { shape: port }
}
customer: "Customer\\nbuys goods" { class: actor }
customer -> shop.if-storefront: "places orders (HTTPS)" { class: key }
`)}
| Interface | Channel |
|---|---|
| [Storefront](#if-storefront) | HTTPS over the internet |
`;
}

const tempRoot = tempRoots("arc42-no-legend-link-");

it("a unit with 1.4 recorded absent gets no finding for diagrams without a Notation line", async () => {
  const root = await tempRoot();
  const unit = path.join(root, "docs", "system");
  const style = await readFile(SHARED_STYLE, "utf8");
  await mkdir(unit, { recursive: true });
  await writeFile(path.join(unit, "arc42.yml"), plainRecord("markdown", false));
  await writeFile(path.join(unit, "diagram-style.d2"), style);
  await writeFile(path.join(unit, "01-introduction-and-goals.md"), INTRO);
  await writeFile(path.join(unit, "03-context-and-scope.md"), contextPage(style));

  const { code, out, err } = await cli(root, "check", "--json");

  expect(err).toBe("");
  // oxlint-disable-next-line typescript/no-unsafe-type-assertion -- the shape of the --json report
  const { findings } = JSON.parse(out) as { findings: { rule: string }[] };
  // Only the record's own report of its absent chapters remains.
  expect(findings.map(({ rule }) => rule)).toEqual(["CR-SET-05"]);
  expect(code).toBe(0);
});
