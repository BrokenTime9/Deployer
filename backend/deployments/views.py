from os import stat
import re
import subprocess
import uuid
import shutil

from pathlib import Path
from django.conf import settings

from rest_framework.decorators import api_view
from rest_framework.response import Response
from rest_framework import status

from .serializers import CloneRepositorySerializer, DeploymentSerializer
from .models import Deployment

from .services.deployment_service import deploy_project
from .services.lifecycle_service import delete_deployment, restart_deployment, stop_deployment



@api_view(['GET'])
def health_check(request):
    return Response({
        "status":"success",
        "message":"Deployer API is running"
        })


@api_view(["GET"])
def list_deployments_view(request):
    deployments = Deployment.objects.all().order_by("-created_at")

    serializer = DeploymentSerializer(
            deployments,
            many=True
            )

    return Response(serializer.data, status=status.HTTP_200_OK)

@api_view(["GET"])
def deployment_detail_view(request,deployment_id):
    try:
        deployment = Deployment.objects.get(id=deployment_id)

        serializer = DeploymentSerializer(
            deployment
            )

        return Response(serializer.data, status=status.HTTP_200_OK)

    except Deployment.DoesNotExist:
        return Response(
                {"error": "Deployment not found"},
                status=status.HTTP_404_NOT_FOUND
                )

@api_view(['POST'])
def clone_repository(request):

    serializer = CloneRepositorySerializer(data=request.data)

    if not serializer.is_valid():
        return Response(
                serializer.errors,
                status=status.HTTP_400_BAD_REQUEST
                )

    repo_url = serializer.validated_data['repo_url']

    project_id = str(uuid.uuid4())

    projects_dir = Path(settings.BASE_DIR) / "deployed_projects"
    projects_dir.mkdir(parents=True,exist_ok=True)

    project_dir = projects_dir / project_id

    try:

        result = subprocess.run(
                [
                    "git",
                    "clone",
                    "--depth","1",
                    "--no-recurse-submodule",
                    "--",
                    repo_url,
                    str(project_dir)
                    ],
                capture_output=True,
                text=True,
                timeout=180,
                check=True
                )
        deployment = Deployment.objects.create(
                id=project_id,
                repo_url=repo_url,
                project_path=str(project_dir),
                status='cloned'
                )

        return Response(
                        {
                            "status": "success",
                            "message": "Repository cloned successfully",
                            "project":{
                                "id": str(deployment.id),
                                "repo_url":deployment.repo_url,
                                "directory": deployment.project_path, 
                                "deployment_status": deployment.status,
                                "created_at":deployment.created_at,
                                }
                            },
                        status=status.HTTP_201_CREATED
                )


    except subprocess.TimeoutExpired:
        shutil.rmtree(project_dir,ignore_errors=True)

        return Response({
            "status": "error",
            "message": "Repository cloning timed out"
            },
            status=status.HTTP_504_GATEWAY_TIMEOUT

        )

    except subprocess.CalledProcessError as e:
        shutil.rmtree(project_dir,ignore_errors=True)

        return Response({
            "status":"error",
            "message":"Fialed to clone repository. Check wether it exists and is public",
            "details": e.stderr,
            "return_code": e.returncode

            },
            status=status.HTTP_400_BAD_REQUEST
        )

    except FileNotFoundError:
        return Response({
            "status": "error",
            "message": "Git is not installed on the server e"
            })


@api_view(['POST'])
def deploy_repository(request,deployment_id):

    try:
        deployment = Deployment.objects.get(id=deployment_id)

    except Deployment.DoesNotExist:
        return Response(
                {"success":False,"error":"Deployment not found"},
                status=status.HTTP_404_NOT_FOUND
                )

    if deployment.status == "running":
        return Response(
                {
                    "success":False,
                    "error": "Deployment is already running"
                    },
                status=status.HTTP_409_CONFLICT
                )

    result = deploy_project(deployment_id)

    if not result["success"]:
        return Response(
                result,
                status=status.HTTP_500_INTERNAL_SERVER_ERROR
                )

    return Response(
            result,
            status=status.HTTP_200_OK
            )

@api_view(['POST'])
def stop_deployment_view(request,deployment_id):
    result = stop_deployment(deployment_id)

    if not result["success"]:
        if result.get("error") == "Deployment not found":
            return Response(result,status=status.HTTP_404_NOT_FOUND)

        return Response(result,status=status.HTTP_500_INTERNAL_SERVER_ERROR)

    return Response(result,status=status.HTTP_200_OK)

@api_view(['POST'])
def restart_deployment_view(request,deployment_id):
    result = restart_deployment(deployment_id)

    if not result["success"]:
        if result.get("error") == "Deployment not found":
            return Response(result, status=status.HTTP_404_NOT_FOUND)

        return Response(result,status=status.HTTP_400_BAD_REQUEST)

    return Response(result, status=status.HTTP_200_OK)

@api_view(["DELETE"])
def delete_deployment_view(request,deployment_id):
    result = delete_deployment(deployment_id)

    if not result["success"]:
        if result.get("error") == "Deployment not found":
            return Response(result,status=status.HTTP_404_NOT_FOUND)
        return Response(result,status=status.HTTP_400_BAD_REQUEST)

    return Response(result,status=status.HTTP_200_OK)
