<a id="section-context-and-scope"></a>
# Context and Scope

```d2
ordering: "Ordering\ntakes orders"
customer: "Customer\nbuys goods"
payment-provider: "PSP\nsettles card payments"
customer -> ordering: "places orders"
ordering -> customer: "sends order status"
payment-provider -> ordering: "Card payment"
```

| Partner | Interface | Started by | Input | Output |
|---|---|---|---|---|
| [Customer](https://github.com/example/shop-system/blob/main/docs/system/03-context-and-scope.md#cp-customer) | [Storefront](https://github.com/example/shop-system/blob/main/docs/system/03-context-and-scope.md#if-storefront) | Customer | | |
| [Payment](https://github.com/example/shop-system/blob/main/docs/system/05-building-block-view.md#bb-payment) | [Order payment](https://github.com/example/shop-system/blob/main/docs/system/05-building-block-view.md#if-order-payment) | Ordering | | |
