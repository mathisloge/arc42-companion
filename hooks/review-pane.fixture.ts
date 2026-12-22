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
  '<svg xmlns="http://www.w3.org/2000/svg" data-d2-version="v0.12.0" preserveAspectRatio="xMinYMin meet" viewBox="0 0 701 670"><svg class="d2-642044269 d2-svg" width="701" height="670" viewBox="-106 -126 701 670"><rect x="-106" y="-126" width="701" height="670" class=" fill-N7" stroke-width="0"/><style>.d2-642044269 .text{font-family:d2-642044269-font-regular}@font-face{font-family:d2-642044269-font-regular;src:url(data:font/woff2;base64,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)}.d2-642044269 .text-bold{font-family:d2-642044269-font-bold}@font-face{font-family:d2-642044269-font-bold;src:url(data:font/woff2;base64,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)}.shape{shape-rendering:geometricPrecision;stroke-linejoin:round}.connection{stroke-linecap:round;stroke-linejoin:round}.edge-label-wash{fill-opacity:0.86}.d2-642044269 .fill-N1{fill:#0A0F25}.d2-642044269 .fill-N2{fill:#676C7E}.d2-642044269 .fill-N7{fill:#FFFFFF}.d2-642044269 .fill-B1{fill:#0D32B2}.d2-642044269 .fill-B3{fill:#E3E9FD}.d2-642044269 .fill-B6{fill:#F7F8FE}.d2-642044269 .stroke-B1{stroke:#0D32B2}.d2-642044269 .stroke-B2{stroke:#0D32B2}.appendix text.text{fill:#0A0F25}@media screen and (prefers-color-scheme:dark){.d2-642044269 .fill-N1{fill:#CDD6F4}.d2-642044269 .fill-N2{fill:#BAC2DE}.d2-642044269 .fill-N7{fill:#1E1E2E}.d2-642044269 .fill-B1{fill:#CBA6f7}.d2-642044269 .fill-B3{fill:#6C7086}.d2-642044269 .fill-B6{fill:#313244}.d2-642044269 .stroke-B1{stroke:#CBA6f7}.d2-642044269 .stroke-B2{stroke:#CBA6f7}.appendix text.text{fill:#CDD6F4}} </style><g class="bWVtYmVy actor"><g class="shape"><path d="M 112 73 H 39 V 72 C 39 61 47 51 60 46 C 53 42 49 35 49 28 C 49 17 61 7 75 7 C 90 7 102 17 102 28 C 102 35 98 41 91 45 C 104 50 112 60 112 71 V 72 H 112 Z" class=" stroke-B1 fill-B3" style="stroke-width:1.5;"/></g><text x="75.5" y="-3" class="text-bold fill-N1" style="text-anchor:middle;font-size:16px">Member</text></g><g class="Y291cnQtbWFuYWdlcg== actor"><g class="shape"><path d="M 273 81 H 151 V 80 C 151 66 164 54 185 48 C 174 43 167 35 167 26 C 167 12 187 0 212 0 C 237 0 257 12 257 26 C 257 35 250 42 238 47 C 259 53 272 65 272 79 V 80 H 273 Z" class=" stroke-B1 fill-B3" style="stroke-width:1.5;"/></g><text x="212" y="-10" class="text-bold fill-N1" style="text-anchor:middle;font-size:16px">Court manager</text></g><g class="dHJlYXN1cmVy actor"><g class="shape"><path d="M 440 73 H 355 V 72 C 355 61 364 51 379 46 C 371 42 366 35 366 28 C 366 17 380 7 397 7 C 414 7 428 17 428 28 C 428 35 423 41 415 45 C 430 50 439 60 439 71 V 72 H 440 Z" class=" stroke-B1 fill-B3" style="stroke-width:1.5;"/></g><text x="397.5" y="-3" class="text-bold fill-N1" style="text-anchor:middle;font-size:16px">Treasurer</text></g><g class="Y291cnQtYm9va2luZw== subject"><g class="shape"><rect x="145" y="172" width="133" height="120" rx="6" class=" stroke-B1 fill-B6" style="stroke-width:3;"/></g><text x="211.5" y="237.5" class="text-bold fill-N1" style="text-anchor:middle;font-size:16px">Court Booking</text></g><g class="cGF5bWVudC1wcm92aWRlcg== external"><g class="shape"><rect x="132" y="399" width="159" height="44" rx="6" class=" stroke-B2 fill-B6" style="stroke-width:1.5;stroke-dasharray:6,5.960315;"/></g><text x="211.5" y="426.5" class="text-bold fill-N1" style="text-anchor:middle;font-size:16px">Payment provider</text></g><g class="bWFpbC1zZXJ2aWNl external"><g class="shape"><rect x="341" y="399" width="113" height="44" rx="6" class=" stroke-B2 fill-B6" style="stroke-width:1.5;stroke-dasharray:6,5.960315;"/></g><text x="397.5" y="426.5" class="text-bold fill-N1" style="text-anchor:middle;font-size:16px">Mail service</text></g><g class="KG1lbWJlciAtJmd0OyBjb3VydC1ib29raW5nKVswXQ== key"><marker id="mk-642044269-2q1ox5_" markerWidth="13" markerHeight="16" refX="8.5" refY="8" viewBox="0 0 13 16" orient="auto" markerUnits="userSpaceOnUse"><polygon points="0,0 13,8 0,16" class="connection fill-B1" stroke-width="3"/></marker><path d="M 75 75.25 L 75 224 S 75 232 83 232 L 139 232" fill="none" class="connection stroke-B1" style="stroke-width:3;" marker-end="url(#mk-642044269-2q1ox5_)" mask="url(#d2-642044269)"/><rect x="-6" y="142" width="79" height="21" rx="4" class="edge-label-wash fill-N7"/><text x="33.5" y="157" class="text fill-N2" style="text-anchor:middle;font-size:13px">book a court</text></g><g class="KGNvdXJ0LW1hbmFnZXIgLSZndDsgY291cnQtYm9va2luZylbMF0= flow"><marker id="mk-642044269-1jqy9ej_" markerWidth="10" markerHeight="12" refX="8.5" refY="6" viewBox="0 0 10 12" orient="auto" markerUnits="userSpaceOnUse"><polygon points="0,0 10,6 0,12" class="connection fill-B1" stroke-width="1"/></marker><path d="M 212 82.25 L 212 169" fill="none" class="connection stroke-B1" style="stroke-width:1;" marker-end="url(#mk-642044269-1jqy9ej_)" mask="url(#d2-642044269)"/><rect x="213" y="116" width="119" height="21" rx="4" class="edge-label-wash fill-N7"/><text x="272.5" y="131" class="text fill-N2" style="text-anchor:middle;font-size:13px">set times and prices</text></g><g class="KHRyZWFzdXJlciAtJmd0OyBjb3VydC1ib29raW5nKVswXQ== flow"><path d="M 383 74.25 L 383 204 S 383 212 375 212 L 281 212" fill="none" class="connection stroke-B1" style="stroke-width:1;" marker-end="url(#mk-642044269-1jqy9ej_)" mask="url(#d2-642044269)"/><rect x="280" y="185" width="103" height="21" rx="4" class="edge-label-wash fill-N7"/><text x="331.5" y="200" class="text fill-N2" style="text-anchor:middle;font-size:13px">export payments</text></g><g class="KGNvdXJ0LWJvb2tpbmcgLSZndDsgcGF5bWVudC1wcm92aWRlcilbMF0= flow"><path d="M 211 294 L 211 396.75" fill="none" class="connection stroke-B1" style="stroke-width:1;" marker-end="url(#mk-642044269-1jqy9ej_)" mask="url(#d2-642044269)"/><rect x="212" y="335" width="83" height="21" rx="4" class="edge-label-wash fill-N7"/><text x="253.5" y="350" class="text fill-N2" style="text-anchor:middle;font-size:13px">charge a card</text></g><g class="KHRyZWFzdXJlciAtJmd0OyBtYWlsLXNlcnZpY2UpWzBd flow"><marker id="mk-642044269-4gth4y_" markerWidth="10" markerHeight="12" refX="8.5" refY="6" viewBox="0 0 10 12" orient="auto" markerUnits="userSpaceOnUse"><polygon points="0,0 10,6 0,12" fill="#d6336c" class="connection" stroke-width="1"/></marker><path d="M 411 74.25 L 411 396.75" stroke="#d6336c" fill="none" class="connection" style="stroke-width:1;" marker-end="url(#mk-642044269-4gth4y_)" mask="url(#d2-642044269)"/><rect x="412" y="226" width="83" height="21" rx="4" class="edge-label-wash fill-N7"/><text x="453.5" y="241" class="text fill-N2" style="text-anchor:middle;font-size:13px">send receipts</text></g><g class="KGNvdXJ0LWJvb2tpbmcgLSZndDsgbWFpbC1zZXJ2aWNlKVswXQ== flow"><path d="M 280 252 L 368 252 S 376 252 376 260 L 376 396.75" fill="none" class="connection stroke-B1" style="stroke-width:1;" marker-end="url(#mk-642044269-1jqy9ej_)" mask="url(#d2-642044269)"/><rect x="280" y="228" width="119" height="21" rx="4" class="edge-label-wash fill-N7"/><text x="339.5" y="243" class="text fill-N2" style="text-anchor:middle;font-size:13px">send a confirmation</text></g><mask id="d2-642044269" maskUnits="userSpaceOnUse" x="-106" y="-126" width="701" height="670"><rect x="-106" y="-126" width="701" height="670" fill="white"/><rect x="-5" y="143" width="77" height="19" fill="rgba(0,0,0,0.75)"/><rect x="214" y="117" width="117" height="19" fill="rgba(0,0,0,0.75)"/><rect x="281" y="186" width="101" height="19" fill="rgba(0,0,0,0.75)"/><rect x="213" y="336" width="81" height="19" fill="rgba(0,0,0,0.75)"/><rect x="413" y="227" width="81" height="19" fill="rgba(0,0,0,0.75)"/><rect x="281" y="229" width="117" height="19" fill="rgba(0,0,0,0.75)"/></mask></svg></svg>';

