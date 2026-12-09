<a id="section-architecture-constraints"></a>
## Architecture Constraints

### Technical

| ID | Constraint | Imposed by | Shapes |
|---|---|---|---|
| [CON-01](#con-01) | Runs on a Raspberry Pi 4 | Product owner | [ADR-03](09-architecture-decisions.md#adr-03), [QG-02](01-introduction-and-goals.md#qg-02) |
| [CON-04](#con-04) | Talks to the Pods over I2C | **fixed** · Pod supplier | — |

<a id="con-01"></a>**CON-01 Runs on a Raspberry Pi 4**

- **Background:** The Pods' mechanics are built around its GPIO layout ([hardware spec](https://github.com/example/cocktail-maker/blob/main/docs/hardware.md)).
- **Consequence:** At most 4 GB RAM and no GPU, so on-device inference is out.

### Organisational

| ID | Constraint | Imposed by | Shapes |
|---|---|---|---|
| [CON-02](#con-02) | First sale by the end of 2027 | **negotiable** · Investors, with the managing director | — |

<a id="con-02"></a>**CON-02 First sale by the end of 2027**

- **Background:** The second funding round depends on it.

<a id="con-05"></a>**CON-05 Two developers at most**

- **Background:** The budget pays for two.
- **Consequence:**

### Lifted constraints

- <a id="con-03"></a>CON-03 Python 3.9 only: lifted 2026-11-04, the operations platform moved to Python 3.12.
