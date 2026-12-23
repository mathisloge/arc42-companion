/**
 * Diagrams: D2.js (loading, validating, formatting, rendering), the diagrams of a page
 * with their Diagram bridges (the hash and the SVG), the style of the Diagram guide and a
 * lenient reader for D2 source. What a diagram looks like once published is decided in
 * `published.ts`. Imports only `document`: a page's Format reads the blocks, and no page
 * syntax is known here.
 */
export {
  borrowedClasses,
  classUses,
  hasOtherIncludes,
  labelsOf,
  settingsOf,
  sourceOf,
  statementsOf,
  values,
  type Setting,
} from "./body.js";
export { writtenShape, type Board, type BoardEdge } from "./board.js";
export { d2Comment, d2Comments } from "./comments.js";
export { bridgeHash, renderBridge, withBridgeHash } from "./bridge.js";
export { drawnEnds, loadD2, recounted, TARGET_D2_VERSION, type D2, type D2Loader } from "./d2.js";
export { SourceEdit } from "./edit.js";
export {
  d2Includes,
  d2Macros,
  extractDiagrams,
  isD2File,
  openingOf,
  STYLE_BEGIN,
  STYLE_END,
  STYLE_FILE,
  type Bridge,
  type Diagram,
  type DiagramFile,
  type DiagramSourceFile,
  type IsStyleTarget,
} from "./extract.js";
export { diagramKey, matchBefore, sketchFiles } from "./identity.js";
export { ARROWS, diagramChange, type DrawableChange, type EdgeCounts } from "./preview.js";
export { rasterise, type Rasteriser } from "./raster.js";
export { labelSaid, readBack, type ReadBack } from "./read-back.js";
export { generatedContent, refreshDiagram, type Refreshed } from "./refresh.js";
export {
  DEFAULT_STYLE_TEXT,
  styleOf,
  stripCopyHeader,
  withoutTrailingBlanks,
  type Style,
} from "./style.js";
export { isEdge, splitKey, walk, writtenEdges, type Statement } from "./syntax.js";
export type { SkipReason } from "./published.js";
export { checkDiagram, type D2Check, type D2Compiler } from "./validate.js";
