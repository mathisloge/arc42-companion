/**
 * The import rules of docs/architecture/08-concepts.md ("Imports point one way"): a module
 * imports only the modules its arrows reach, directly or through other modules; nothing
 * imports back up; no cycles; a Check rule in rules/catalogue/ imports only `rules` and
 * `domain`; tests reach the package only through `cli`; the review-pane mod (`hooks/`) reaches
 * it only through a type-only import of the review view's types, which import nothing.
 */

/**
 * The arrows of the module diagram: each module and the modules it may import directly.
 * @type {Record<string, string[]>}
 */
const ARROWS = {
  cli: ["commands"],
  commands: ["workspace", "engine", "report", "domain", "diagrams", "q42"],
  engine: ["rules", "workspace"],
  report: ["engine", "workspace"],
  rules: ["domain", "q42"],
  domain: ["document", "labels", "workspace", "entries"],
  workspace: ["document", "diagrams", "labels", "entries"],
  document: [],
  labels: [],
  entries: [],
  diagrams: ["document"],
  q42: [],
};

/**
 * Every module an arrow path from `module` reaches.
 * @param {string} module
 * @param {Set<string>} [seen]
 * @returns {Set<string>}
 */
function reachable(module, seen = new Set()) {
  for (const next of ARROWS[module]) {
    if (!seen.has(next)) {
      seen.add(next);
      reachable(next, seen);
    }
  }
  return seen;
}

const MODULES = Object.keys(ARROWS);

const arrowRules = MODULES.map((module) => {
  const allowed = reachable(module);
  const forbidden = MODULES.filter((other) => other !== module && !allowed.has(other));
  return {
    name: `arrows-from-${module}`,
    comment: `${module} imports only ${[...allowed].join(", ") || "no other module"} (docs/architecture/08-concepts.md, Imports point one way).`,
    severity: "error",
    from: { path: `^ts/${module}/` },
    to: { path: forbidden.length > 0 ? `^ts/(${forbidden.join("|")})/` : "^$" },
  };
});

module.exports = {
  forbidden: [
    ...arrowRules,
    {
      name: "no-circular",
      comment: "No import cycles (docs/architecture/08-concepts.md, Imports point one way).",
      severity: "error",
      from: {},
      to: { circular: true },
    },
    {
      name: "catalogue-reads-rules-and-domain",
      comment:
        "A Check rule imports only rules and domain (docs/architecture/08-concepts.md, Imports point one way).",
      severity: "error",
      from: { path: "^ts/rules/catalogue/" },
      to: { path: "^ts/", pathNot: "^ts/(rules|domain)/" },
    },
    {
      name: "modules-only",
      comment:
        "Package code lives in the module folders of docs/architecture/05-building-block-view.md.",
      severity: "error",
      from: { path: "^ts/" },
      to: { path: "^(ts/[^/]+$|tests/)" },
    },
    {
      name: "hooks-reach-only-the-view-types",
      comment:
        "The review-pane mod reaches the tool package only through the review view's types (docs/architecture/05-building-block-view.md, Review pane; ADR 0028).",
      severity: "error",
      from: { path: "^hooks/" },
      to: { path: "^ts/", pathNot: "^ts/commands/review-view\\.ts$" },
    },
    {
      name: "hooks-reach-the-view-types-once",
      comment:
        "Only draw-view.ts reaches the review view's types; the rest of the mod takes them from it (ADR 0028).",
      severity: "error",
      from: { path: "^hooks/", pathNot: "^hooks/draw-view\\.ts$" },
      to: { path: "^ts/" },
    },
    // An inline `import { type … }` would leave a side-effect import behind: the oxlint rule
    // `typescript/no-import-type-side-effects` fails that form in `hooks/`.
    {
      name: "hooks-import-the-view-types-by-type",
      comment:
        "The mod imports the view's types with `import type`, erased before it runs, so the installed plugin needs no ts/ (ADR 0028).",
      severity: "error",
      from: { path: "^hooks/" },
      to: { path: "^ts/commands/review-view\\.ts$", dependencyTypesNot: ["type-only"] },
    },
    {
      name: "view-types-import-nothing",
      comment:
        "The module of the review view's types holds only types and imports nothing (ADR 0028).",
      severity: "error",
      from: { path: "^ts/commands/review-view\\.ts$" },
      to: {},
    },
    {
      name: "tests-through-run",
      comment:
        "Tests use the package only through cli (docs/architecture/08-concepts.md, Tested through run).",
      severity: "error",
      from: { path: "^tests/" },
      to: { path: "^ts/", pathNot: "^ts/cli/index\\.ts$" },
    },
  ],
  options: {
    doNotFollow: { path: "node_modules" },
    // TypeScript 7.0 has no compiler API dependency-cruiser can use, so swc parses the sources.
    parser: "swc",
    tsPreCompilationDeps: true,
    tsConfig: { fileName: "tsconfig.json" },
  },
};
