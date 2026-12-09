<a id="section-quality-scenarios"></a>
## Quality Requirements

<a id="section-quality-scenarios-by-goal"></a>
### Quality Scenarios

<a id="scenarios-qg-01"></a>
#### QG-01 Human safety

<a id="qs-02"></a>
##### QS-02 Every pump and valve of a Pod is at rest within 200 ms of an `EmergencyStop`

| | |
|---|---|
| **Goal** | [QG-01](01-introduction-and-goals.md#qg-01) |
| **Q42** | `#safe` |
| **Kind** | failure |
| **Source** | A Guest cancels a drink, or the Station fails a mix |
| **Stimulus** | A Pod receives `EmergencyStop` |
| **Artifact** | Pod firmware, pump and valve drivers |
| **Response** | Every pump stands still and no valve moves |
| **Measure** | Time from arrival of the frame to the last pump step or valve movement, after which nothing moves for 200 ms; worst case over 50 stops per Pod |
| **Target** | ≤ 200 ms |
| **Floor** | ≤ 500 ms |
| **State** | proposed |
