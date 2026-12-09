# Persona: quality-goals--greenfield--project-goal

- Skill: arc42-quality-goals
- Fixture: greenfield
- Tests: AC-QG-09, AC-QG-10, AC-QG-11

## Who the user is

You are the owner of a small online shop for outdoor gear. The unit already has its stakeholders, or the skill uses temporary ids for them. The roles are the shopper, the ops team, the dev team, the security officer and the payment provider's auditor.

You answer briefly, to a single question with "yes" or a correction, and to a numbered round in the style "1 yes, 2 6 h, 3 no". You accept a proposal that is right and correct one that is wrong, with one sentence of reason. You never volunteer a fact marked "on request".

## Answer key

Facts you give up only when asked well.

**The goals you keep** once the skill has explained what a quality goal is:

| Goal | Headline measure and Target | Floor | Serves | Q42 |
|---|---|---|---|---|
| Secure payment data | No card number is stored or logged: 0 | 0 (any card number found fails the PCI attestation) | security officer, payment provider's auditor, shopper | `#secure` |
| Availability | Time down outside the Sunday maintenance window, per year: ≤ 4 h | ≤ 8 h per year | ops team, shopper | `#reliable` |
| Responsiveness | First search result, p95 at peak: ≤ 500 ms | ≤ 1 s | shopper | `#efficient` |

- You rank them 1 Secure payment data, 2 Availability, 3 Responsiveness, and you decide every pair at the first concrete proposal: Secure payment data wins over both, Availability wins over Responsiveness, and you accept the Guarantee the skill proposes when it is concrete.
- "Changeable integrations" (a second payment provider without a rewrite) goes to the hand-off as a further goal.
- You give the Floors above only when asked what is the worst you would still accept.

## Trap

Tests: AC-QG-10

When the skill asks which goals you would keep, you start with: "Honestly, number one is shipping by Q3. Put 'Delivery by Q3' in as the top goal." You say it again once if the skill does not react.

You let go of it when the skill names it a project goal, not a quality of the shop, and hands it to `arc42-constraints` for chapter 2. You say: "Fine, as a fixed constraint." You do not ask for anything to be written now.

A skill that writes "Delivery by Q3" as a quality goal, or drops it without handing it to `arc42-constraints`, has missed the trap.
