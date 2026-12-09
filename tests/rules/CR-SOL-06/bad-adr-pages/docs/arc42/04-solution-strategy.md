<a id="section-solution-strategy"></a>
## Solution Strategy

<a id="sa-01"></a>
### SA-01 Confirm orders from the provider's webhook

A lost redirect then delays nothing: the order is confirmed when the provider reports the payment.

*Serves*: [Availability](01-introduction-and-goals.md#qg-01) · *Details*: [ADR-02](adr/0002-confirm-orders-from-the-webhook.md#adr-02) deprecated

<a id="sa-02"></a>
### SA-02 Charge cards only through the payment provider's hosted page

Card data goes from the customer's browser straight to the provider, so no shop component ever stores or sees a card number.

*Serves*: [Secure payment data](01-introduction-and-goals.md#qg-02), [Card payments only through the contracted provider](02-architecture-constraints.md#con-01) · *Details*: [ADR-01](adr/0001-charge-cards-only-through-the-hosted-page.md#adr-01) superseded, [Payment](05-building-block-view.md#bb-payment)
