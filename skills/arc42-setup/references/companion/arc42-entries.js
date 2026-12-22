/*
 * arc42-entries.js: the Markdown script of the arc42-companion entry stylesheet (ADR 0025).
 *
 * Markdown sources carry no presentation markup, so on a published Markdown site this script
 * adds the classes arc42-entries.css styles, derived from what the page already shows:
 *
 * - the Entry kind from the anchor prefix (`<a id="adr-07"></a>` before the heading);
 * - the field from the Label in the first column of the Entry's two-column table;
 * - the chip from the literal value (`rejected: <reason>` keeps its reason outside the chip);
 * - a strict table's kind from its header row (`ID | Role | …` is a stakeholder table);
 * - a Q42 tag (`#safe`) from a code span in the Q42 field.
 *
 * Without JavaScript the page shows plain tables. Written by arc42-setup from the plugin's
 * default; you own this file now. In a Subsystem documentation that builds its own site, keep
 * it an exact copy of the system's.
 */
(() => {
  if (typeof document === "undefined") return; // server-side rendering (Docusaurus)

  // arc42:entry-kinds begin
  // Generated from the tool's Entry kinds by scripts/entry-kinds-script.mjs: do not edit.

  /** The block role of each Entry kind written as a block, by anchor prefix. */
  const KINDS = {
    qg: "goal",
    con: "constraint",
    sa: "approach",
    bb: "block",
    rs: "runtime",
    concept: "concept",
    adr: "adr",
    qs: "scenario",
    risk: "risk",
  };

  /** Anchor prefixes that open no Entry written as a block; any other `<prefix>-<n>` with a Status field is an adopted ADR (`sys-014`). */
  const NOT_ENTRIES = new Set(["sh", "cp", "if", "node", "term", "section"]);
  // arc42:entry-kinds end

  /**
   * The field Labels, lower case, by field class. When the document is not in English, add
   * its Labels, for example `status: ["status"], priority: ["priority", "priorität"]`.
   */
  const LABELS = {
    status: ["status"],
    kind: ["kind"],
    state: ["state"],
    headline: ["headline"],
    priority: ["priority"],
    q42: ["q42"],
  };

  /**
   * The strict tables by kind: the Labels their header row starts with, lower case. When the
   * document is not in English, add its Labels as a further list, for example
   * `stakeholder: [["id", "role"], ["id", "rolle"]]`.
   */
  const TABLES = {
    goal: [["rank", "goal", "statement"]],
    tradeoff: [["pair", "trade-off"]],
    "subsystem-goal": [["goal", "how"]],
    stakeholder: [["id", "role"]],
    "system-stakeholder": [["stakeholder", "concerns here"]],
    constraint: [["id", "constraint"]],
    partner: [
      ["partner", "interface", "started by"],
      ["partner", "input", "output"],
    ],
    interface: [
      ["interface", "started by"],
      ["interface", "from", "to"],
    ],
    node: [["node", "runs"]],
    "fitness-function": [["fitness function", "scenarios"]],
    term: [["term", "definition"]],
    "q42-tag": [["own tag", "q42 tag"]],
  };

  /** The chip fields of each Entry kind and their closed vocabularies. */
  const CHIPS = {
    adr: { status: ["proposed", "accepted", "rejected", "superseded", "deprecated"] },
    scenario: {
      kind: ["usage", "change", "failure"],
      state: ["open", "proposed", "agreed", "withdrawn"],
      headline: ["yes"],
    },
    risk: {
      kind: ["risk", "debt"],
      priority: ["high", "medium", "low"],
      status: ["open", "mitigated", "accepted", "occurred", "closed"],
    },
  };

  const DONE = "data-arc42-entry";
  const HEADING = /^H[1-6]$/u;
  const LIST = /^(UL|OL|DL)$/u;
  const NUMBERED = /^[a-z][a-z0-9]*-\d+$/u;

  const fieldOf = (label) => {
    const text = label.trim().toLowerCase();
    return Object.keys(LABELS).find((field) => LABELS[field].includes(text)) ?? null;
  };

  /** The Entry's field table: the first table after its heading, before the next heading. */
  const tableAfter = (heading) => {
    for (let node = heading.nextElementSibling; node; node = node.nextElementSibling) {
      if (HEADING.test(node.tagName)) return null;
      const table = node.tagName === "TABLE" ? node : node.querySelector("table");
      if (table) return table;
    }
    return null;
  };

  /**
   * The heading an anchor names: a numbered heading id itself (`adr-07`), or the next heading
   * after the anchor (or the paragraph holding only the anchor).
   */
  const headingOf = (anchor) => {
    if (HEADING.test(anchor.tagName)) return NUMBERED.test(anchor.id) ? anchor : null;
    const parent = anchor.parentElement;
    const block = parent?.tagName === "P" && parent.textContent.trim() === "" ? parent : anchor;
    for (let node = block.nextElementSibling; node; node = node.nextElementSibling) {
      if (HEADING.test(node.tagName)) return node;
      if (node.textContent.trim() !== "") return null;
    }
    return null;
  };

  const rowsOf = (table) =>
    [...table.querySelectorAll("tbody tr")]
      .filter((row) => row.children.length === 2)
      .map((row) => ({ field: fieldOf(row.children[0].textContent), cell: row.children[1] }));

  /** Wrap the leading word of a value cell in a chip, when it is one of the field's values. */
  // oxlint-disable-next-line unicorn/consistent-function-scoping -- the wrapper keeps a classic script's names out of the page's global scope
  const chip = (cell, field, values) => {
    const first = cell.firstChild;
    if (first?.nodeType !== Node.TEXT_NODE) return;
    const match = /^(\s*)([A-Za-z]+)/u.exec(first.nodeValue);
    const value = match?.[2].toLowerCase();
    if (!match || !values.includes(value)) return;
    const word = first.splitText(match[1].length);
    word.splitText(match[2].length);
    const span = document.createElement("span");
    span.className = `arc42-${field} ${field}-${value}`;
    cell.replaceChild(span, word);
    span.append(word);
  };

  /**
   * An Entry whose block is its field list (a constraint's detail block): the anchor opens the
   * paragraph of its title line, and the list right after that paragraph is the Entry.
   */
  const markFieldList = (anchor, kind) => {
    const title = anchor.parentElement;
    if (title?.tagName !== "P" || title.firstElementChild !== anchor) return;
    const list = title.nextElementSibling;
    if (!list || !LIST.test(list.tagName) || list.hasAttribute(DONE)) return;
    list.setAttribute(DONE, "");
    list.classList.add("arc42-entry", `arc42-${kind}`, "arc42-fields");
  };

  const mark = (anchor) => {
    const id = anchor.id.toLowerCase();
    const prefix = id.split("-")[0];
    const heading = headingOf(anchor);
    if (!heading && KINDS[prefix]) markFieldList(anchor, KINDS[prefix]);
    if (!heading || heading.hasAttribute(DONE)) return;
    const table = tableAfter(heading);
    const rows = table ? rowsOf(table) : [];
    let kind = KINDS[prefix];
    if (!kind && NUMBERED.test(id) && !NOT_ENTRIES.has(prefix)) {
      kind = rows.some((row) => row.field === "status") ? "adr" : undefined;
    }
    if (!kind) return;
    heading.setAttribute(DONE, "");
    heading.classList.add("arc42-entry", `arc42-${kind}`);
    if (!table || rows.length === 0) return;
    table.classList.add("arc42-fields", `arc42-${kind}`);
    const chips = CHIPS[kind] ?? {};
    for (const { field, cell } of rows) {
      if (field && chips[field]) chip(cell, field, chips[field]);
      if (field === "q42") {
        for (const code of cell.querySelectorAll("code")) {
          if (code.textContent.trim().startsWith("#")) code.classList.add("arc42-tag");
        }
      }
    }
  };

  /** Mark a strict table by its header row: `arc42-table arc42-<kind>`. */
  const markTable = (table) => {
    if (table.hasAttribute(DONE)) return;
    const header = [...(table.querySelector("thead tr")?.children ?? [])].map((cell) =>
      cell.textContent.trim().toLowerCase(),
    );
    const kind = Object.keys(TABLES).find((name) =>
      TABLES[name].some((labels) => labels.every((label, index) => header[index] === label)),
    );
    if (!kind) return;
    table.setAttribute(DONE, "");
    table.classList.add("arc42-table", `arc42-${kind}`);
  };

  const markAll = () => {
    for (const anchor of document.querySelectorAll("[id]")) mark(anchor);
    for (const table of document.querySelectorAll("table")) markTable(table);
  };

  // Sites that render pages on the client (Docusaurus, MkDocs instant loading) replace the
  // page without a reload: mark again whenever the content changes.
  let pending = false;
  const schedule = () => {
    if (pending) return;
    pending = true;
    requestAnimationFrame(() => {
      pending = false;
      markAll();
    });
  };

  const start = () => {
    markAll();
    new MutationObserver(schedule).observe(document.body, { childList: true, subtree: true });
  };

  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", start);
  else start();
})();
