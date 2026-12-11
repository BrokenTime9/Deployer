import os
import django
from deployments.services.deployment_service import deploy_project

os.environ.setdefault(
        "DJANGO_SETTINGS_MODULE",
        "backend.settings"
        )

django.setup()


result = deploy_project(
        "7d881035-2737-4bf5-8cbc-acccfc602dd3"
        )

print(result)
