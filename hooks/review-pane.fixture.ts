/**
 * One Write review for the review-pane mod's tests: two pages of the `markdown-single-repo`
 * Fixture (`evals/fixtures/markdown-single-repo/environment`), each with one edit left
 * unstaged, and what the built CLI prints for them. `tests/hooks/review-pane-fixture.test.ts`
 * runs `changes` and `changes --json --preview` on the same edits and holds these texts to the
 * CLI's output, so the mod's tests compare the pane with what the CLI really prints.
 */

/** The pages of the write, as the skill passes them to `review_write`. */
export const FILES = ["docs/arc42/03-context-and-scope.md", "docs/arc42/12-glossary.md"];

/** The write: in each page, `from` replaced by `to`. */
export const EDITS = [
  {
    file: "docs/arc42/03-context-and-scope.md",
    from: 'court-booking -> payment-provider: "charge a card" {class: flow}\n',
    to:
      'court-booking -> payment-provider: "charge a card" {class: flow}\n' +
      'treasurer -> mail-service: "send receipts" {class: flow}\n',
  },
  {
    file: "docs/arc42/12-glossary.md",
    from: "A bookable period of 60 minutes on one court.",
    to: "A bookable period of 45 minutes on one court.",
  },
];

/** What `changes <FILES>` prints. */
export const CHANGES =
  "Context and Scope — docs/arc42/03-context-and-scope.md:15\n" +
  "Diagram context-court-booking: 1 edge added, 0 removed · docs/arc42/03-context-and-scope.md:15\n" +
  "\n" +
  "Glossary › Slot — docs/arc42/12-glossary.md:9\n" +
  "Glossary term Slot · Definition: A bookable period of 60 minutes on one court. → " +
  "A bookable period of 45 minutes on one court. · docs/arc42/12-glossary.md:9\n";

/** What `changes <FILES> --json --preview` prints: the one call the mod makes. */
export const REPORT = `${JSON.stringify(
  {
    files: [
      {
        file: "docs/arc42/03-context-and-scope.md",
        header: "Context and Scope — docs/arc42/03-context-and-scope.md:15",
        changes: [
          {
            kind: "diagram-changed",
            entry: "context-court-booking",
            field: null,
            old: null,
            new: null,
            line: 15,
          },
        ],
        diagrams: [
          {
            id: "context-court-booking",
            line: 15,
            png: ".arc42/sketch/context-court-booking.after.png",
            svg_before: ".arc42/sketch/context-court-booking.before.svg",
            svg_after: ".arc42/sketch/context-court-booking.after.svg",
            changes: ["+ Treasurer → Mail service: send receipts"],
            rendered: true,
          },
        ],
      },
      {
        file: "docs/arc42/12-glossary.md",
        header: "Glossary › Slot — docs/arc42/12-glossary.md:9",
        changes: [
          {
            kind: "field",
            entry: "Glossary term Slot",
            field: "Definition",
            old: "A bookable period of 60 minutes on one court.",
            new: "A bookable period of 45 minutes on one court.",
            line: 9,
          },
        ],
        diagrams: [],
      },
    ],
    summary: CHANGES,
    exit_code: 0,
  },
  null,
  2,
)}\n`;
