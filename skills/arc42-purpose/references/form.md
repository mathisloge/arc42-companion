# Section 1.1 forms

The strict forms `arc42-purpose` writes. `label:<key>` stands for the Label text, resolved as in `companion/skill-behaviour.md` (Keep the document's form). `<…>` is a value the user confirmed.

## Contents

1. [Parts](#1-parts)
2. [System or Single-repo documentation](#2-system-or-single-repo-documentation)
3. [Subsystem documentation](#3-subsystem-documentation)

## 1. Parts

Under the 1.1 heading, in this order. An optional part that is not written leaves no Label.

| Part | Label | Present | Content |
|---|---|---|---|
| Why | none | always | a paragraph of one to three sentences, the first text of 1.1 |
| Success | `purpose.success` | always, except in a subsystem | one line |
| Functions | `purpose.functions` | always | a list of three to five items; in a subsystem one to three, its own |
| Horizons | `purpose.horizons`, with `purpose.next` and `purpose.later` | optional | at most one Next and one Later entry, each one or more sentences, one sentence per source line; Later reads "Not designed for.", then "Revisit when …" on a continuation line |
| Non-goals | `purpose.non-goals` | optional | a list |
| Requirement sources | `purpose.sources` | optional | one line of links; in AsciiDoc directly below an empty `//` line comment, so Asciidoctor renders it after the list before it instead of nesting it into that list's last item |
| System purpose | `purpose.system` | only in a subsystem, last | a link to the system's `section-requirements-overview` |

- The heading is `label:section.1.1` with the anchor `section-requirements-overview`, one level below chapter 1, before 1.2. Keep an existing heading's text and level; make sure the anchor sits on it.
- Nothing else in the section: no sub-headings, tables or images.
- **An open stage** (Success or Functions the user cannot answer yet, or an optional part they want kept visible) keeps its Label line, and an Open point stands in place of its content (`companion/skill-behaviour.md`, Open point). The Why is never an Open point: without it 1.1 stays Not yet written.

```markdown
**label:purpose.success:**

<!-- arc42:todo -->
label:open-point.lead: how many orders a month the shop needs, and by when, is not decided.
```

In AsciiDoc the Label line is `label:purpose.success::` with nothing after it, followed by the `// arc42:todo` line and the visible line.

## 2. System or Single-repo documentation

Markdown:

```markdown
<a id="section-requirements-overview"></a>
### label:section.1.1

The cocktail maker mixes drinks at private events, so that a host can serve guests without a bartender. It replaces hand-mixing from a printed recipe card.

**label:purpose.success:** Fifty machines in use at events by the end of 2027, each serving an evening without a call to the maker.

**label:purpose.functions:**

- Mix a drink from a recipe chosen on the touch screen.
- Hold up to four bottles per Pod and track their fill level.
- Guide the Operator through refilling, cleaning and calibration.

**label:purpose.horizons:**

- **label:purpose.next:** Recipes shared between machines, by mid-2027.
  Kept cheap: a second source of recipes besides the touch screen ([milestone](https://github.com/example/cocktail-maker/milestone/4)).
- **label:purpose.later:** Perhaps machines rented out per event. Not designed for.
  Revisit when a rental partner asks.

**label:purpose.non-goals:**

- Selling drinks: the machine takes no payment.

**label:purpose.sources:** [Issue tracker](https://github.com/example/cocktail-maker/issues), [milestones](https://github.com/example/cocktail-maker/milestones)
```

AsciiDoc:

```asciidoc
[[section-requirements-overview]]
=== label:section.1.1

The cocktail maker mixes drinks at private events, so that a host can serve guests without a bartender. It replaces hand-mixing from a printed recipe card.

label:purpose.success:: Fifty machines in use at events by the end of 2027, each serving an evening without a call to the maker.

.label:purpose.functions
* Mix a drink from a recipe chosen on the touch screen.
* Hold up to four bottles per Pod and track their fill level.
* Guide the Operator through refilling, cleaning and calibration.

.label:purpose.horizons
label:purpose.next:: Recipes shared between machines, by mid-2027.
Kept cheap: a second source of recipes besides the touch screen (https://github.com/example/cocktail-maker/milestone/4[milestone]).
label:purpose.later:: Perhaps machines rented out per event. Not designed for.
Revisit when a rental partner asks.

.label:purpose.non-goals
* Selling drinks: the machine takes no payment.

//
label:purpose.sources:: https://github.com/example/cocktail-maker/issues[Issue tracker], https://github.com/example/cocktail-maker/milestones[milestones]
```

## 3. Subsystem documentation

The Why paragraph, the Functions list (one to three items: what this subsystem contributes to the system's Functions, none of them restated from the system's 1.1), optionally Horizons and Non-goals, and last the system link, rendered for the setup (`companion/skill-behaviour.md`, Write by the conventions). No Success line.

The example is a subsystem in another repository than its System documentation, so the system link is an absolute forge URL on the default branch. In the same repository it is a relative link from this page: `[Cocktail maker](../system/01-introduction-and-goals.md#section-requirements-overview)`.

```markdown
<a id="section-requirements-overview"></a>
### label:section.1.1

The Station pumps and chills the ingredients for one Pod, so that the Pod pours cold drinks without a cooling unit of its own. It replaces the ice bath the host refilled by hand during an event.

**label:purpose.functions:**

- Pump each ingredient at the dose the Pod asks for.
- Keep the ingredients between 2 and 6 °C.
- Report fill levels and faults to the Pod.

**label:purpose.system:** [Cocktail maker](https://github.com/example/cocktail-maker/blob/main/docs/system/01-introduction-and-goals.md#section-requirements-overview)
```

In AsciiDoc the system link is a description-list line, `label:purpose.system:: <link>`; across repositories `https://…[Cocktail maker]`, in the same one a relative `xref:` or `link:`. Under Antora it reads `xref:system::index.adoc#section-requirements-overview[Cocktail maker]` either way.
