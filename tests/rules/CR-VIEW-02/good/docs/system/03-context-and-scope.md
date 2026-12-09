<a id="section-context-and-scope"></a>
# Context and Scope

```d2
shop: "Shop\nsells goods to customers"
customer: "Customer\nbuys goods"
payment-provider: "Payment provider\nsettles card payments"
customer -> shop: "places orders"
shop -> customer: "sends order status"
payment-provider -> shop: "Card payment"
fraud-scoring: "Fraud scoring\nrates orders"
shop -> fraud-scoring: "order details"
fraud-scoring -> shop: "risk scores"
shop -> payment-provider: "Card payment"
```

| Partner | Input | Output | Interface |
|---|---|---|---|
| <a id="cp-customer"></a>Customer | orders | order status | |
| <a id="cp-payment-provider"></a>Payment provider | payment results | card payment requests | <a id="if-card-payment"></a>Card payment |
| <a id="cp-fraud-scoring"></a>Fraud scoring | risk scores | order details | |
