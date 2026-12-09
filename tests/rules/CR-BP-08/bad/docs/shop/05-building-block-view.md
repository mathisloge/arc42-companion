<a id="section-building-block-view"></a>
# Building Block View

The shop splits ordering from payment, because only payment handles card data.

## Modules

- `shop-core`
- `shop-ordering`
- `shop-payment`
- `shop-catalogue`
- `shop-notifications`
- `shop-reporting`
- `shop-admin`
- `shop-api`
- `shop-common`

## Source folders

| Folder |
|---|
| services/ordering/src |
| services/payment/src |
| services/catalogue/src |
| libs/common/src |
| libs/money/src |
| tools/seed/src |
| OrderService |
| shop::payment::client |

## Build order

1. `shop-common`
2. `shop-core`
3. `shop-catalogue`
4. `shop-ordering`
5. `shop-payment`
6. `shop-notifications`
7. `shop-reporting`
8. `shop-admin`
