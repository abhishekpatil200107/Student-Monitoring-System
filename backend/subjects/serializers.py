from rest_framework import serializers

from .models import Subject

class SubjectSerializer(serializers.ModelSerializer):
    code = serializers.CharField(
        required=False,
        allow_blank=True,
        default="",
    )

    credits = serializers.IntegerField(
        required=False,
        default=4,
    )
 
    faculty_name = serializers.CharField(
        source="faculty.name",
        read_only=True,
    )

    class_name = serializers.CharField(
        source="class_relation.name",
        read_only=True,
    )

    class_year = serializers.CharField(
        source="class_relation.year",
        read_only=True,
    )

    class_division = serializers.CharField(
        source="class_relation.division",
        read_only=True,
    )

    class Meta:
        model = Subject

        fields = [
            "id",
            "code",
            "name",
            "department",
            "semester",
            "credits",
            "faculty",
            "faculty_name",
            "class_relation",
            "class_name",
            "class_year",
            "class_division",
            "created_at",
        ]

        read_only_fields = [
            "id",
            "faculty_name",
            "class_name",
            "class_year",
            "class_division",
            "created_at",
        ]

