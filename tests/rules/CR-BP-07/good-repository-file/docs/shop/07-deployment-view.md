<a id="section-deployment-view"></a>
# Deployment View

The hosting partner starts the shop with [start.sh](../../deploy/start.sh); it waits until both containers report healthy:

```sh
docker compose up --detach --wait
```
