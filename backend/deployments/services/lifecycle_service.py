import shutil
from pathlib import Path
from threading import ExceptHookArgs
from django.conf import settings

from deployments.models import Deployment

from deployments.services.cloudflare_service import start_tunnel, stop_tunnel, wait_for_public_url
from deployments.services.docker_service import get_container_host_port, is_container_running, remove_container, start_container, stop_container
from deployments.services.supabase_service import sync_deployment


def stop_deployment(deployment_id):
    try:
        deployment = Deployment.objects.get(id=deployment_id)

        if deployment.status == "stopped":
            return {
                    "success": True,
                    "message": "Deployment is already stopped"
                    }

        if deployment.tunnel_pid:
            tunnel_result = stop_tunnel(deployment.tunnel_pid)

            if not tunnel_result["success"]:
                return tunnel_result

        if deployment.container_id:
            container_result = stop_container(deployment.container_id)

            if not container_result["success"]:
                return container_result

        deployment.status = "stopped"
        deployment.save()
        sync_deployment(deployment)

        return {
                "success": True,
                "deployment_id": str(deployment.id),
                "status": deployment.status
                }

    except Deployment.DoesNotExist:
        return{
                "success": False,
                "error": "Deployment not found"
                }



def restart_deployment(deployment_id):
    try:
        deployment = Deployment.objects.get(id=deployment_id)

        if deployment.status == "running" and deployment.tunnel_pid:
            return {
                "success": False,
                "error": "Deployment is already running"
            }

        if not deployment.container_id:
            return {
                "success": False,
                "error": "No Docker container found"
            }

        if not is_container_running(deployment.container_id):

            container_result = start_container(
                deployment.container_id
            )

            if not container_result["success"]:
                return container_result

        host_port = get_container_host_port(
            deployment.container_id
        )

        deployment.host_port = host_port
        deployment.save()
        sync_deployment(deployment)

        tunnel_result = start_tunnel(
            host_port=host_port,
            deployment_id=str(deployment.id)
        )

        if not tunnel_result["success"]:
            return tunnel_result

        deployment.deployment_url = tunnel_result["url"]
        deployment.tunnel_pid = tunnel_result["process_id"]
        deployment.status = "starting"
        deployment.save()
        sync_deployment(deployment)

        if not wait_for_public_url(deployment.deployment_url):
            raise Exception("Public deployment URL did not become accessible within 20 minutes")

        deployment.status = "running"
        deployment.save()  
        sync_deployment(deployment)

        return {
            "success": True,
            "deployment_id": str(deployment.id),
            "deployment_url": deployment.deployment_url,
            "host_port": deployment.host_port,
            "tunnel_pid": deployment.tunnel_pid,
            "status": deployment.status
        }

    except Deployment.DoesNotExist:
        return {
            "success": False,
            "error": "Deployment not found"
        }

    except Exception as error:
        return {
            "success": False,
            "error": str(error)
        }

def safe_delete_project(project_path):
    if not project_path:
        return

    project_path = Path(project_path).resolve()

    projects_root = (
            Path(settings.BASE_DIR) / "deployed_projects"
            ).resolve()

    if not project_path.is_relative_to(projects_root):
        raise ValueError("Invalid project directory")

    if project_path.exists():
        shutil.rmtree(project_path)

def delete_deployment(deployment_id):
    try:
        deployment = Deployment.objects.get(id=deployment_id)

        if deployment.tunnel_pid:
            tunnel_result = stop_tunnel(deployment.tunnel_pid)

            if not tunnel_result["success"]:
                return tunnel_result

        if deployment.container_id:
            container_result = remove_container(
                    deployment.container_id
                    )

            if not container_result["success"]:
                return container_result

        safe_delete_project(deployment.project_path)

        deployment.delete()

        return {
                "success": True,
                "message": "Deployment deleted successfully"
                }

    except Deployment.DoesNotExist:
        return {
                "success": False,
                "error": "Deployment not found"
                }

    except Exception as error:
        return {
                "success": False,
                "error": str(error)
                }
