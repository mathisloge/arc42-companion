<a id="section-building-block-view"></a>
# Building Block View

```d2
ordering: Ordering
payment: Payment
ordering -> payment: "requests (card) payment (HTTPS)"
```

Ordering requests card payment from Payment.
Ordering requests payment over HTTPS from Payment.
