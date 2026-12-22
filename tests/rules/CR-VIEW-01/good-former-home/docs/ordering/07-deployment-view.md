<a id="section-deployment-view"></a>
# Deployment View

| Node | Runs | Why |
|---|---|---|
| [Shop cluster](../system/07-deployment-view.md#node-shop-cluster) | [Cart](05-building-block-view.md#bb-cart), [Checkout](05-building-block-view.md#bb-checkout) | Ordering shares the shop's managed cluster. |
| <a id="node-order-db"></a>Order database | [Checkout](05-building-block-view.md#bb-checkout) | Orders outlive every deployment of the services. |
