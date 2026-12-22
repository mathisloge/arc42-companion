/**
 * The page format each Site needs (docs/architecture/05-building-block-view.md, Page formats): Antora pages are
 * AsciiDoc, so the Setup record allows no other `format` with `site.kind: antora`; a plain
 * Site takes any format (null). Kept apart from `antora.ts` so the Setup record can ask
 * without importing a Site, which reads the record.
 */
import type { FormatName } from "../../document/index.js";
import type { SiteKind } from "./kinds.js";

/** The format a Site of each kind needs; null when it takes any. */
export const FORMAT_NEEDED_BY: Readonly<Record<SiteKind, FormatName | null>> = {
  plain: null,
  antora: "asciidoc",
};
