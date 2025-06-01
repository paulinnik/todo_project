from rest_framework import serializers
from .models import Task


class TaskSerializer(serializers.ModelSerializer):
    owner = serializers.PrimaryKeyRelatedField(read_only=True)

    class Meta:
        model = Task
        fields = ["id", "title", "description", "done", "rating", "owner"]

    def validate_rating(self, value):
        if not 0 <= value <= 3:
            raise serializers.ValidationError("Ensure this value is between 0 and 3.")
        return value
