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

/** What `changes <FILES> --json --preview` prints: the one call the mod makes. */
export const REPORT = `${JSON.stringify(
  {
    files: [
      {
        file: "docs/arc42/03-context-and-scope.md",
        header: "Context and Scope — docs/arc42/03-context-and-scope.md:15",
        counts_line: "1 diagram changed",
        change_lines: 1,
        counts: {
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
          diagrams_changed: 1,
          section_text_changed: false,
        },
        items: [
          {
            kind: "diagram",
            headline: "Diagram context-court-booking: 1 edge added, 0 removed",
            badge: "diagram changed",
            place: {
              line: 15,
              side: "new",
            },
            collapsed: true,
            key: "context-court-booking",
            change: "changed",
            edges_added: 1,
            edges_removed: 0,
            preview: {
              png: ".arc42/sketch/docs/arc42/03-context-and-scope.md/context-court-booking.after.png",
              svg_before:
                ".arc42/sketch/docs/arc42/03-context-and-scope.md/context-court-booking.before.svg",
              svg_after:
                ".arc42/sketch/docs/arc42/03-context-and-scope.md/context-court-booking.after.svg",
              changes: ["+ Treasurer → Mail service: send receipts"],
              rendered: true,
            },
            captions: {
              after: "After: context-court-booking",
              before: "Before: context-court-booking",
              not_rendered: null,
            },
            children: [],
          },
        ],
        reworded_title: null,
        reworded: [],
      },
      {
        file: "docs/arc42/05-building-block-view.md",
        header: "Building Block View — docs/arc42/05-building-block-view.md:47",
        counts_line: "1 added · 1 changed · section text changed",
        change_lines: 5,
        counts: {
          added: 1,
          changed: 1,
          renamed: 0,
          moved: 0,
          removed: 0,
          restructured: 0,
          reworded: 0,
          sections_added: 0,
          sections_removed: 0,
          sections_moved: 0,
          diagrams_changed: 0,
          section_text_changed: true,
        },
        items: [
          {
            kind: "section_text",
            headline: "Section text: Building Block View",
            badge: "section text",
            place: {
              line: 47,
              side: "new",
            },
            collapsed: false,
            title: "Building Block View",
            units: [
              {
                kind: "changed",
                headline:
                  "Changed: Why this split. Booking is cut off from Payment so that a slot is secured in the database before any card is charged, which is how ADR-03 keeps Booking correctness. Notification and Administration are separate because neither may slow down or block a booking. → Why this split. Booking is cut off from Payment so that a slot is secured in the database before any card is charged, which is how ADR-03 keeps Booking correctness. Notification and Administration are separate because neither may block a booking.",
                badge: "changed",
                place: {
                  line: 47,
                  side: "new",
                },
                collapsed: false,
                old: "Why this split. Booking is cut off from Payment so that a slot is secured in the database before any card is charged, which is how ADR-03 keeps Booking correctness. Notification and Administration are separate because neither may slow down or block a booking.",
                new: "Why this split. Booking is cut off from Payment so that a slot is secured in the database before any card is charged, which is how ADR-03 keeps Booking correctness. Notification and Administration are separate because neither may block a booking.",
              },
            ],
            children: [],
          },
          {
            kind: "changed",
            headline: "Changed: Building block Booking",
            badge: "changed",
            place: {
              line: 58,
              side: "new",
            },
            collapsed: false,
            entry_kind: "Building block",
            name: "Booking",
            fields: [
              {
                field: "Responsibility",
                place: {
                  line: 62,
                  side: "new",
                },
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
            children: [
              {
                kind: "added",
                headline:
                  "Added: Building block Slot lock: Holds a slot for one member while the card is charged.",
                badge: "added",
                place: {
                  line: 66,
                  side: "new",
                },
                collapsed: false,
                entry_kind: "Building block",
                name: "Slot lock",
                text: "Holds a slot for one member while the card is charged.",
                fields: [],
                children: [],
              },
            ],
          },
        ],
        reworded_title: null,
        reworded: [],
      },
      {
        file: "docs/arc42/12-glossary.md",
        header: "Glossary › Playing court — docs/arc42/12-glossary.md:7",
        counts_line: "1 changed · 1 renamed · 1 removed",
        change_lines: 5,
        counts: {
          added: 0,
          changed: 1,
          renamed: 1,
          moved: 0,
          removed: 1,
          restructured: 0,
          reworded: 0,
          sections_added: 0,
          sections_removed: 0,
          sections_moved: 0,
          diagrams_changed: 0,
          section_text_changed: false,
        },
        items: [
          {
            kind: "renamed",
            headline: "Renamed: Glossary term Playing court (was term-court)",
            badge: "renamed",
            place: {
              line: 7,
              side: "new",
            },
            collapsed: false,
            entry_kind: "Glossary term",
            name: "Playing court",
            was: "term-court",
            fields: [
              {
                field: "Term",
                place: {
                  line: 7,
                  side: "new",
                },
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
            children: [],
          },
          {
            kind: "removed",
            headline: "Removed: Glossary term Schedule",
            badge: "removed",
            place: {
              line: 8,
              side: "old",
            },
            collapsed: true,
            entry_kind: "Glossary term",
            name: "Schedule",
            text: "The page that shows every court and its free and taken slots for one day.",
            fields: [],
            children: [],
          },
          {
            kind: "changed",
            headline: "Changed: Glossary term Slot",
            badge: "changed",
            place: {
              line: 8,
              side: "new",
            },
            collapsed: false,
            entry_kind: "Glossary term",
            name: "Slot",
            fields: [
              {
                field: "Definition",
                place: {
                  line: 8,
                  side: "new",
                },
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
            children: [],
          },
        ],
        reworded_title: null,
        reworded: [],
      },
    ],
    // With `--preview`, a diagram's line is followed by the details `d2 preview` prints.
    summary: CHANGES.replace(
      "docs/arc42/03-context-and-scope.md:15\n\n",
      "docs/arc42/03-context-and-scope.md:15\n" +
        "  .arc42/sketch/docs/arc42/03-context-and-scope.md/context-court-booking.after.png\n" +
        "  + Treasurer → Mail service: send receipts\n\n",
    ),
    exit_code: 0,
  },
  null,
  2,
)}\n`;
