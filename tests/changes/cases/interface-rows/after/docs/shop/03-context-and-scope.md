<a id="section-context-and-scope"></a>
# Context and Scope

| Partner | Interface | Started by | Input | Output |
|---|---|---|---|---|
| <a id="cp-customer"></a>Customer | <a id="if-storefront"></a>Storefront | Customer | orders, cancellations | order status |
| <a id="cp-payment-provider"></a>Payment provider | <a id="if-disputes"></a>Disputes | Payment provider | chargeback notices | — |
| [Payment provider](#cp-payment-provider) | <a id="if-refunds"></a>Refunds | Shop | refund results | refund requests |
| <a id="cp-operator"></a>Operator | — | Operator | price changes | sales figures |
