<a id="section-context-and-scope"></a>
# Context and Scope

| Partner | Interface | Started by | Input | Output |
|---|---|---|---|---|
| <a id="cp-customer"></a>Customer | <a id="if-storefront"></a>Storefront | Customer | orders | order status |
| <a id="cp-payment-provider"></a>Payment provider | <a id="if-card-payment"></a>Card payment | Shop | payment results | card payment requests |
| [Payment provider](#cp-payment-provider) | <a id="if-disputes"></a>Disputes | Payment provider | chargeback notices | — |
| <a id="cp-operator"></a>Operator | — | Operator | price changes | — |
