from django.urls import path
from . import views

urlpatterns = [
        path('health/',views.health_check, name='health_check'),
        path('deployments/clone/',views.clone_repository,name='clone_repository'),
        path('deployments/<uuid:deployment_id>/deploy/',views.deploy_repository,name='deploy_repository')
 
        ]
