/**
 * CR-STY-10 No interactive or unsupported D2 features: a diagram is one static board, with at
 * most two static annotations (ADR 0031). An annotation D2 would place by itself, on the
 * board, through a class or through a glob, is reported for that alone and does not count.
 * Whether an annotation without a mark becomes a `brace` is read from the compiled diagram.
 */
import { diagrams, type D2Diagram } from "../../domain/index.js";
import { defineRule, OWNER_OF_THE_PAGE } from "../rule.js";

type Annotation = D2Diagram["annotations"][number];
interface Problem {
  readonly line: number;
  readonly message: string;
}

const MOST = 2;
const MARKS = new Set(["circle", "box", "cross", "arrow", "trace"]);

/** What is wrong with an annotation that names no element of the board. */
function misplaced({ on, names }: Annotation): string {
  if (on === "board") {
    return "an annotation on the board itself is a caption; write it on the shape or edge it points at";
  }
  const name = names.join(", ");
  return on === "class"
    ? `class "${name}" carries an annotation; write it on the one shape or edge it points at`
    : `the glob "${name}" sets an annotation; write it on the one shape or edge it points at`;
}

function annotationProblems(annotations: readonly Annotation[]): Problem[] {
  const problems: Problem[] = [];
  const reported = new Set<string>();
  const annotated = new Set<string>();
  for (const annotation of annotations) {
    const { line, on, names, mark } = annotation;
    if (on !== "elements") {
      const message = misplaced(annotation);
      if (!reported.has(message)) problems.push({ line, message });
      reported.add(message);
      continue;
    }
    const before = annotated.size;
    for (const name of names) annotated.add(name);
    if (before <= MOST && annotated.size > MOST) {
      problems.push({ line, message: "a third annotation; a diagram carries at most two" });
    }
    if (mark !== null && !MARKS.has(mark.value)) {
      problems.push({
        line: mark.line,
        message: `the annotation mark "${mark.value}" is not allowed; use circle, box, cross, arrow, or trace on an edge`,
      });
    }
  }
  return problems;
}

function problemsOf({
  annotations,
  braces,
  cycles,
  interactiveKeys,
  joinedConnections,
}: D2Diagram): Problem[] {
  return [
    ...interactiveKeys.map(({ line, word }) => ({
      line,
      message: `"${word}" makes a diagram interactive; a diagram is one static board`,
    })),
    ...cycles.map(({ line }) => ({
      line,
      message: '"layout: cycle" is not allowed; use the default layout',
    })),
    ...joinedConnections.map(({ line }) => ({
      line,
      message: "a connection starts or ends at another connection; connect shapes only",
    })),
    ...annotationProblems(annotations),
    ...braces.map(({ line, name }) => ({
      line,
      message: `the annotation on "${name}" names no mark, so D2 draws a brace; set annotation.shape to circle, box, cross or arrow`,
    })),
  ];
}

export default defineRule({
  id: "CR-STY-10",
  severity: "error",
  title: "No interactive or unsupported D2 features",
  owner: OWNER_OF_THE_PAGE,
  check({ unit, finding }) {
    return diagrams(unit).d2.flatMap((facts) =>
      problemsOf(facts).map(({ line, message }) => finding(message, facts.diagram.source.at(line))),
    );
  },
});
