<a id="section-context-and-scope"></a>
# Context and Scope

```d2
shop: "Shop\nsells goods to customers"
customer: "Customer\nbuys goods"
payment-provider: "Payment provider\nsettles card payments"
customer -> shop: "places orders"
shop -> customer: "sends order status"
payment-provider -> shop: "Card payment"
shop -> payment-provider: "Card payment"
```

| Partner | Interface | Started by | Input | Output |
|---|---|---|---|---|
| <a id="cp-customer"></a>Customer | <a id="if-storefront"></a>Storefront | Customer | orders | order status |
| <a id="cp-payment-provider"></a>Payment provider | <a id="if-card-payment"></a>Card payment | Shop | payment results | card payment requests |
