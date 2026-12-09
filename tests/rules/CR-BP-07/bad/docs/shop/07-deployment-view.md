<a id="section-deployment-view"></a>
# Deployment View

The shop runs as two containers on one host of the hosting partner.

```yaml
services:
  shop:
    image: shop:1.4
    ports:
      - "8080:8080"
    depends_on:
      - db
  db:
    image: postgres:16
    volumes:
      - data:/var/lib/postgresql/data
volumes:
  data: {}
```
