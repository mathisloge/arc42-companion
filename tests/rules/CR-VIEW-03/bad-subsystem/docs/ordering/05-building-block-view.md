<a id="section-building-block-view"></a>
# Building Block View

Level-1 entry in the System documentation: [Ordering](../system/05-building-block-view.md#bb-ordering).

```d2
ordering: "Ordering" { class: boundary
  if-storefront: "Shop front" { shape: port }
  if-order-payment: "Order payment" { shape: port }
  cart: "Cart"
  checkout: "Checkout"
  if-storefront -> cart
  checkout -> if-order-payment
}
ordering.cart -> ordering.checkout: "submits carts"
```

<a id="bb-cart"></a>
## Cart

| | |
|---|---|
| Responsibility | Keeps each customer's cart until checkout. |
| Interfaces | [Storefront](https://github.com/example/shop-system/blob/main/docs/system/03-context-and-scope.md#if-storefront) |

<a id="bb-checkout"></a>
## Checkout

| | |
|---|---|
| Responsibility | Turns a cart into an order and asks Payment to charge it. |
| Interfaces | [Order payment](https://github.com/example/shop-system/blob/main/docs/system/05-building-block-view.md#if-order-payment) |
