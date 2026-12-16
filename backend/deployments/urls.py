from django.urls import path
from . import views

urlpatterns = [
        path('health/',views.health_check, name='health_check'),
       path('deployments/',
        views.list_deployments_view,
        name='list_deployments'
),
       path('deployments/<uuid:deployment_id>/',
        views.deployment_detail_view,
        name='deployment_detail'
),
        path('deployments/clone/',views.clone_repository,name='clone_repository'),
        path('deployments/<uuid:deployment_id>/deploy/',views.deploy_repository,name='deploy_repository'),
        path('deployments/<uuid:deployment_id>/stop/',
        views.stop_deployment_view,
        name='stop_deployment'
),
        path('deployments/<uuid:deployment_id>/restart/',
        views.restart_deployment_view,
        name='restart_deployment'
),
       path('deployments/<uuid:deployment_id>/delete/',
        views.delete_deployment_view,
        name='delete_deployment'
),
 
        ]
