<a id="section-architecture-constraints"></a>
## Architecture Constraints

### Legal and regulatory

<!-- arc42:todo -->
The hosting contract is still being negotiated.
| Open point: which contract fixes the region is not known. | Owner |
|---|---|
| Legal | Purchasing |

| Id | Constraint | Imposed by | Shapes |
|---|---|---|---|
| [CON-01](#con-01) | Personal data stays in EU data centres | **fixed** · GDPR | — |

<a id="con-01"></a>**CON-01 Personal data stays in EU data centres**

- **Background:** The shop sells to customers in the EU.
- **Consequence:** No hosting region outside the EU, so the US CDN is out.
