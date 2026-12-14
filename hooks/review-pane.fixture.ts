/**
 * One Write review for the review-pane mod's tests: three pages of the `markdown-single-repo`
 * Fixture (`evals/fixtures/markdown-single-repo/environment`), edited and left unstaged, and
 * what the built CLI prints for them. The write changes a diagram, section text, an Entry with
 * an added child Entry, and renames, removes and changes glossary terms.
 * `tests/hooks/review-pane-fixture.test.ts` runs `changes` and `changes --json --preview` on
 * the same edits and holds these texts to the CLI's output, so the mod's tests compare the
 * pane with what the CLI really prints.
 */

/** The pages of the write, as the skill passes them to `review_write`. */
export const FILES = [
  "docs/arc42/03-context-and-scope.md",
  "docs/arc42/05-building-block-view.md",
  "docs/arc42/12-glossary.md",
];

/** The write: in each page, `from` replaced by `to`, in order. */
export const EDITS = [
  {
    file: "docs/arc42/03-context-and-scope.md",
    from: 'court-booking -> payment-provider: "charge a card" {class: flow}\n',
    to:
      'court-booking -> payment-provider: "charge a card" {class: flow}\n' +
      'treasurer -> mail-service: "send receipts" {class: flow}\n',
  },
  {
    file: "docs/arc42/05-building-block-view.md",
    from: "neither may slow down or block a booking.",
    to: "neither may block a booking.",
  },
  {
    file: "docs/arc42/05-building-block-view.md",
    from: "books a free slot for a member, so that",
    to: "books a free slot for a member and holds it in the slot lock, so that",
  },
  {
    file: "docs/arc42/05-building-block-view.md",
    from: "[Court settings](#if-court-settings) |\n",
    to:
      "[Court settings](#if-court-settings) |\n" +
      "\n" +
      '<a id="bb-slot-lock"></a>\n' +
      "#### Slot lock\n" +
      "\n" +
      "| | |\n" +
      "|---|---|\n" +
      "| Responsibility | Holds a slot for one member while the card is charged. |\n",
  },
  {
    file: "docs/arc42/12-glossary.md",
    from: '<a id="term-court"></a>Court |',
    to: '<a id="term-playing-court"></a><a id="term-court"></a>Playing court |',
  },
  {
    file: "docs/arc42/12-glossary.md",
    from:
      '| <a id="term-schedule"></a>Schedule | The page that shows every court and its free and ' +
      "taken slots for one day. |\n",
    to: "",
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
  "1 diagram changed\n" +
  "- Diagram context-court-booking: 1 edge added, 0 removed · docs/arc42/03-context-and-scope.md:15\n" +
  "\n" +
  "Building Block View — docs/arc42/05-building-block-view.md:47\n" +
  "1 added · 1 changed · section text changed\n" +
  "- Section text: Building Block View · docs/arc42/05-building-block-view.md:47\n" +
  "  - Changed: Why this split. Booking is cut off from Payment so that a slot is secured in the database before any… (24 words more) → Why this split. Booking is cut off from Payment so that a slot is secured in the database before any… (21 words more) · docs/arc42/05-building-block-view.md:47\n" +
  "- Changed: Building block Booking · docs/arc42/05-building-block-view.md:58\n" +
  "  - Responsibility: … slot for a member, so that no … → … slot for a member and holds it in the slot lock, so that no …\n" +
  "  - Added: Building block Slot lock: Holds a slot for one member while the card is charged. · docs/arc42/05-building-block-view.md:66\n" +
  "\n" +
  "Glossary › Playing court — docs/arc42/12-glossary.md:7\n" +
  "1 changed · 1 renamed · 1 removed\n" +
  "- Renamed: Glossary term Playing court (was term-court) · docs/arc42/12-glossary.md:7\n" +
  "  - Term: Court → Playing court\n" +
  "- Removed: Glossary term Schedule · :8\n" +
  "- Changed: Glossary term Slot · docs/arc42/12-glossary.md:8\n" +
  "  - Definition: … bookable period of 60 minutes on one … → … bookable period of 45 minutes on one …\n";

/** The counts of a file, zero but for `nonZero`. */
const counts = (nonZero: Record<string, number | boolean>) => ({
  added: 0,
  changed: 0,
  renamed: 0,
  moved: 0,
  removed: 0,
  restructured: 0,
  reworded: 0,
  sections_added: 0,
  sections_removed: 0,
  sections_moved: 0,
  diagrams_changed: 0,
  section_text_changed: false,
  ...nonZero,
});

/** What `changes <FILES> --json --preview` prints: the one call the mod makes. */
export const REPORT = `${JSON.stringify(
  {
    files: [
      {
        file: "docs/arc42/03-context-and-scope.md",
        header: "Context and Scope — docs/arc42/03-context-and-scope.md:15",
        counts: counts({ diagrams_changed: 1 }),
        items: [
          {
            kind: "diagram",
            line: 15,
            children: [],
            key: "context-court-booking",
            edges_added: 1,
            edges_removed: 0,
          },
        ],
        reworded: [],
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
        file: "docs/arc42/05-building-block-view.md",
        header: "Building Block View — docs/arc42/05-building-block-view.md:47",
        counts: counts({ added: 1, changed: 1, section_text_changed: true }),
        items: [
          {
            kind: "section_text",
            line: 47,
            children: [],
            title: "Building Block View",
            units: [
              {
                kind: "changed",
                old: "Why this split. Booking is cut off from Payment so that a slot is secured in the database before any card is charged, which is how ADR-03 keeps Booking correctness. Notification and Administration are separate because neither may slow down or block a booking.",
                new: "Why this split. Booking is cut off from Payment so that a slot is secured in the database before any card is charged, which is how ADR-03 keeps Booking correctness. Notification and Administration are separate because neither may block a booking.",
                line: 47,
              },
            ],
          },
          {
            kind: "changed",
            line: 58,
            children: [
              {
                kind: "added",
                line: 66,
                children: [],
                entry_kind: "Building block",
                name: "Slot lock",
                text: "Holds a slot for one member while the card is charged.",
                fields: [],
              },
            ],
            entry_kind: "Building block",
            name: "Booking",
            fields: [
              {
                field: "Responsibility",
                line: 62,
                segments: [
                  {
                    op: "same",
                    text: "Shows the schedule and books a free slot for a",
                  },
                  {
                    op: "del",
                    text: "member,",
                  },
                  {
                    op: "add",
                    text: "member and holds it in the slot lock,",
                  },
                  {
                    op: "same",
                    text: "so that no slot is ever booked twice.",
                  },
                ],
              },
            ],
          },
        ],
        reworded: [],
        diagrams: [],
      },
      {
        file: "docs/arc42/12-glossary.md",
        header: "Glossary › Playing court — docs/arc42/12-glossary.md:7",
        counts: counts({ changed: 1, renamed: 1, removed: 1 }),
        items: [
          {
            kind: "renamed",
            line: 7,
            children: [],
            entry_kind: "Glossary term",
            name: "Playing court",
            was: "term-court",
            fields: [
              {
                field: "Term",
                line: 7,
                segments: [
                  {
                    op: "del",
                    text: "Court",
                  },
                  {
                    op: "add",
                    text: "Playing court",
                  },
                ],
              },
            ],
          },
          {
            kind: "removed",
            line: 8,
            children: [],
            entry_kind: "Glossary term",
            name: "Schedule",
            text: "The page that shows every court and its free and taken slots for one day.",
            fields: [],
          },
          {
            kind: "changed",
            line: 8,
            children: [],
            entry_kind: "Glossary term",
            name: "Slot",
            fields: [
              {
                field: "Definition",
                line: 8,
                segments: [
                  {
                    op: "same",
                    text: "A bookable period of",
                  },
                  {
                    op: "del",
                    text: "60",
                  },
                  {
                    op: "add",
                    text: "45",
                  },
                  {
                    op: "same",
                    text: "minutes on one court.",
                  },
                ],
              },
            ],
          },
        ],
        reworded: [],
        diagrams: [],
      },
    ],
    summary: CHANGES,
    exit_code: 0,
  },
  null,
  2,
)}\n`;
