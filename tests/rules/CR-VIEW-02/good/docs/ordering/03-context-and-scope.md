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
ordering -> fraud-scoring: "order details"
```

| Partner | Input | Output | Interface |
|---|---|---|---|
| [Customer](../system/03-context-and-scope.md#cp-customer) | see home | see home | |
| [*Payment provider*](../system/03-context-and-scope.md#cp-payment-provider) | see home | | [Card payment](../system/03-context-and-scope.md#if-card-payment) |
| [Fraud scoring](../system/03-context-and-scope.md#cp-fraud-scoring) | | see home | |
