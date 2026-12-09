/**
 * CR-BP-07 Pasted config or repository file: a long code block in a configuration language,
 * or a block whose text equals a file git tracks in the repository that holds the unit. The
 * page should link the file instead. D2 blocks are diagrams and are not read.
 */
import { codeBlocks } from "../../domain/index.js";
import { defineRule, OWNER_OF_THE_PAGE } from "../rule.js";

/** A configuration block longer than this many lines counts as pasted. */
const MAX_CONFIG_LINES = 10;

/** The language tags of configuration files. */
const CONFIG_LANGUAGES: ReadonlySet<string> = new Set([
  "yaml",
  "yml",
  "json",
  "toml",
  "xml",
  "ini",
  "properties",
  "hcl",
  "dockerfile",
]);

export default defineRule({
  id: "CR-BP-07",
  severity: "info",
  title: "Pasted config or repository file",
  owner: OWNER_OF_THE_PAGE,
  check({ unit, finding }) {
    return codeBlocks(unit).flatMap(({ page, line, language, lines, copyOf }) => {
      const where = { file: page, line };
      if (copyOf !== null) {
        return [finding(`the block repeats ${copyOf}, a file git tracks: link it instead`, where)];
      }
      if (lines > MAX_CONFIG_LINES && CONFIG_LANGUAGES.has(language)) {
        return [
          finding(
            `a ${language} block of ${lines} lines pasted into the page: link the file instead`,
            where,
          ),
        ];
      }
      return [];
    });
  },
});
