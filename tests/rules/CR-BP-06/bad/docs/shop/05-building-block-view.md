<a id="section-building-block-view"></a>
# Building Block View

```d2
ordering: Ordering
payment: Payment
catalogue: Product catalogue
ordering -> payment: "requests payment (HTTPS)"
ordering -> catalogue: "reads prices"
```

Ordering requests payment from Payment.
It reads the prices from the product catalogue.
Payment is separate because only it handles card data.
