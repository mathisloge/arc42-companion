<a id="section-deployment-view"></a>
# Deployment View

The shop runs as two containers on one host of the hosting partner; [docker-compose.yml](../../deploy/docker-compose.yml) is the whole setup.

Only the database volume survives a redeploy:

```yaml
services:
  db:
    image: postgres:16
    volumes:
      - data:/var/lib/postgresql/data
volumes:
  data: {}
# the shop container is stateless
# and keeps nothing on the host
```

The health check the hosting partner calls:

```ts
export function health(): Response {
  const checks = [
    database.ping(),
    provider.ping(),
    queue.ping(),
  ];
  const failed = checks.filter((ok) => !ok);
  return new Response(null, {
    status: failed.length === 0 ? 200 : 503,
  });
}
// one line more than a config block may have
```

```d2
direction: right
host: Host {
  shop: Shop
  db: Database
}
host.shop -> host.db: "stores orders"
partner: Hosting partner
partner -> host.shop: "health check"
partner -> host: "deploys"
shop2: Spare shop
shop3: Spare shop
shop4: Spare shop
```
