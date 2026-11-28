from rest_framework import serializers
from .models import Lecture, LectureStudentActivity, SubjectRubric
from students.serializers import StudentSerializer


class LectureSerializer(serializers.ModelSerializer):

    subject_name = serializers.CharField(
        source="subject.name",
        read_only=True,
    )

    faculty_name = serializers.CharField(
        source="faculty.name",
        read_only=True,
    )

    class Meta:
        model = Lecture
        fields = "__all__"


class LectureStudentActivitySerializer(serializers.ModelSerializer):
    student = serializers.SerializerMethodField()
    lecture_topic = serializers.CharField(
        source="lecture.topic",
        read_only=True
    )
    subject_name = serializers.CharField(
        source="lecture.subject.name",
        read_only=True
    )
    faculty_name = serializers.CharField(
        source="lecture.faculty.name",
        read_only=True
    )
    lecture_date = serializers.DateField(
        source="lecture.lecture_date",
        read_only=True
    )
    lecture_status = serializers.CharField(
        source="lecture.status",
        read_only=True
    )

    class Meta:
        model = LectureStudentActivity
        fields = "__all__"

    def get_student(self, obj):
        return {
            "id": obj.student.id,
            "roll_no": obj.student.roll_no,
            "name": obj.student.name,
        }


class SubjectRubricSerializer(serializers.ModelSerializer):
    class Meta:
        model = SubjectRubric
        fields = "__all__"
