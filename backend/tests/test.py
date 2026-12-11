from projects.services.detector import detect_project
from projects.services.docker_service import build_image, generate_dockerfile

project_id="7d881035-2737-4bf5-8cbc-acccfc602dd3"
project_path = f"deployed_projects/{project_id}"

config = detect_project(project_path)

generate_dockerfile(project_path,config)

result = build_image(project_path,project_id)

print(result)

