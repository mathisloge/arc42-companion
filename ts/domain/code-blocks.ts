/**
 * The code blocks of a unit's pages, as CR-BP-07 reads them: their language tag, their
 * length and their text. D2 blocks are diagrams and are left out.
 */
import type { DocumentationUnit } from "../workspace/index.js";
import { perUnit } from "./memo.js";

/** A code block of a page, other than a D2 diagram. */
export interface CodeBlock {
  /** The page, relative to the unit folder. */
  readonly page: string;
  /** The line of its opening fence. */
  readonly line: number;
  /** Its language tag or block style, in lower case; empty when it has none. */
  readonly language: string;
  /** How many lines it holds. */
  readonly lines: number;
  /**
   * The file git tracks in the repository that holds the unit whose text it equals,
   * relative to the unit folder; null when none does or the unit is in no git repository.
   */
  readonly copyOf: string | null;
}

/** The code blocks of a unit, in page and line order. */
export const codeBlocks = perUnit((unit: DocumentationUnit): readonly CodeBlock[] =>
  [...unit.pages].flatMap(([page, { sourceBlocks }]) =>
    sourceBlocks
      .filter(({ style }) => style.toLowerCase() !== "d2")
      .map(({ line, style, text }) => ({
        page,
        line,
        language: style.toLowerCase(),
        lines: text.replace(/\n$/u, "").split("\n").length,
        copyOf: unit.repository?.fileEqualTo(text) ?? null,
      })),
  ),
);
