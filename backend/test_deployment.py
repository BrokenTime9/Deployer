import os
import django

os.environ.setdefault(
        "DJANGO_SETTINGS_MODULE",
        "config.settings"
        )

django.setup()

from deployments.services.deployment_service import deploy_project


result = deploy_project(
        "7d881035-2737-4bf5-8cbc-acccfc602dd3"
        )

print(result)
