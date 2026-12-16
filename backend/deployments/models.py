import uuid
from django.db import models

class Deployment(models.Model):

    STATUS_CHOICES = [

            ('cloned','Cloned'),
            ('building','Building'),
            ('built','Built'),
            ('starting','Starting'),
            ('running','Running'),
            ('failed','Failed'),
            ('stopped','Stopped'),
    ]

    id = models.UUIDField(
            primary_key=True,
            default=uuid.uuid4,
            editable=False
    )

    repo_url = models.URLField()

    project_path = models.CharField(
            max_length=500
    )

    image_name = models.CharField(
            max_length=255,
            blank=True,
            null=True
            )

    container_id = models.CharField(
            max_length=255,
            blank=True,
            null=True
            )

    container_name = models.CharField(
            max_length=255,
            blank=True,
            null=True
            )

    host_port = models.PositiveIntegerField(
            blank=True,
            null=True
            )

    deployment_url = models.URLField(
            blank=True,
            null=True
            )

    tunnel_pid = models.PositiveIntegerField(
             null=True,
            blank=True
    )

    status = models.CharField(
            max_length=20,
            choices=STATUS_CHOICES,
            default='cloned'

    )

    created_at = models.DateTimeField(
            auto_now_add=True
    )

    updated_at = models.DateTimeField(
            auto_now=True
    )

    def __str__(self):
        return f"{self.repo_url} - {self.status}"
