<a id="section-deployment-view"></a>
# Deployment View

The shop runs as one container; its start script reads:

    PORT=8080  # TODO read it from the environment
    exec shop --port "$PORT"

- The container runs on one host.

    Its logs go to the host journal.
