/**
 * The domain model: one reader per concept, each `(unit) → View`, synchronous and
 * memoised per unit. A View holds typed objects with locations, so a Check rule reads
 * facts about stakeholders, Labels, forms, conventions or diagrams and never Markdown or
 * AsciiDoc. The reader of a chapter gives null while the chapter cannot be read
 * (`chapterReader` in `chapters.ts`).
 *
 * Two modules never disagree on a form, because each is read in one place. A strict form is
 * declared once, and CR-SET-06 recognises it through the matcher its reader reads it with
 * (`forms.ts`). A View holds a text in the form rules compare it in (`text.ts`), so a rule
 * compares it as it is. A fact two rules need goes into a View, not into both rules.
 *
 * The helpers of the text subcommands (`pageMarkup`, `placeLine`, `changesOf`, `oldSide`) are
 * no readers: they take a text or a version of a file, on disk or not, and return no View.
 */
/**
 * The Entry kinds and their id and anchor forms, passed on to the rules, which import only
 * `rules` and `domain`.
 */
export {
  anchorOf,
  ENTRY,
  ENTRY_KINDS,
  entryKindOf,
  idOf,
  isSlug,
  keyOf,
  namesId,
} from "../entries/index.js";
export { adrTemplate } from "./adr-template.js";
export { approaches } from "./approaches.js";
export { bridge } from "./bridge.js";
export { buildingBlocks, codePath, codeTree } from "./building-blocks.js";
export { codeBlocks } from "./code-blocks.js";
export { concepts, type Concept } from "./concepts.js";
export { constraints, definesConstraint } from "./constraints.js";
export { conventions } from "./conventions.js";
export { unresolvedReferences } from "./cross-references.js";
export { decisions, definesAdr } from "./decisions.js";
export { deployment } from "./deployment.js";
export { workItems } from "./work-items.js";
export { diagrams, edgeName, type D2Diagram, type DrawnDiagram } from "./diagrams.js";
export { edgeRows } from "./edge-rows.js";
export { interfaceMentions } from "./interface-names.js";
export { NOTHING, type BlockInterfaceRow, type InterfaceRow } from "./interface-rows.js";
export { matchPorts, ownKey, type Join, type NamedRow, type PortMatch } from "./ports.js";
export { chapter, chapters, notInForm, undecided } from "./chapters.js";
export { gapMarkers } from "./gaps.js";
export { glossary } from "./glossary.js";
export { englishFallbacks, helpTexts, isEnglish } from "./labels.js";
export { openPoints, type OpenPoint } from "./open-points.js";
export { listings } from "./listings.js";
export { FORMAT_NAMES, pageMarkup } from "./markup.js";
export { placeLine } from "./place.js";
export {
  adoptedChangesOf,
  changesOf,
  diagramSides,
  fileChangesOf,
  type Counts,
  type DiagramItem,
  type EntryChange,
  type Fact,
  type FieldChange,
  type FieldName,
  type FileSummary,
  type Item,
  type Reworded,
  type Segment,
  type Span,
  type TextUnit,
  type Word,
  type Words,
  type DiagramSides,
  type FieldAddition,
  type Route,
} from "./changes/index.js";
export { oldSide } from "./old-side.js";
export { linkProblem, listsSubsystem, systemLinkProblem, upLink, upLinkProblem } from "./links.js";
export { ownTags, type OwnTags } from "./q42-tags.js";
export { prose, STOP_WORDS, wordRuns, wordsIn } from "./prose.js";
export { holderOf, systemOf } from "./system.js";
export {
  definedGoals,
  definesGoal,
  goalDefinitions,
  goalKind,
  qualityGoals,
  TOP_RANKS,
  type PairRow,
  type RankedGoal,
} from "./quality-goals.js";
export { sameQuantity } from "./quantities.js";
export { entryStylesheet, presentation, type ValueChip } from "./presentation.js";
export { qualityTree } from "./quality-tree.js";
export { risks, RISK_VALUES, type RiskItem } from "./risks.js";
export { runtimeScenarios } from "./runtime.js";
export { scenarios, type Scenario, type TreeBlock } from "./scenarios.js";
export {
  homeLinks,
  homes,
  levelOneEntry,
  ownElements,
  sharedShapes,
  starterMismatches,
  type SharedKind,
} from "./shared-elements.js";
export { influenceGrids, stakeholders } from "./stakeholders.js";
export { firstDifference, likelyTypoOf, sharedName, type PageAt } from "./text.js";
export { drawnEnds, withoutTrailingBlanks } from "../diagrams/index.js";
export {
  arrowsOf,
  context,
  elementKeys,
  isScopeShape,
  viewChapters,
  type Context,
} from "./views.js";
export { STYLE_BEGIN, STYLE_END, stripCopyHeader, TARGET_D2_VERSION } from "../diagrams/index.js";
