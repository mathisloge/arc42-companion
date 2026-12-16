<a id="section-architecture-constraints"></a>
# Architecture Constraints

## Technical

| ID | Constraint | Imposed by | Shapes |
|---|---|---|---|
| [CON-01](#con-01) | Runs on a Raspberry Pi 4 | **fixed** · Product owner | — |
| [CON-02](#con-02) | Weighs under 10 kg | **fixed** · Launch provider | — |

<a id="con-01"></a>**CON-01 Runs on a Raspberry Pi 4**

- **Background:** The chassis is built around its GPIO layout.
- **Consequence:** At most 4 GB RAM.

<a id="con-02"></a>**CON-02 Weighs under 10 kg**

- **Background:** The lander carries no more.
- **Consequence:** One battery pack only.
