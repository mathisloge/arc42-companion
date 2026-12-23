<a id="section-architecture-constraints"></a>
## Architecture Constraints

### Technical

| ID | Constraint | Imposed by | Shapes |
|---|---|---|---|
| [CON-01](#con-01) | Card payments only through the contracted provider | **fixed** · Finance | [ADR-01](09-architecture-decisions.md#adr-01) |

<a id="con-01"></a>**CON-01 Card payments only through the contracted provider**

- **Background:** The shop's payment contract names one provider until 2028.
- **Consequence:** No second provider can take over when it is down.
