from rest_framework import serializers

from .models import Class, Semester, AcademicYear, Division


class ClassSerializer(serializers.ModelSerializer):

    department_name = serializers.CharField(
        source="department.name",
        read_only=True,
    )
    department_code = serializers.CharField(
        source="department.code",
        read_only=True,
    )
    students_count = serializers.SerializerMethodField()

    class Meta:
        model = Class
        fields = [
            "id",
            "name",
            "department",
            "department_name",
            "department_code",
            "year",
            "division",
            "status",
            "students_count",
            "created_at",
            "updated_at",
        ]

    def get_students_count(self, obj):
        return getattr(obj, "students", None).count() if hasattr(obj, "students") else 0


class SemesterSerializer(serializers.ModelSerializer):
    department_name = serializers.CharField(
        source="department.name",
        read_only=True,
    )
    department_code = serializers.CharField(
        source="department.code",
        read_only=True,
    )
    dynamic_status = serializers.ReadOnlyField()

    class Meta:
        model = Semester
        fields = [
            "id",
            "department",
            "department_name",
            "department_code",
            "year",
            "semester_number",
            "name",
            "academic_year",
            "start_date",
            "end_date",
            "is_active",
            "dynamic_status",
            "created_at",
            "updated_at",
        ]


class AcademicYearSerializer(serializers.ModelSerializer):
    class Meta:
        model = AcademicYear
        fields = [
            "id",
            "code",
            "name",
            "order",
            "status",
            "created_at",
            "updated_at",
        ]


class DivisionSerializer(serializers.ModelSerializer):
    class Meta:
        model = Division
        fields = [
            "id",
            "name",
            "description",
            "status",
            "created_at",
            "updated_at",
        ]
