<a id="section-introduction-and-goals"></a>
## Introduction and Goals

<a id="section-requirements-overview"></a>
### Requirements Overview

The cocktail maker mixes drinks at private events, so that a host can serve guests without a bartender. It replaces hand-mixing from a printed recipe card.

| | |
|---|---|
| Success | Fifty machines in use at events by the end of 2027, each serving an evening without a call to the maker. |

**Functions:**

- Mix a drink from a recipe chosen on the touch screen.
- Hold up to four bottles per Pod and track their fill level.

**Horizons:**

- **Next:** Recipes shared between machines, by mid-2027.
- **Later:** Perhaps machines rented out per event. Not designed for; revisit when a rental partner asks.

**Non-goals:**

- Selling drinks: the machine takes no payment.

**Requirement sources:** [Issue tracker](https://github.com/example/cocktail-maker/issues)

<a id="section-quality-goals"></a>
### Quality Goals

| Rank | Goal | Statement | Headline measure |
|---|---|---|---|
| 1 | [QG-01 Human safety](#qg-01) | No Guest or Operator is harmed by a mechanism. | Time until every pump is at rest after a fault: ≤ 300 ms |
| 2 | [QG-02 Cost per machine](#qg-02) | A machine stays affordable for a private host. | Bill of materials: ≤ 400 € |
