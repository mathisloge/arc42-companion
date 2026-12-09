<a id="section-context-and-scope"></a>
# Context and Scope

```d2
ordering: "Ordering\ntakes orders"
customer: "Customer\nbuys goods"
payment-provider: "Payment   provider\nsettles card payments"
customer -> ordering: "places orders"
ordering -> customer: "sends order status"
payment-provider -> ordering: "Card payment"
fraud-scoring: "Fraud scoring\nrates orders"
ordering -> fraud-scoring: "Fraud check"
fraud-scoring -> ordering: "Fraud check"
```

| Partner | Input | Output | Interface |
|---|---|---|---|
| [Customer](../system/03-context-and-scope.md#cp-customer) | see home | see home | |
| [*Payment provider*](../system/03-context-and-scope.md#cp-payment-provider) | see home | | [Card payment](../system/03-context-and-scope.md#if-card-payment) |
| <a id="cp-fraud-scoring"></a>Fraud scoring | risk scores | order details | <a id="if-fraud-check"></a>Fraud check |
