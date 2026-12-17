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

/** The After sketch of the changed diagram, as the CLI writes it from its `<svg` on. */
const AFTER_SVG =
  '<svg xmlns="http://www.w3.org/2000/svg" data-d2-version="v0.10.1" preserveAspectRatio="xMinYMin meet" viewBox="0 0 738 700"><svg class="d2-3230180382 d2-svg" width="738" height="700" viewBox="-101 -126 738 700"><rect x="-101" y="-126" width="738" height="700" class=" fill-N7" stroke-width="0"/><style>.d2-3230180382 .text-bold{font-family:d2-3230180382-font-bold}@font-face{font-family:d2-3230180382-font-bold;src:url(data:font/woff2;base64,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)}.d2-3230180382 .text-italic{font-family:d2-3230180382-font-italic}@font-face{font-family:d2-3230180382-font-italic;src:url(data:font/woff2;base64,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)}.shape{shape-rendering:geometricPrecision;stroke-linejoin:round}.connection{stroke-linecap:round;stroke-linejoin:round}.d2-3230180382 .fill-N1{fill:#0A0F25}.d2-3230180382 .fill-N2{fill:#676C7E}.d2-3230180382 .fill-N7{fill:#FFFFFF}.d2-3230180382 .fill-B1{fill:#0D32B2}.d2-3230180382 .fill-B3{fill:#E3E9FD}.d2-3230180382 .fill-B6{fill:#F7F8FE}.d2-3230180382 .stroke-B1{stroke:#0D32B2}.d2-3230180382 .stroke-B2{stroke:#0D32B2}.appendix text.text{fill:#0A0F25}@media screen and (prefers-color-scheme:dark){.d2-3230180382 .fill-N1{fill:#CDD6F4}.d2-3230180382 .fill-N2{fill:#BAC2DE}.d2-3230180382 .fill-N7{fill:#1E1E2E}.d2-3230180382 .fill-B1{fill:#CBA6f7}.d2-3230180382 .fill-B3{fill:#6C7086}.d2-3230180382 .fill-B6{fill:#313244}.d2-3230180382 .stroke-B1{stroke:#CBA6f7}.d2-3230180382 .stroke-B2{stroke:#CBA6f7}.appendix text.text{fill:#CDD6F4}} </style><g class="bWVtYmVy actor"><g class="shape"><path d="M 73 73 H 0 V 72 C 0 61 8 51 21 46 C 14 42 10 35 10 28 C 10 17 22 7 36 7 C 51 7 63 17 63 28 C 63 35 59 41 52 45 C 65 50 73 60 73 71 V 72 H 73 Z" class=" stroke-B1 fill-B3" style="stroke-width:2;"/></g><text x="36.5" y="-3" class="text-bold fill-N1" style="text-anchor:middle;font-size:16px">Member</text></g><g class="Y291cnQtbWFuYWdlcg== actor"><g class="shape"><path d="M 281 81 H 159 V 80 C 159 66 172 54 193 48 C 182 43 175 35 175 26 C 175 12 195 0 220 0 C 245 0 265 12 265 26 C 265 35 258 42 246 47 C 267 53 280 65 280 79 V 80 H 281 Z" class=" stroke-B1 fill-B3" style="stroke-width:2;"/></g><text x="220" y="-10" class="text-bold fill-N1" style="text-anchor:middle;font-size:16px">Court manager</text></g><g class="dHJlYXN1cmVy actor"><g class="shape"><path d="M 472 73 H 387 V 72 C 387 61 396 51 411 46 C 403 42 398 35 398 28 C 398 17 412 7 429 7 C 446 7 460 17 460 28 C 460 35 455 41 447 45 C 462 50 471 60 471 71 V 72 H 472 Z" class=" stroke-B1 fill-B3" style="stroke-width:2;"/></g><text x="429.5" y="-3" class="text-bold fill-N1" style="text-anchor:middle;font-size:16px">Treasurer</text></g><g class="Y291cnQtYm9va2luZw== subject"><g class="shape"><rect x="146" y="176" width="147" height="120" class=" stroke-B1 fill-B6" style="stroke-width:3;"/></g><text x="219.5" y="241.5" class="text-bold fill-N1" style="text-anchor:middle;font-size:16px">Court Booking</text></g><g class="cGF5bWVudC1wcm92aWRlcg== external"><g class="shape"><rect x="133" y="407" width="173" height="66" class=" stroke-B2 fill-B6" style="stroke-width:2;stroke-dasharray:8,7.892511;"/></g><text x="219.5" y="445.5" class="text-bold fill-N1" style="text-anchor:middle;font-size:16px">Payment provider</text></g><g class="bWFpbC1zZXJ2aWNl external"><g class="shape"><rect x="366" y="407" width="127" height="66" class=" stroke-B2 fill-B6" style="stroke-width:2;stroke-dasharray:8,7.892511;"/></g><text x="429.5" y="445.5" class="text-bold fill-N1" style="text-anchor:middle;font-size:16px">Mail service</text></g><g class="KG1lbWJlciAtJmd0OyBjb3VydC1ib29raW5nKVswXQ== key"><marker id="mk-3230180382-2q1ox5_" markerWidth="13" markerHeight="16" refX="8.5" refY="8" viewBox="0 0 13 16" orient="auto" markerUnits="userSpaceOnUse"><polygon points="0,0 13,8 0,16" class="connection fill-B1" stroke-width="3"/></marker><path d="M 36 75.5 L 36 226 S 36 236 46 236 L 140 236" fill="none" class="connection stroke-B1" style="stroke-width:3;" marker-end="url(#mk-3230180382-2q1ox5_)" mask="url(#d2-3230180382)"/><text x="84.5" y="215" class="text-italic fill-N2" style="text-anchor:middle;font-size:16px">book a court</text></g><g class="KGNvdXJ0LW1hbmFnZXIgLSZndDsgY291cnQtYm9va2luZylbMF0= flow"><marker id="mk-3230180382-1jqy9ej_" markerWidth="10" markerHeight="12" refX="8.5" refY="6" viewBox="0 0 10 12" orient="auto" markerUnits="userSpaceOnUse"><polygon points="0,0 10,6 0,12" class="connection fill-B1" stroke-width="1"/></marker><path d="M 220 82.5 L 220 173" fill="none" class="connection stroke-B1" style="stroke-width:1;" marker-end="url(#mk-3230180382-1jqy9ej_)" mask="url(#d2-3230180382)"/><text x="291.5" y="134" class="text-italic fill-N2" style="text-anchor:middle;font-size:16px">set times and prices</text></g><g class="KHRyZWFzdXJlciAtJmd0OyBjb3VydC1ib29raW5nKVswXQ== flow"><path d="M 415 74.5 L 415 206 S 415 216 405 216 L 296 216" fill="none" class="connection stroke-B1" style="stroke-width:1;" marker-end="url(#mk-3230180382-1jqy9ej_)" mask="url(#d2-3230180382)"/><text x="359.5" y="238" class="text-italic fill-N2" style="text-anchor:middle;font-size:16px">export payments</text></g><g class="KGNvdXJ0LWJvb2tpbmcgLSZndDsgcGF5bWVudC1wcm92aWRlcilbMF0= flow"><path d="M 219 298 L 219 404.5" fill="none" class="connection stroke-B1" style="stroke-width:1;" marker-end="url(#mk-3230180382-1jqy9ej_)" mask="url(#d2-3230180382)"/><text x="168.5" y="357" class="text-italic fill-N2" style="text-anchor:middle;font-size:16px">charge a card</text></g><g class="KHRyZWFzdXJlciAtJmd0OyBtYWlsLXNlcnZpY2UpWzBd flow"><marker id="mk-3230180382-4gth4y_" markerWidth="10" markerHeight="12" refX="8.5" refY="6" viewBox="0 0 10 12" orient="auto" markerUnits="userSpaceOnUse"><polygon points="0,0 10,6 0,12" fill="#d6336c" class="connection" stroke-width="1"/></marker><path d="M 443 74.5 L 443 404.5" stroke="#d6336c" fill="none" class="connection" style="stroke-width:1;" marker-end="url(#mk-3230180382-4gth4y_)" mask="url(#d2-3230180382)"/><text x="493" y="246" class="text-italic fill-N2" style="text-anchor:middle;font-size:16px">send receipts</text></g><g class="KGNvdXJ0LWJvb2tpbmcgLSZndDsgbWFpbC1zZXJ2aWNlKVswXQ== flow"><path d="M 295 256 L 394 256 S 404 256 404 266 L 404 404.5" fill="none" class="connection stroke-B1" style="stroke-width:1;" marker-end="url(#mk-3230180382-1jqy9ej_)" mask="url(#d2-3230180382)"/><text x="333" y="347" class="text-italic fill-N2" style="text-anchor:middle;font-size:16px">send a confirmation</text></g><mask id="d2-3230180382" maskUnits="userSpaceOnUse" x="-101" y="-126" width="738" height="700"><rect x="-101" y="-126" width="738" height="700" fill="white"/><rect x="41" y="199" width="87" height="21" fill="rgba(0,0,0,0.75)"/><rect x="224" y="118" width="135" height="21" fill="rgba(0,0,0,0.75)"/><rect x="302" y="222" width="115" height="21" fill="rgba(0,0,0,0.75)"/><rect x="121" y="341" width="95" height="21" fill="rgba(0,0,0,0.75)"/><rect x="447" y="230" width="92" height="21" fill="rgba(0,0,0,0.75)"/><rect x="265" y="331" width="136" height="21" fill="rgba(0,0,0,0.75)"/></mask></svg></svg>';

