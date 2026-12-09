<a id="section-solution-strategy"></a>
## Solution Strategy

<a id="sa-01"></a>
### SA-01 Charge cards only through the payment provider's hosted page

Card data goes from the customer's browser straight to the provider, so Payment never stores or sees a card number.

*Serves*: [Secure payment data](../system/01-introduction-and-goals.md#qg-02), [Card payments only through the contracted provider](../system/02-architecture-constraints.md#con-01), [Runs in the EU](../system/02-architecture-constraints.md#con-02) · *Details*: [Payment](05-building-block-view.md#bb-payment)
