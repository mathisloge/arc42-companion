/**
 * The import rules of docs/architecture.md ("Modules" and "Guardrails in CI"): a module
 * imports only the modules its arrows reach, directly or through other modules; nothing
 * imports back up; no cycles; a Check rule in rules/catalogue/ imports only `rules` and
 * `domain`; tests reach the package only through `cli`.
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
    comment: `${module} imports only ${[...allowed].join(", ") || "no other module"} (docs/architecture.md, Modules).`,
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
      comment:
        "No import cycles; a type-only import leaves no import at run time and closes none (docs/architecture.md, Guardrails in CI).",
      severity: "error",
      from: {},
      to: { circular: true, viaOnly: { dependencyTypesNot: ["type-only"] } },
    },
    {
      name: "catalogue-reads-rules-and-domain",
      comment:
        "A Check rule imports only rules and domain (docs/architecture.md, Guardrails in CI).",
      severity: "error",
      from: { path: "^ts/rules/catalogue/" },
      to: { path: "^ts/", pathNot: "^ts/(rules|domain)/" },
    },
    {
      name: "modules-only",
      comment: "Package code lives in the module folders of docs/architecture.md.",
      severity: "error",
      from: { path: "^ts/" },
      to: { path: "^(ts/[^/]+$|tests/)" },
    },
    {
      name: "tests-through-run",
      comment: "Tests use the package only through cli (docs/architecture.md, Testing).",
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
