from subprocess import run
from deployments.models import Deployment
from deployments.services.detector import detect_project
from deployments.services.docker_service import build_image, generate_dockerfile, run_container
from deployments.services.cloudflare_service import start_tunnel

import time
import socket
import urllib.request
import urllib.error
from urllib.parse import urlparse

from deployments.services.supabase_service import sync_deployment


def wait_for_public_url(url, timeout=1200, interval=10):
    hostname = urlparse(url).hostname

    if not hostname:
        return False

    start_time = time.time()

    while time.time() - start_time < timeout:
        try:
            socket.getaddrinfo(hostname, 443)

            request = urllib.request.Request(
                url,
                headers={"User-Agent": "Deployer-Health-Check"}
            )

            with urllib.request.urlopen(request, timeout=10) as response:
                if response.status < 500:
                    return True

        except urllib.error.HTTPError as error:
            if error.code < 500:
                return True

        except (socket.gaierror, urllib.error.URLError, TimeoutError, OSError):
            pass

        time.sleep(interval)

    return False

def deploy_project(deployment_id):
    deployment = Deployment.objects.get(id=deployment_id)

    try:
        config = detect_project(deployment.project_path)

        generate_dockerfile(deployment.project_path,
                            config)

        deployment.status = "building"
        deployment.save()
        sync_deployment(deployment)

        image_name = f"deployer-{deployment.id}"

        build_result = build_image(deployment.project_path,
                                   str(deployment.id))

        if not build_result["success"]:
            raise Exception(build_result.get("error","Build failed"))

        deployment.image_name = image_name
        deployment.status = "built"
        deployment.save()
        sync_deployment(deployment)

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
        deployment.status = "starting"

        deployment.save()
        sync_deployment(deployment)

        tunnel_result = start_tunnel(
                host_port= deployment.host_port,
                deployment_id=str(deployment_id)
                )

        if not tunnel_result["success"]:
            raise Exception(tunnel_result["error"])

        deployment.deployment_url = tunnel_result["url"]
        deployment.tunnel_pid = tunnel_result["process_id"]
        deployment.status="starting"
        deployment.save()
        sync_deployment(deployment)

        if not wait_for_public_url(deployment.deployment_url):
            raise Exception("Public deployment URL did not become accessible within 20 minutes")

        deployment.status = "running"
        deployment.save()
        sync_deployment(deployment)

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
        sync_deployment(deployment)

        return {
                "success": False,
                "error":str(error)
                }