/** The Before sketch of the changed diagram. */
const BEFORE_SVG =
  '<svg xmlns="http://www.w3.org/2000/svg" data-d2-version="v0.12.0" preserveAspectRatio="xMinYMin meet" viewBox="0 0 582 630"><svg class="d2-1536520028 d2-svg" width="582" height="630" viewBox="-101 -126 582 630"><rect x="-101" y="-126" width="582" height="630" class=" fill-N7" stroke-width="0"/><style>.d2-1536520028 .text{font-family:d2-1536520028-font-regular}@font-face{font-family:d2-1536520028-font-regular;src:url(data:font/woff2;base64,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)}.d2-1536520028 .text-bold{font-family:d2-1536520028-font-bold}@font-face{font-family:d2-1536520028-font-bold;src:url(data:font/woff2;base64,d09GMgABAAAAAAe0AAoAAAAAC2AAAAdpAAILhQAAAAAAAAAAAAAAAAAAAAAAAAAABmAAfAqQWI0LCzoAATYCJANwBCAFNgcgA1MEAICqqqrqn1XNPMPDNCIzIjMi0iPDPdMjPMMjPMIjOiIyPCIj0mOxcPfIyAqP8Fh8yYgMj8yEZYnMyMhMz8rwrKqucu+sys42i+zOSo+szqzMrMzsymWpLOjOyMzKyszIrMrOgszIzM4EyHIPz4SChO6ualiyu6EiErobqjoBOs3vPfH/S9epbqzptnd4GCwGg8H0vTEUg8HiYXECOBzg9EoNY+oEHzoYAEcL6HWoACrRxQCafTlCelFGTABlCRzHc5Tyy0B/AMABwrBob3BBD72i0O+VKQD3hKTqQY6koCKTdBiAvoLeBBwIgCTw2ARAgxRwUEMPG1rQBjdWYQ3WYRO2Ybui1FIb2KDLjWk9thgGlT8rXyifKZeUC8pJ5YRyXPlY+Y1ytD/fBNXS7M8HMBeg+wGuC8BUTVzoZa5MQEC/fHmJUxSGER/MFr/G9ES1Vp+sVs8S0llWWnJmQknStOSUnPSUpDQ2I1+TPlXLJzEVk2MxhKLl+CqGUDQqdDP5EQnfEwTKZBJ+KAjLpfFxEo7HmRyrcZ+9J0jRKEIxJj8q9ESZinUd+F0mOziStYTxAgnH41mC2y14vcKBWAxgKibHnkARFQRwrKmcx1QCSYbAe6RxEo77ProhSHfne6/FmRwDFXKE01GffK2QRB8gdGa5NF4g6AUVg/tcvN+055XjJCxIVpy5JPCaTe6rgiRP8rU8z5XoE1LHmTxm8hLGN5/t7OVcaet9YggdSks6FmOyy3Ml2s3CtwTpgUcaf0zCPnLyUxIeySNnFWMnzmQLg7DvMOZCKRmPI/Q5Ew/PUDTaLd8k4RuCdB2h0S75EQlfFgTpcsZphMaYilHmY+4uweuGOPRVjA+dYfKvZ3qGLzKOZbMJaUU3FxEKLvypIFn9S5OliId0JZ+OcPfcjI6PJ+ZRtZ0iWwrSvQIPlmxu9mIc87CROJNPpLs/OClID0qoRxqv9n0+xuRzJHz2qvHkw1skLAhq+u2sERqznPjDlwhtlkNEID4fA4OA0CiTT830HL89GDw5RkPnmXytkGNU8AqfRFk38xyO6diR+BwfW+yRLmf49p1g8s2sLPL2P+W30SjjGFVJN0j4JpNHEbreMvRH+3ptnaOu0NzxNq9teE202To35y/s3emoSDQY55Q3nu7cvrjwYk0neljHL5o7hvs3uPcPtXXUrSgjLf6dGwzmptICf8NKz0BT/nfBliXtS9EydGxt9kHdYf5w8sHV2UeHdk7op7SqXcV8+Yc9P7b3/DjvQ742wTWlVT+BlqE/NW01Opa4nI7lgWJH+7OOpuDaef+z2vEgZeStl2+NpGCU2V3eutYdvr1TU4ymOT+Uly/7V5+heumq/i3a4F7+n405CZszG3N8LYlXdZq/ws6yG/SP+IuB0cgnXPOYTZtj9dUUb3J6FgR7a32DRovDudNrHrpf+lNomGOjtX5rR+fCwOtWe3Gj7rK916y31DaL9bXOEk20uGqpyzMLL1jPRml7e/XW3ppy05s/VzWfiYwG9/AHHDlkULNCcz/7fJrB0rBwUbEds9nCzTVioKO9IbC+dsHCntriPvuMco1pn6Os1NJWsrjLrztQNWJaac7pxYvH1f7MQbO1MY83n5qT9eId/v18W6G1qtWfZzGzS+tdfeG0qnmLfIZK3fPZGTNSTW09y6pt82xtbxYtuqtbZ8pbq9OtyTety99Q9u/MmQO58zLphVOZ2gcQR3+1lz90++j5+1cNRwa+qG18A3eYs7q72RAxzSSJqmVtqRsuNkKcDB7hv3eYSy31BXlkUUlp22t9/vJIdsUdfa7iimRX3NHnTrggTgY/4v/vNJe1N/X5yyPZFXf02uA2F9JZ3UarbWtHpy2w0VpX12+1BTo7bFv7rbXbioqc9WJRc1GxuVmsNztR/9np4B5+rCknr3vNroBnwWBvbYX+6n6+9f1Wg9HyT2CFhwy/qzgZTPTyx5pLjOkXh2e+/fsdKdq7pXo8ZqWrc3vFJZp/zMken5H61eMD33wcNDnWejxVXuPfRF/EMqsqT7PL//LWrmLbmh4orKd1nXfM3t+sStnxxruDgcE7BXN1Se9FMvpy1yPG2pv6/OWRbMsTvbarpykyGRTs3F8WFWLk5MRw3fPh6c4P+J3TncP1z3cfm8Dglxmq7zIHlqWpcwOH1t34drgxeizVMcxvSWn82YLo7nP/6a90t5ogTkYmUZX71GB4mpv71GB4CmrELAAJyIIEgAdQCeAZ/RoEAGXvXUr+dvfSadb/qgn3dwB44j/6LgA8W/2TileVr26r+7kXIOBAbxPieetwT15NAOr9rypfVar7o9jiJ2npBbThLkD9aKGNKKYv0ULdaKFmZNJpKKA1EMnXmEtrkEenYC7NQA5JQyWdC5HMhsh1QaRWiLQwj8dF8kuI5BrSyTtIpfNhpQxJNBFJJA0ioJxXwVqLPUjCCiRE2EDiwSmnTj+rWPlETDm88EEnBvA6tmAFVqETy7ERAbRhCwZQhAYMYANWohYlAOUhynx0AQAAAAAABgAAAA==)}.shape{shape-rendering:geometricPrecision;stroke-linejoin:round}.connection{stroke-linecap:round;stroke-linejoin:round}.edge-label-wash{fill-opacity:0.86}.d2-1536520028 .fill-N1{fill:#0A0F25}.d2-1536520028 .fill-N2{fill:#676C7E}.d2-1536520028 .fill-N7{fill:#FFFFFF}.d2-1536520028 .fill-B1{fill:#0D32B2}.d2-1536520028 .fill-B3{fill:#E3E9FD}.d2-1536520028 .fill-B6{fill:#F7F8FE}.d2-1536520028 .stroke-B1{stroke:#0D32B2}.d2-1536520028 .stroke-B2{stroke:#0D32B2}.appendix text.text{fill:#0A0F25}@media screen and (prefers-color-scheme:dark){.d2-1536520028 .fill-N1{fill:#CDD6F4}.d2-1536520028 .fill-N2{fill:#BAC2DE}.d2-1536520028 .fill-N7{fill:#1E1E2E}.d2-1536520028 .fill-B1{fill:#CBA6f7}.d2-1536520028 .fill-B3{fill:#6C7086}.d2-1536520028 .fill-B6{fill:#313244}.d2-1536520028 .stroke-B1{stroke:#CBA6f7}.d2-1536520028 .stroke-B2{stroke:#CBA6f7}.appendix text.text{fill:#CDD6F4}} </style><g class="bWVtYmVy actor"><g class="shape"><path d="M 73 73 H 0 V 72 C 0 61 8 51 21 46 C 14 42 10 35 10 28 C 10 17 22 7 36 7 C 51 7 63 17 63 28 C 63 35 59 41 52 45 C 65 50 73 60 73 71 V 72 H 73 Z" class=" stroke-B1 fill-B3" style="stroke-width:1.5;"/></g><text x="36.5" y="-3" class="text-bold fill-N1" style="text-anchor:middle;font-size:16px">Member</text></g><g class="Y291cnQtbWFuYWdlcg== actor"><g class="shape"><path d="M 245 81 H 123 V 80 C 123 66 136 54 157 48 C 146 43 139 35 139 26 C 139 12 159 0 184 0 C 209 0 229 12 229 26 C 229 35 222 42 210 47 C 231 53 244 65 244 79 V 80 H 245 Z" class=" stroke-B1 fill-B3" style="stroke-width:1.5;"/></g><text x="184" y="-10" class="text-bold fill-N1" style="text-anchor:middle;font-size:16px">Court manager</text></g><g class="dHJlYXN1cmVy actor"><g class="shape"><path d="M 380 73 H 295 V 72 C 295 61 304 51 319 46 C 311 42 306 35 306 28 C 306 17 320 7 337 7 C 354 7 368 17 368 28 C 368 35 363 41 355 45 C 370 50 379 60 379 71 V 72 H 380 Z" class=" stroke-B1 fill-B3" style="stroke-width:1.5;"/></g><text x="337.5" y="-3" class="text-bold fill-N1" style="text-anchor:middle;font-size:16px">Treasurer</text></g><g class="Y291cnQtYm9va2luZw== subject"><g class="shape"><rect x="120" y="198" width="133" height="44" rx="6" class=" stroke-B1 fill-B6" style="stroke-width:3;"/></g><text x="186.5" y="225.5" class="text-bold fill-N1" style="text-anchor:middle;font-size:16px">Court Booking</text></g><g class="cGF5bWVudC1wcm92aWRlcg== external"><g class="shape"><rect x="200" y="359" width="159" height="44" rx="6" class=" stroke-B2 fill-B6" style="stroke-width:1.5;stroke-dasharray:6,5.960315;"/></g><text x="279.5" y="386.5" class="text-bold fill-N1" style="text-anchor:middle;font-size:16px">Payment provider</text></g><g class="bWFpbC1zZXJ2aWNl external"><g class="shape"><rect x="37" y="359" width="113" height="44" rx="6" class=" stroke-B2 fill-B6" style="stroke-width:1.5;stroke-dasharray:6,5.960315;"/></g><text x="93.5" y="386.5" class="text-bold fill-N1" style="text-anchor:middle;font-size:16px">Mail service</text></g><g class="KG1lbWJlciAtJmd0OyBjb3VydC1ib29raW5nKVswXQ== key"><marker id="mk-1536520028-2q1ox5_" markerWidth="13" markerHeight="16" refX="8.5" refY="8" viewBox="0 0 13 16" orient="auto" markerUnits="userSpaceOnUse"><polygon points="0,0 13,8 0,16" class="connection fill-B1" stroke-width="3"/></marker><path d="M 37 75.25 L 37 140 S 37 148 45 148 L 145 148 S 153 148 153 156 L 153 192" fill="none" class="connection stroke-B1" style="stroke-width:3;" marker-end="url(#mk-1536520028-2q1ox5_)" mask="url(#d2-1536520028)"/><rect x="43" y="123" width="79" height="21" rx="4" class="edge-label-wash fill-N7"/><text x="82.5" y="138" class="text fill-N2" style="text-anchor:middle;font-size:13px">book a court</text></g><g class="KGNvdXJ0LW1hbmFnZXIgLSZndDsgY291cnQtYm9va2luZylbMF0= flow"><marker id="mk-1536520028-1jqy9ej_" markerWidth="10" markerHeight="12" refX="8.5" refY="6" viewBox="0 0 10 12" orient="auto" markerUnits="userSpaceOnUse"><polygon points="0,0 10,6 0,12" class="connection fill-B1" stroke-width="1"/></marker><path d="M 220 82.25 L 220 195" fill="none" class="connection stroke-B1" style="stroke-width:1;" marker-end="url(#mk-1536520028-1jqy9ej_)" mask="url(#d2-1536520028)"/><rect x="101" y="100" width="119" height="21" rx="4" class="edge-label-wash fill-N7"/><text x="160.5" y="115" class="text fill-N2" style="text-anchor:middle;font-size:13px">set times and prices</text></g><g class="KHRyZWFzdXJlciAtJmd0OyBjb3VydC1ib29raW5nKVswXQ== flow"><path d="M 338 74.25 L 338 140 S 338 148 330 148 L 228 148 S 220 148 220 156 L 220 195" fill="none" class="connection stroke-B1" style="stroke-width:1;" marker-end="url(#mk-1536520028-1jqy9ej_)" mask="url(#d2-1536520028)"/><rect x="240" y="152" width="103" height="21" rx="4" class="edge-label-wash fill-N7"/><text x="291.5" y="167" class="text fill-N2" style="text-anchor:middle;font-size:13px">export payments</text></g><g class="KGNvdXJ0LWJvb2tpbmcgLSZndDsgcGF5bWVudC1wcm92aWRlcilbMF0= flow"><path d="M 187 244 L 187 284 S 187 292 195 292 L 272 292 S 280 292 280 300 L 280 356.75" fill="none" class="connection stroke-B1" style="stroke-width:1;" marker-end="url(#mk-1536520028-1jqy9ej_)" mask="url(#d2-1536520028)"/><rect x="201" y="268" width="83" height="21" rx="4" class="edge-label-wash fill-N7"/><text x="242.5" y="283" class="text fill-N2" style="text-anchor:middle;font-size:13px">charge a card</text></g><g class="KGNvdXJ0LWJvb2tpbmcgLSZndDsgbWFpbC1zZXJ2aWNlKVswXQ== flow"><path d="M 187 244 L 187 284 S 187 292 179 292 L 102 292 S 94 292 94 300 L 94 356.75" fill="none" class="connection stroke-B1" style="stroke-width:1;" marker-end="url(#mk-1536520028-1jqy9ej_)" mask="url(#d2-1536520028)"/><rect x="125" y="296" width="119" height="21" rx="4" class="edge-label-wash fill-N7"/><text x="184.5" y="311" class="text fill-N2" style="text-anchor:middle;font-size:13px">send a confirmation</text></g><mask id="d2-1536520028" maskUnits="userSpaceOnUse" x="-101" y="-126" width="582" height="630"><rect x="-101" y="-126" width="582" height="630" fill="white"/><rect x="44" y="124" width="77" height="19" fill="rgba(0,0,0,0.75)"/><rect x="102" y="101" width="117" height="19" fill="rgba(0,0,0,0.75)"/><rect x="241" y="153" width="101" height="19" fill="rgba(0,0,0,0.75)"/><rect x="202" y="269" width="81" height="19" fill="rgba(0,0,0,0.75)"/><rect x="126" y="297" width="117" height="19" fill="rgba(0,0,0,0.75)"/></mask></svg></svg>';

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
              width: 531,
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
