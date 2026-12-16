from subprocess import run
from deployments.models import Deployment
from deployments.services.detector import detect_project
from deployments.services.docker_service import build_image, generate_dockerfile, run_container
from deployments.services.cloudflare_service import start_tunnel


def deploy_project(deployment_id):
    deployment = Deployment.objects.get(id=deployment_id)

    try:
        config = detect_project(deployment.project_path)

        generate_dockerfile(deployment.project_path,
                            config)

        deployment.status = "building"
        deployment.save()

        image_name = f"deployer-{deployment.id}"

        build_result = build_image(deployment.project_path,
                                   str(deployment.id))

        if not build_result["success"]:
            raise Exception(build_result.get("error","Build failed"))

        deployment.image_name = image_name
        deployment.status = "built"
        deployment.save()

        run_result = run_container(
                image_name,
                config["port"]
                )

        if not run_result["success"]:
            raise Exception(run_result["error"])

        deployment.container_id = run_result["container_id"]
        deployment.container_name = run_result["container_name"]
        deployment.host_port = run_result["host_port"]
        deployment.deployment_url = run_result["url"]
        deployment.status = "running"

        deployment.save()

        tunnel_result = start_tunnel(
                host_port= deployment.host_port,
                deployment_id=str(deployment_id)
                )

        if not tunnel_result["success"]:
            raise Exception(tunnel_result["error"])

        deployment.deployment_url = tunnel_result["url"]
        deployment.tunnel_pid = tunnel_result["process_id"]

        deployment.status="running"
        deployment.save()

        return {
                "success":True,
                "deployment_id": str(deployment_id),
                "image_name":image_name,
                "container_id":deployment.container_id,
                "deployment_url":deployment.deployment_url,
                "status": deployment.status
                }
    except Exception as error:
        deployment.status = "failed"
        deployment.save()

        return {
                "success": False,
                "error":str(error)
                }
