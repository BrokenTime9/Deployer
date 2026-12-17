from .supabase_client import supabase


def sync_deployment(deployment):
    repo_name = deployment.repo_url.rstrip("/").split("/")[-1]

    if repo_name.endswith(".git"):
        repo_name = repo_name[:-4]

    payload = {
        "id": str(deployment.id),
        "repo_name": repo_name,
        "repo_url": deployment.repo_url,
        "deployment_url": deployment.deployment_url,
        "status": deployment.status,
        "updated_at": deployment.updated_at.isoformat(),
    }

    response = (
        supabase
        .table("public_deployments")
        .upsert(payload, on_conflict="id")
        .execute()
    )

    return response
