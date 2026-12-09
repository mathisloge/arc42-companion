<a id="section-building-block-view"></a>
# Building Block View

```d2
ordering: Ordering
payment: Payment
catalogue: Product catalogue
ordering -> payment: "requests payment (HTTPS)"
ordering -> catalogue: "reads prices"
```

Payment is separate because only it handles card data.
Ordering reads prices and requests payment.
Ordering requests payment over HTTPS from Payment.

<a id="section-payment"></a>
## Level 2: Payment

Ordering requests payment from Payment.
