<a id="section-concepts"></a>
# Cross-cutting Concepts

## Security

Every request carries the session cookie; the shop renews it after a payment.

Card payments run on the payment provider's hosted page,
so card numbers never reach a server of the shop and the shop
stays out of the scope of the yearly card audit.
