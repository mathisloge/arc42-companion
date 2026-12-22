/**
 * `arc42-entries.js` (documentation-structure.md section 13, Markdown): on a `styled`
 * Markdown site the script derives the classes AsciiDoc pages carry as roles. It runs here in
 * jsdom over the HTML a Markdown generator renders, exactly as shipped in the shared reference.
 */
import { readFileSync } from "node:fs";
import path from "node:path";

import { JSDOM } from "jsdom";
import { expect, it } from "vitest";

const SCRIPT = readFileSync(
  path.resolve(import.meta.dirname, "..", "..", "shared", "companion", "arc42-entries.js"),
  "utf8",
);

/** The page after the script has run on it. */
function styled(body: string): Document {
  const dom = new JSDOM(`<!DOCTYPE html><html><body>${body}</body></html>`, {
    runScripts: "outside-only",
    pretendToBeVisual: true,
  });
  dom.window.eval(SCRIPT);
  return dom.window.document;
}

function classesOf(document: Document, selector: string): string[] {
  return [...(document.querySelector(selector)?.classList ?? [])];
}

it("marks a goal block as an Entry of kind goal, and each Q42 code span as a tag", () => {
  const document = styled(`
    <p><a id="qg-01"></a></p>
    <h4>QG-01 Human safety</h4>
    <table>
      <thead><tr><th></th><th></th></tr></thead>
      <tbody>
        <tr><td>Statement</td><td>No Guest or Operator is harmed.</td></tr>
        <tr><td>Q42</td><td><code>#safe</code>, <code>#reliable</code>, <code>open</code></td></tr>
      </tbody>
    </table>`);

  expect(classesOf(document, "h4")).toEqual(["arc42-entry", "arc42-goal"]);
  expect(classesOf(document, "table")).toEqual(["arc42-fields", "arc42-goal"]);
  const codes = [...document.querySelectorAll("code")].map((code) => code.className);
  expect(codes).toEqual(["arc42-tag", "arc42-tag", ""]);
});

it("marks a strict table by its header Labels, and leaves another table alone", () => {
  const document = styled(`
    <table id="roles">
      <thead><tr><th>ID</th><th>Role</th><th>Concerns</th><th>Expectations</th></tr></thead>
      <tbody><tr><td>operator</td><td>Operator</td><td>Refilling</td><td>Procedures</td></tr></tbody>
    </table>
    <table id="other">
      <thead><tr><th>Name</th><th>Role</th></tr></thead>
      <tbody><tr><td>a</td><td>b</td></tr></tbody>
    </table>`);

  expect(classesOf(document, "#roles")).toEqual(["arc42-table", "arc42-stakeholder"]);
  expect(classesOf(document, "#other")).toEqual([]);
});

it.each([
  { header: ["Partner", "Interface", "Started by", "Input", "Output"], kind: "arc42-partner" },
  { header: ["Partner", "Input", "Output", "Interface"], kind: "arc42-partner" },
  { header: ["Interface", "Started by", "With", "Data"], kind: "arc42-interface" },
  { header: ["Interface", "From", "To", "Data"], kind: "arc42-interface" },
])("marks an interface table with the header $header as $kind", ({ header, kind }) => {
  const document = styled(`
    <table>
      <thead><tr>${header.map((name) => `<th>${name}</th>`).join("")}</tr></thead>
      <tbody><tr>${header.map(() => "<td>x</td>").join("")}</tr></tbody>
    </table>`);

  expect(classesOf(document, "table")).toEqual(["arc42-table", kind]);
});

it("keeps marking ADR chips: the value in its chip, the reason outside", () => {
  const document = styled(`
    <p><a id="adr-07"></a></p>
    <h4>ADR-07 Stop every pump on any Pod fault</h4>
    <table>
      <thead><tr><th></th><th></th></tr></thead>
      <tbody><tr><td>Status</td><td>rejected: the Pods cannot share a bus</td></tr></tbody>
    </table>`);

  const chip = document.querySelector("td span");
  expect(chip?.className).toBe("arc42-status status-rejected");
  expect(chip?.textContent).toBe("rejected");
  expect(chip?.parentElement?.textContent).toBe("rejected: the Pods cannot share a bus");
});

it("marks a constraint's detail block, the field list after its anchored title line, as an Entry of kind constraint", () => {
  const document = styled(`
    <p><a id="con-01"></a><strong>CON-01 Runs on a Raspberry Pi 4</strong></p>
    <ul>
      <li><strong>Background:</strong> The chassis is built around its GPIO layout.</li>
      <li><strong>Consequence:</strong> At most 4 GB RAM.</li>
    </ul>
    <p><a id="cp-lander"></a>Lander</p>
    <ul id="other"><li>Not an Entry.</li></ul>`);

  expect(classesOf(document, "ul")).toEqual(["arc42-entry", "arc42-constraint", "arc42-fields"]);
  expect(classesOf(document, "#other")).toEqual([]);
  expect(classesOf(document, "p")).toEqual([]);
});
