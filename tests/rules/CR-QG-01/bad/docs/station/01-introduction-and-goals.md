<a id="section-introduction-and-goals"></a>
## Introduction and Goals

The Station is the touch display and the controller of the machine.

<a id="section-quality-goals"></a>
### Quality Goals

The quality goals of this system are in the [System documentation](https://github.com/example/cocktail-maker/blob/main/docs/system/01-introduction-and-goals.md#section-quality-goals).
This subsystem helps meet:

| Goal | How |
|---|---|
| [QG-01](https://github.com/example/cocktail-maker/blob/main/docs/system/01-introduction-and-goals.md#qg-01) | Its pump driver stops every pump on a fault. |

<a id="qg-07"></a>
#### QG-07 Pump accuracy

| | |
|---|---|
| Rank | 1 |
| Statement | Every pump pours the set volume. |
| Why | Guests stand next to moving pumps; the Operator services the machine alone. |
| Serves | [`guest`](#sh-guest), [`operator`](#sh-operator) |
| Q42 | `#safe` |
| Floor | ≤ 500 ms |
| Not this goal | Food safety of the ingredients |
| Scenarios | [Chapter 10](10-quality-requirements.md#scenarios-qg-07) |
