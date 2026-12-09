<a id="section-context-and-scope"></a>
# Context and Scope

The Shop talks to the payment provider.

```d2
shop: "Shop" { class: subject }
payment-provider: "Payment provider" { class: external }
shop -> payment-provider: "card payment" { class: key }
```
