from rest_framework import serializers

from .models import Department


class DepartmentSerializer(serializers.ModelSerializer):
    classes_count = serializers.SerializerMethodField()
    students_count = serializers.SerializerMethodField()
    faculty_count = serializers.SerializerMethodField()

    class Meta:
        model = Department
        fields = [
            "id",
            "name",
            "code",
            "status",
            "classes_count",
            "students_count",
            "faculty_count",
            "created_at",
            "updated_at",
        ]

    def get_classes_count(self, obj):
        return getattr(obj, "classes", None).count() if hasattr(obj, "classes") else 0

    def get_students_count(self, obj):
        return getattr(obj, "students", None).count() if hasattr(obj, "students") else 0

    def get_faculty_count(self, obj):
        return getattr(obj, "faculty_members", None).count() if hasattr(obj, "faculty_members") else 0
