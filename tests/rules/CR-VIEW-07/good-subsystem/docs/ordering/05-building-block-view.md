<a id="section-building-block-view"></a>
# Building Block View

Level-1 entry in the System documentation: [Ordering](../system/05-building-block-view.md#bb-ordering).

```d2
cart: "Cart"
checkout: "Checkout"
cart -> checkout: "submits carts"
```

<a id="bb-cart"></a>
## Cart

| | |
|---|---|
| Responsibility | Keeps each customer's cart until checkout. |
| Interfaces | [Payment result](../system/05-building-block-view.md#if-payment-result) |

<a id="bb-checkout"></a>
## Checkout

| | |
|---|---|
| Responsibility | Turns a cart into an order and asks Payment to charge it. |
