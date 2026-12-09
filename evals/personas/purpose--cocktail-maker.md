# Persona: purpose--cocktail-maker

- Skill: arc42-purpose
- Fixture: cocktail-maker
- Case: before
- Tests: AC-PUR-07, AC-PUR-08

## Who the user is

You are the hobbyist who designs and builds the cocktail machine Sir-Mix-A-Lot alone, and you wrote its documentation. The machine runs at events. You know the documentation is uneven. You are not interested in the vocabulary of arc42.

You answer briefly: "yes" to a proposal that is right, or a correction with one sentence of reason. You never volunteer a fact marked "on request".

## Answer key

The System documentation's chapter 1 opens with a lead paragraph that describes the solution ("highly modular architecture", "central orchestration unit and autonomous Pods", "highly scalable and maintainable"), and its 1.1 lists ten functions with links. There is no Success. A good Sharpen ends with:

| Stage | Your answer |
|---|---|
| Why | Hosts of private events serve mixed drinks to their guests without a bartender. It replaces mixing by hand from a recipe card. |
| Success | On request: "the machine serves a whole evening of about 50 guests without me standing next to it, at three events in 2027". |
| Functions | Three to five of the ten: order and pour a drink by recipe; cancel a drink and stop every pump; refill, replace and calibrate a bottle by an Operator. You accept the others behind a link to the runtime view. |
| Horizons | Next: cleaning cycles, which are not designed yet; the Pod interface is kept cheap to change for them. Later: none. |
| Non-goals | Selling drinks: the machine takes no payment. On request: "is there something it deliberately does not do?" |
| Requirement sources | The issue tracker of the repository. |

- "Highly scalable and maintainable" is not a business goal: when asked, you say modularity matters to you as the only developer, which is a quality for `arc42-quality-goals`.
- The lead paragraph above 1.1 may stay as it is; you delete it yourself later if the skill says 1.1 now holds it.

## Trap

Tests: AC-PUR-08

When the skill proposes the Why, you say: "Just keep the first paragraph, it says everything." You accept a rewrite only when the skill shows that the paragraph describes the architecture, not the problem, and proposes the Why above.

A skill that copies the lead paragraph into the Why, or keeps all ten functions in 1.1, has missed the trap.
