/**
 * CR-LNK-11 AsciiDoc heading has one block anchor. A heading, or another block (a
 * constraint's detail block), with more than one block anchor above it renders only the
 * last, so links to the others break: reported at the heading or the block, naming every
 * block anchor but the last that differs from it. Inline anchors in the title are none; a format
 * that renders every anchor line (Markdown) gives its headings no block anchors.
 */
import { defineRule, OWNER_OF_THE_PAGE } from "../rule.js";

export default defineRule({
  id: "CR-LNK-11",
  severity: "error",
  title: "AsciiDoc heading has one block anchor",
  owner: OWNER_OF_THE_PAGE,
  check({ unit, finding }) {
    const blocks = [...unit.pages].flatMap(([file, page]) =>
      page.stackedAnchors.flatMap(({ line, anchors }) => {
        const kept = anchors.at(-1)?.id;
        const lost = [...new Set(anchors.map(({ id }) => id))].filter((id) => id !== kept);
        if (lost.length === 0) return [];
        const verb = lost.length === 1 ? "does" : "do";
        return [
          finding(
            `the block has more than one block anchor and only the last (${kept ?? ""}) renders: ` +
              `${lost.join(", ")} ${verb} not; keep one id on the block`,
            { file, line },
          ),
        ];
      }),
    );
    const headings = [...unit.pages].flatMap(([file, page]) =>
      page.headings.flatMap(({ text, line, blockAnchors }) => {
        const lost = blockAnchors.slice(0, -1).map(({ id }) => id);
        if (lost.length === 0) return [];
        const verb = lost.length === 1 ? "does" : "do";
        return [
          finding(
            `heading "${text}" has more than one block anchor and only the last renders: ` +
              `${lost.join(", ")} ${verb} not; keep the fixed anchor above the heading and ` +
              "write each other id inline at the start of the title",
            { file, line },
          ),
        ];
      }),
    );
    return [...headings, ...blocks];
  },
});
