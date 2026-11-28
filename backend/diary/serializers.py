from rest_framework import serializers
from .models import DailyDiary
from students.models import Student


class DailyDiarySerializer(serializers.ModelSerializer):

    student_name = serializers.CharField(
        source="student.name",
        read_only=True
    )

    student_roll_no = serializers.CharField(
        source="student.roll_no",
        read_only=True
    )

    student = serializers.PrimaryKeyRelatedField(
        queryset=Student.objects.all(),
        required=False
    )

    study_hours = serializers.DecimalField(
        max_digits=4,
        decimal_places=1
    )

    class Meta:
        model = DailyDiary
        fields = [
            "id",
            "student",
            "student_name",
            "student_roll_no",
            "date",
            "subject",
            "study_hours",
            "homework",
            "topics",
            "remarks",
            "parent_signature",
            "status",
            "created_at",
        ]

    def validate(self, attrs):
        request = self.context.get("request")
        if not attrs.get("student") and request and hasattr(request.user, "student_profile"):
            attrs["student"] = request.user.student_profile
        return attrs
