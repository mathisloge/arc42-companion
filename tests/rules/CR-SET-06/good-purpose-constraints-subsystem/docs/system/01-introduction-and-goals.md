<a id="section-introduction-and-goals"></a>
# Introduction and Goals

The Station mixes cocktails from up to four Pods.

<a id="section-requirements-overview"></a>
## Requirements Overview

The Station drives the pumps of up to four Pods, so that a recipe is poured in the right amounts.

**Functions:**

- Pour a recipe's amounts from the Pods.
- Stop every pump on a fault.

**Purpose of the system:** [Requirements Overview](https://github.com/example/shop-system/blob/main/docs/system/01-introduction-and-goals.md#section-requirements-overview)

<a id="section-quality-goals"></a>
## Quality Goals

The quality goals of this system are in the [System documentation](https://github.com/example/shop-system/blob/main/docs/system/01-introduction-and-goals.md#section-quality-goals).
This subsystem helps meet:

| Goal | How |
|---|---|
| [QG-01](https://github.com/example/shop-system/blob/main/docs/system/01-introduction-and-goals.md#qg-01) | Its pump driver enforces the stop on every fault. |

<a id="section-stakeholders"></a>
## Stakeholders

### System stakeholders

| Stakeholder | Concerns here | Expectations here |
|---|---|---|
| [`operator`](https://github.com/example/shop-system/blob/main/docs/system/01-introduction-and-goals.md#sh-operator) | Swapping a pump tube takes one tool | Calibration steps |

### Subsystem stakeholders

| ID | Role | Concerns | Expectations |
|---|---|---|---|
| <a id="sh-station-maintainer"></a>`station-maintainer` | Station maintainer | Every pump can be replaced in 30 minutes | Wiring layout |
