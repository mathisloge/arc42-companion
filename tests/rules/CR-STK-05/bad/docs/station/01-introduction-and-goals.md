<a id="section-introduction-and-goals"></a>
## Introduction and Goals

The Station mixes cocktails from up to four Pods.

<a id="section-stakeholders"></a>
### Stakeholders

#### System stakeholders

| Stakeholder | Concerns here | Expectations here |
|---|---|---|
| [`operator`](https://github.com/example/cocktail-maker/blob/main/docs/system/01-introduction-and-goals.md#sh-operator) | Swapping a Station pump tube takes one tool | Calibration steps for the Station's pumps |

#### Subsystem stakeholders

| ID | Role | Concerns | Expectations |
|---|---|---|---|
| <a id="sh-operator"></a>`operator` | Operator: runs the machine at an event, without a technical background | Refilling, swapping a bottle, changing a tube and calibrating can be done alone in a few minutes, and are never dangerous | Step-by-step service procedures per Pod type, with the safe-state precondition at the top |
| <a id="sh-station-maintainer"></a>`station-maintainer` | Station maintainer: repairs the Station between events | Every pump can be replaced in under 30 minutes | Wiring and pump layout per Station revision |
