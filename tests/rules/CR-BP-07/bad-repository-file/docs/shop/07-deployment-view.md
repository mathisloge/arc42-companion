<a id="section-deployment-view"></a>
# Deployment View

The hosting partner starts the shop with this script:

```sh
#!/bin/sh
set -eu
docker compose pull
docker compose up --detach --wait
```
