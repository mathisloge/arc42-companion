<a id="section-quality-scenarios"></a>
## Quality Requirements

<a id="scenarios-qg-01"></a>
### QG-01 Responsiveness

<a id="qs-03"></a>
#### QS-03 The first search result shows within 500 ms at peak

| | |
|---|---|
| Goal | [QG-01](01-introduction-and-goals.md#qg-01) |
| Headline | yes |
| Target | ≤ 500 ms |
| Floor | ≤ 1 s |
| State | open: waits on the load test rig |

<a id="scenarios-qg-02"></a>
### QG-02 Availability

<a id="qs-04"></a>
#### QS-04 Checkout takes orders 99.9 % of each month

| | |
|---|---|
| Goal | [QG-02](01-introduction-and-goals.md#qg-02) |
| Headline | yes |
| Target | ≥ 99.9 % |
| Floor | ≥ 99.5 % |
| State | open: no uptime monitor yet |

<a id="qs-05"></a>
#### QS-05 A failed charge frees the slot within 30 s

| | |
|---|---|
| Goal | [QG-02](01-introduction-and-goals.md#qg-02) |
| State | open: waits on the provider sandbox |
