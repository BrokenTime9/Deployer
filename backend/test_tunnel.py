from deployments.services.cloudflare_service import start_tunnel

from deployments.services.
result = start_tunnel(
    host_port=32771,
    deployment_id="ef2dc9c8-cb3a-4c57-925b-4e36e2d8174d"
)

print(result)
