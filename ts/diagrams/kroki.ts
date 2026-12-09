/**
 * The diagram types Kroki renders, by the name a block style, a fence language or a block
 * macro gives them (check-rules.md CR-STY-07), each with the name a message uses. Diagram
 * knowledge, not page syntax: the page's Format reports the names, this list says which
 * are diagrams.
 */

/** Each Kroki diagram type and the aliases its converters accept, with its display name. */
const TYPES: ReadonlyMap<string, string> = new Map(
  Object.entries({
    actdiag: "ActDiag",
    blockdiag: "BlockDiag",
    bpmn: "BPMN",
    bytefield: "Bytefield",
    c4plantuml: "C4-PlantUML",
    d2: "D2",
    dbml: "DBML",
    ditaa: "Ditaa",
    dot: "Graphviz",
    erd: "Erd",
    excalidraw: "Excalidraw",
    graphviz: "Graphviz",
    mermaid: "Mermaid",
    nomnoml: "Nomnoml",
    nwdiag: "NwDiag",
    packetdiag: "PacketDiag",
    pikchr: "Pikchr",
    plantuml: "PlantUML",
    puml: "PlantUML",
    rackdiag: "RackDiag",
    seqdiag: "SeqDiag",
    structurizr: "Structurizr",
    svgbob: "Svgbob",
    symbolator: "Symbolator",
    tikz: "TikZ",
    umlet: "UMLet",
    vega: "Vega",
    vegalite: "Vega-Lite",
    wavedrom: "WaveDrom",
    wireviz: "WireViz",
  }),
);

/** The display name of the Kroki diagram type `name` (any case); null when Kroki renders no such type. */
export function krokiType(name: string): string | null {
  return TYPES.get(name.toLowerCase()) ?? null;
}
