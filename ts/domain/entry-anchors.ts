/**
 * The anchor prefixes of the Entries that have no number, declared once so a chapter's form
 * (`forms.ts`) and its reader agree on which anchors name an Entry. Numbered anchors
 * (`rs-<n>`, `sa-<n>`, `risk-<n>`) are their id kind's (`ids.ts`).
 */

/** A level-1 entry or refined block: `bb-<key>`, the key captured. */
export const BLOCK_ANCHOR = /^bb-(.+)$/u;

/** A cross-cutting concept: `concept-<slug>`, the prefix compared without case (CR-CPT-01). */
export const CONCEPT_ANCHOR = /^concept-/iu;

/** An element of the View chapters: `cp-`, `if-`, `bb-` or `node-`, the prefix and the key captured. */
export const VIEW_ELEMENT_ANCHOR = /^(cp|if|bb|node)-(.+)$/u;
