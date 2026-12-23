/** The Sites a Setup record's `site.kind` names. */
export const SITE_KINDS = ["plain", "antora"] as const;

/** One of the Sites `site.kind` names. */
export type SiteKind = (typeof SITE_KINDS)[number];
