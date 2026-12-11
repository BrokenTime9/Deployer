
from projects.services.docker_service import run_container


result = run_container(
        image_name="deployer-7d881035-2737-4bf5-8cbc-acccfc602dd3",
        container_port=3000
        )

print(result)
