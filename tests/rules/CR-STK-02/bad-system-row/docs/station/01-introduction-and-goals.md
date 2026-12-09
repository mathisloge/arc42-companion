<a id="section-introduction-and-goals"></a>
## Introduction and Goals

The Station mixes cocktails from up to four Pods.

<a id="section-stakeholders"></a>
### Stakeholders

#### System stakeholders

| Stakeholder | Concerns here | Expectations here |
|---|---|---|
| [`operator`](https://github.com/example/cocktail-maker/blob/main/docs/system/01-introduction-and-goals.md#sh-operator) | Swapping a Station pump tube takes one tool |  |
| [`guest`](https://github.com/example/cocktail-maker/blob/main/docs/system/01-introduction-and-goals.md#sh-guest) |  |  |

#### Subsystem stakeholders

| ID | Role | Concerns | Expectations |
|---|---|---|---|
| <a id="sh-station-maintainer"></a>`station-maintainer` | Station maintainer: repairs the Station between events | Every pump can be replaced in under 30 minutes | Wiring and pump layout per Station revision |
| <a id="sh-mechanics-team"></a>`mechanics-team` | The team building the mechanics subsystem | The Station's mounting points stay stable | Interface drawings of the mounting points |
