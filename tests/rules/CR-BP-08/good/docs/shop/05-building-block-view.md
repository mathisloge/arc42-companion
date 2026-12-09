<a id="section-building-block-view"></a>
# Building Block View

The shop splits ordering from payment, because only payment handles card data.

## Blocks

- Ordering: takes orders and keeps the cart. *Code*: `services/ordering/src`
- Payment: the only block that handles card data. *Code*: `services/payment/src`
- Catalogue: products and prices. *Code*: `services/catalogue/src`

## Libraries

Eight libraries, one of them explained, so the list is no dump:

- `shop-core`
- `shop-ordering`
- `shop-payment`
- `shop-catalogue`
- `shop-notifications`
- `shop-reporting`
- `shop-admin`
- `shop-common`, shared by every block above

## Seven folders

- services/ordering/src
- services/payment/src
- services/catalogue/src
- libs/common/src
- libs/money/src
- tools/seed/src
- OrderService

## Owners

| Folder | Owner |
|---|---|
| services/ordering/src | team Orders |
| services/payment/src | team Payments |
| services/catalogue/src | team Orders |
| libs/common/src | team Orders |
| libs/money/src | team Payments |
| tools/seed/src | team Orders |
| OrderService | team Orders |
| shop::payment::client | team Payments |

## Words

| Partner |
|---|
| Customer |
| Payment provider |
| Hosting partner |
| Courier |
| Tax office |
| Warehouse |
| Support |
| Bank |