/** The Before sketch of the changed diagram. */
const BEFORE_SVG =
  '<svg xmlns="http://www.w3.org/2000/svg" data-d2-version="v0.10.1" preserveAspectRatio="xMinYMin meet" viewBox="0 0 631 736"><svg class="d2-1820327772 d2-svg" width="631" height="736" viewBox="-99 -126 631 736"><rect x="-99" y="-126" width="631" height="736" class=" fill-N7" stroke-width="0"/><style>.d2-1820327772 .text-bold{font-family:d2-1820327772-font-bold}@font-face{font-family:d2-1820327772-font-bold;src:url(data:font/woff2;base64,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)}.d2-1820327772 .text-italic{font-family:d2-1820327772-font-italic}@font-face{font-family:d2-1820327772-font-italic;src:url(data:font/woff2;base64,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)}.shape{shape-rendering:geometricPrecision;stroke-linejoin:round}.connection{stroke-linecap:round;stroke-linejoin:round}.d2-1820327772 .fill-N1{fill:#0A0F25}.d2-1820327772 .fill-N2{fill:#676C7E}.d2-1820327772 .fill-N7{fill:#FFFFFF}.d2-1820327772 .fill-B1{fill:#0D32B2}.d2-1820327772 .fill-B3{fill:#E3E9FD}.d2-1820327772 .fill-B6{fill:#F7F8FE}.d2-1820327772 .stroke-B1{stroke:#0D32B2}.d2-1820327772 .stroke-B2{stroke:#0D32B2}.appendix text.text{fill:#0A0F25}@media screen and (prefers-color-scheme:dark){.d2-1820327772 .fill-N1{fill:#CDD6F4}.d2-1820327772 .fill-N2{fill:#BAC2DE}.d2-1820327772 .fill-N7{fill:#1E1E2E}.d2-1820327772 .fill-B1{fill:#CBA6f7}.d2-1820327772 .fill-B3{fill:#6C7086}.d2-1820327772 .fill-B6{fill:#313244}.d2-1820327772 .stroke-B1{stroke:#CBA6f7}.d2-1820327772 .stroke-B2{stroke:#CBA6f7}.appendix text.text{fill:#CDD6F4}} </style><g class="bWVtYmVy actor"><g class="shape"><path d="M 124 73 H 51 V 72 C 51 61 59 51 72 46 C 65 42 61 35 61 28 C 61 17 73 7 87 7 C 102 7 114 17 114 28 C 114 35 110 41 103 45 C 116 50 124 60 124 71 V 72 H 124 Z" class=" stroke-B1 fill-B3" style="stroke-width:2;"/></g><text x="87.5" y="-3" class="text-bold fill-N1" style="text-anchor:middle;font-size:16px">Member</text></g><g class="Y291cnQtbWFuYWdlcg== actor"><g class="shape"><path d="M 296 81 H 174 V 80 C 174 66 187 54 208 48 C 197 43 190 35 190 26 C 190 12 210 0 235 0 C 260 0 280 12 280 26 C 280 35 273 42 261 47 C 282 53 295 65 295 79 V 80 H 296 Z" class=" stroke-B1 fill-B3" style="stroke-width:2;"/></g><text x="235" y="-10" class="text-bold fill-N1" style="text-anchor:middle;font-size:16px">Court manager</text></g><g class="dHJlYXN1cmVy actor"><g class="shape"><path d="M 431 73 H 346 V 72 C 346 61 355 51 370 46 C 362 42 357 35 357 28 C 357 17 371 7 388 7 C 405 7 419 17 419 28 C 419 35 414 41 406 45 C 421 50 430 60 430 71 V 72 H 431 Z" class=" stroke-B1 fill-B3" style="stroke-width:2;"/></g><text x="388.5" y="-3" class="text-bold fill-N1" style="text-anchor:middle;font-size:16px">Treasurer</text></g><g class="Y291cnQtYm9va2luZw== subject"><g class="shape"><rect x="164" y="202" width="147" height="120" class=" stroke-B1 fill-B6" style="stroke-width:3;"/></g><text x="237.5" y="267.5" class="text-bold fill-N1" style="text-anchor:middle;font-size:16px">Court Booking</text></g><g class="cGF5bWVudC1wcm92aWRlcg== external"><g class="shape"><rect x="251" y="443" width="173" height="66" class=" stroke-B2 fill-B6" style="stroke-width:2;stroke-dasharray:8,7.892511;"/></g><text x="337.5" y="481.5" class="text-bold fill-N1" style="text-anchor:middle;font-size:16px">Payment provider</text></g><g class="bWFpbC1zZXJ2aWNl external"><g class="shape"><rect x="74" y="443" width="127" height="66" class=" stroke-B2 fill-B6" style="stroke-width:2;stroke-dasharray:8,7.892511;"/></g><text x="137.5" y="481.5" class="text-bold fill-N1" style="text-anchor:middle;font-size:16px">Mail service</text></g><g class="KG1lbWJlciAtJmd0OyBjb3VydC1ib29raW5nKVswXQ== key"><marker id="mk-1820327772-2q1ox5_" markerWidth="13" markerHeight="16" refX="8.5" refY="8" viewBox="0 0 13 16" orient="auto" markerUnits="userSpaceOnUse"><polygon points="0,0 13,8 0,16" class="connection fill-B1" stroke-width="3"/></marker><path d="M 88 75.5 L 88 142 S 88 152 98 152 L 228 152 S 238 152 238 162 L 238 196" fill="none" class="connection stroke-B1" style="stroke-width:3;" marker-end="url(#mk-1820327772-2q1ox5_)" mask="url(#d2-1820327772)"/><text x="136.5" y="118" class="text-italic fill-N2" style="text-anchor:middle;font-size:16px">book a court</text></g><g class="KGNvdXJ0LW1hbmFnZXIgLSZndDsgY291cnQtYm9va2luZylbMF0= flow"><marker id="mk-1820327772-1jqy9ej_" markerWidth="10" markerHeight="12" refX="8.5" refY="6" viewBox="0 0 10 12" orient="auto" markerUnits="userSpaceOnUse"><polygon points="0,0 10,6 0,12" class="connection fill-B1" stroke-width="1"/></marker><path d="M 238 82.5 L 238 199" fill="none" class="connection stroke-B1" style="stroke-width:1;" marker-end="url(#mk-1820327772-1jqy9ej_)" mask="url(#d2-1820327772)"/><text x="309.5" y="177" class="text-italic fill-N2" style="text-anchor:middle;font-size:16px">set times and prices</text></g><g class="KHRyZWFzdXJlciAtJmd0OyBjb3VydC1ib29raW5nKVswXQ== flow"><path d="M 389 74.5 L 389 142 S 389 152 379 152 L 248 152 S 238 152 238 162 L 238 199" fill="none" class="connection stroke-B1" style="stroke-width:1;" marker-end="url(#mk-1820327772-1jqy9ej_)" mask="url(#d2-1820327772)"/><text x="328.5" y="118" class="text-italic fill-N2" style="text-anchor:middle;font-size:16px">export payments</text></g><g class="KGNvdXJ0LWJvb2tpbmcgLSZndDsgcGF5bWVudC1wcm92aWRlcilbMF0= flow"><path d="M 238 324 L 238 362 S 238 372 248 372 L 328 372 S 338 372 338 382 L 338 440.5" fill="none" class="connection stroke-B1" style="stroke-width:1;" marker-end="url(#mk-1820327772-1jqy9ej_)" mask="url(#d2-1820327772)"/><text x="287.5" y="413" class="text-italic fill-N2" style="text-anchor:middle;font-size:16px">charge a card</text></g><g class="KGNvdXJ0LWJvb2tpbmcgLSZndDsgbWFpbC1zZXJ2aWNlKVswXQ== flow"><path d="M 238 324 L 238 362 S 238 372 228 372 L 148 372 S 138 372 138 382 L 138 440.5" fill="none" class="connection stroke-B1" style="stroke-width:1;" marker-end="url(#mk-1820327772-1jqy9ej_)" mask="url(#d2-1820327772)"/><text x="67" y="413" class="text-italic fill-N2" style="text-anchor:middle;font-size:16px">send a confirmation</text></g><mask id="d2-1820327772" maskUnits="userSpaceOnUse" x="-99" y="-126" width="631" height="736"><rect x="-99" y="-126" width="631" height="736" fill="white"/><rect x="93" y="102" width="87" height="21" fill="rgba(0,0,0,0.75)"/><rect x="242" y="161" width="135" height="21" fill="rgba(0,0,0,0.75)"/><rect x="271" y="102" width="115" height="21" fill="rgba(0,0,0,0.75)"/><rect x="240" y="397" width="95" height="21" fill="rgba(0,0,0,0.75)"/><rect x="-1" y="397" width="136" height="21" fill="rgba(0,0,0,0.75)"/></mask></svg></svg>';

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
                values: [
                  {
                    field: "Responsibility",
                    text: "Holds a slot for one member while the card is charged.",
                  },
                ],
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
            values: [
              {
                field: "Definition",
                text: "The page that shows every court and its free and taken slots for one day.",
              },
            ],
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
    review: {
      format: 1,
      title: "Review of this write",
      totals:
        "3 files · 1 added · 2 changed · 1 renamed · 1 removed · 1 diagram changed · section text changed",
      blocks: [
        {
          kind: "heading",
          name: "03-context-and-scope.md",
          folder: "docs/arc42",
          counts: "1 diagram changed",
        },
        {
          kind: "card",
          key: "0.0",
          level: "item",
          badge: {
            text: "diagram changed",
            tone: "changed",
          },
          entry_kind: null,
          name: "context-court-booking",
          place: {
            label: "line 15",
            link: {
              file: "docs/arc42/03-context-and-scope.md",
              line: 15,
            },
          },
          note: "1 edge added, 0 removed",
          toggle: { show: "Show the diagram", hide: "Hide the diagram" },
          body: [
            {
              kind: "sketch",
              caption: "After: context-court-booking",
              svg: AFTER_SVG,
              width: 640,
              alt: "+ Treasurer → Mail service: send receipts",
            },
            {
              kind: "sketch",
              caption: "Before: context-court-booking",
              svg: BEFORE_SVG,
              width: 547,
              alt: "+ Treasurer → Mail service: send receipts",
            },
            {
              kind: "list",
              title: null,
              tone: "plain",
              items: [
                {
                  text: "+ Treasurer → Mail service: send receipts",
                  place: null,
                },
              ],
            },
          ],
        },
        {
          kind: "heading",
          name: "05-building-block-view.md",
          folder: "docs/arc42",
          counts: "1 added · 1 changed · section text changed",
        },
        {
          kind: "card",
          key: "1.0",
          level: "item",
          badge: {
            text: "section text",
            tone: "changed",
          },
          entry_kind: null,
          name: "Building Block View",
          place: {
            label: "line 47",
            link: {
              file: "docs/arc42/05-building-block-view.md",
              line: 47,
            },
          },
          note: null,
          toggle: null,
          body: [
            {
              kind: "card",
              key: "1.0.0",
              level: "unit",
              badge: {
                text: "changed",
                tone: "changed",
              },
              entry_kind: null,
              name: null,
              place: {
                label: "line 47",
                link: {
                  file: "docs/arc42/05-building-block-view.md",
                  line: 47,
                },
              },
              note: null,
              toggle: null,
              body: [
                {
                  kind: "text",
                  text: "Why this split. Booking is cut off from Payment so that a slot is secured in the database before any card is charged, which is how ADR-03 keeps Booking correctness. Notification and Administration are separate because neither may slow down or block a booking.",
                  tone: "removed",
                },
                {
                  kind: "text",
                  text: "Why this split. Booking is cut off from Payment so that a slot is secured in the database before any card is charged, which is how ADR-03 keeps Booking correctness. Notification and Administration are separate because neither may block a booking.",
                  tone: "plain",
                },
              ],
            },
          ],
        },
        {
          kind: "card",
          key: "1.1",
          level: "item",
          badge: {
            text: "changed",
            tone: "changed",
          },
          entry_kind: "Building block",
          name: "Booking",
          place: {
            label: "line 58",
            link: {
              file: "docs/arc42/05-building-block-view.md",
              line: 58,
            },
          },
          note: null,
          toggle: null,
          body: [
            {
              kind: "field",
              label: "Responsibility",
              tone: "plain",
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
            {
              kind: "card",
              key: "1.1.0",
              level: "item",
              badge: {
                text: "added",
                tone: "added",
              },
              entry_kind: "Building block",
              name: "Slot lock",
              place: {
                label: "line 66",
                link: {
                  file: "docs/arc42/05-building-block-view.md",
                  line: 66,
                },
              },
              note: null,
              toggle: null,
              body: [
                {
                  kind: "field",
                  label: "Responsibility",
                  tone: "plain",
                  segments: [
                    {
                      op: "same",
                      text: "Holds a slot for one member while the card is charged.",
                    },
                  ],
                },
              ],
            },
          ],
        },
        {
          kind: "heading",
          name: "12-glossary.md",
          folder: "docs/arc42",
          counts: "1 changed · 1 renamed · 1 removed",
        },
        {
          kind: "card",
          key: "2.0",
          level: "item",
          badge: {
            text: "renamed",
            tone: "changed",
          },
          entry_kind: "Glossary term",
          name: "Playing court",
          place: {
            label: "line 7",
            link: {
              file: "docs/arc42/12-glossary.md",
              line: 7,
            },
          },
          note: "was term-court",
          toggle: null,
          body: [
            {
              kind: "field",
              label: "Term",
              tone: "plain",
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
          kind: "card",
          key: "2.1",
          level: "item",
          badge: {
            text: "removed",
            tone: "removed",
          },
          entry_kind: "Glossary term",
          name: "Schedule",
          place: {
            label: "was line 8",
            link: null,
          },
          note: null,
          toggle: { show: "Show its text", hide: "Hide its text" },
          body: [
            {
              kind: "field",
              label: "Definition",
              tone: "removed",
              segments: [
                {
                  op: "same",
                  text: "The page that shows every court and its free and taken slots for one day.",
                },
              ],
            },
          ],
        },
        {
          kind: "card",
          key: "2.2",
          level: "item",
          badge: {
            text: "changed",
            tone: "changed",
          },
          entry_kind: "Glossary term",
          name: "Slot",
          place: {
            label: "line 8",
            link: {
              file: "docs/arc42/12-glossary.md",
              line: 8,
            },
          },
          note: null,
          toggle: null,
          body: [
            {
              kind: "field",
              label: "Definition",
              tone: "plain",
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
    },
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
