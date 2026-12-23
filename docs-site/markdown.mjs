/** Markdown as GitHub reads it. */
import { markdownToMdast } from "satteri";

/** The syntax tree of a page, each node with its position in the text. */
export const parseMarkdown = (text) =>
  markdownToMdast(text, { features: { gfm: true, frontmatter: false } });
