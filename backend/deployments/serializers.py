from django.utils.ipv6 import ValidationError
from rest_framework import serializers
from urllib.parse import urlparse
import re

class CloneRepositorySerializer(serializers.Serializer):
    repo_url = serializers.URLField()

    def validate_repo_url(self,value):
        parsed = urlparse(value)

        if parsed.scheme != "https":
            raise serializers.ValidationError(
                    "Only HTTPS Github URLs are allowed"
            )

        if parsed.hostname != "github.com":
            raise serializers.ValidationError(
                    "Only HTTPS Github URLs are allowed"
            )

        if parsed.username or parsed.password or parsed.port:
            raise serializers.ValidationError(
                    "Credentials and custom ports are not allowed."
            )

        if parsed.query or parsed.fragment:
            raise serializers.ValidationError(
                    "Query parameters and fragmens are not allowed."
            )

        pattern = r"/[A-Za-z0-9_.-]+/[A-Za-z0-9_.-]+(?:\.git)?/?"
        if not re.fullmatch(pattern, parsed.path):
            raise serializers.ValidationError(
                    "Invalid Github repository URL."
            )

        return value


