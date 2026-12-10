from django.urls import path
from . import views

urlpatterns = [
        path('health/',views.health_check, name='health_check'),
        path('deployments/clone/',views.clone_repository,name='clone_repository')
        ]
