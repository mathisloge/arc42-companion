<a id="section-building-block-view"></a>
# Building Block View

```d2
ordering: "Ordering"
payment: "Payment"
payment -> ordering: "Payment result"
```

| Interface | Started by | With | Data |
|---|---|---|---|
| <a id="if-payment-result"></a>Payment result | [payment](#bb-payment) | [ordering](#bb-ordering) | order id, paid amount, result |

<a id="bb-ordering"></a>
## Ordering

| | |
|---|---|
| Responsibility | Takes orders, tracks their state and confirms them to the customer. |

<a id="bb-payment"></a>
## Payment

| | |
|---|---|
| Responsibility | Takes card payments for orders and reports each result to Ordering. |
| Subsystem documentation | [Payment](../payment/01-introduction-and-goals.adoc#section-introduction-and-goals) |
