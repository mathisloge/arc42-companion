<a id="section-runtime-view"></a>
# Runtime View

## RS-01 Checkout of a paid order

Ordering takes the order, Payment takes the card payment.

<a id="rs-02"></a>
### RS-02 Customer cancels a paid order

| | |
|---|---|
| Why kept | Cancelling crosses Ordering and Payment, and the refund is easy to get wrong. |

Ordering cancels the order; Payment refunds the card payment.
