<a id="section-context-and-scope"></a>
# Context and Scope

```d2
ordering: "Ordering\ntakes orders" {
  class: subject
  if-storefront: "Shop front" { shape: port }
  if-order-payment: "Order payment" { shape: port }
}
customer: "Customer\nbuys goods"
payment: "Payment\ntakes card payments"
customer -> ordering.if-storefront: "places orders"
ordering.if-order-payment -> payment: "requests payment"
```

| Partner | Interface | Started by | Input | Output |
|---|---|---|---|---|
| [Customer](https://github.com/example/shop-system/blob/main/docs/system/03-context-and-scope.md#cp-customer) | [Storefront](https://github.com/example/shop-system/blob/main/docs/system/03-context-and-scope.md#if-storefront) | Customer | | |
| [Payment](https://github.com/example/shop-system/blob/main/docs/system/05-building-block-view.md#bb-payment) | [Order payment](https://github.com/example/shop-system/blob/main/docs/system/05-building-block-view.md#if-order-payment) | Ordering | | |
