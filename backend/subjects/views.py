from rest_framework import status, viewsets
from rest_framework.decorators import action
from rest_framework.permissions import IsAuthenticated
from rest_framework.response import Response

from .models import Subject
from .serializers import SubjectSerializer


class SubjectViewSet(viewsets.ModelViewSet):

    queryset = Subject.objects.all()
    serializer_class = SubjectSerializer
    permission_classes = [
        IsAuthenticated,
    ]

    def get_queryset(self):
        user = self.request.user
        if not user or not user.is_authenticated:
            return Subject.objects.none()

        # Admin has full institutional oversight
        if user.role == user.Role.ADMIN:
            return Subject.objects.all().select_related("faculty", "class_relation").order_by("-id")

        # Faculty strictly sees only their assigned subjects
        if user.role == user.Role.FACULTY:
            try:
                faculty = user.faculty_profile
                return Subject.objects.filter(faculty=faculty).select_related("class_relation").order_by("semester", "name")
            except Exception:
                return Subject.objects.none()

        # Student strictly sees only subjects for their enrolled class
        if user.role == user.Role.STUDENT:
            try:
                student = user.student_profile
                if student.class_relation:
                    return Subject.objects.filter(class_relation=student.class_relation).select_related("faculty", "class_relation").order_by("semester", "name")
                return Subject.objects.none()
            except Exception:
                return Subject.objects.none()

        return Subject.objects.none()

    # -------------------------------------------------
    # Faculty's own subjects
    # -------------------------------------------------

    @action(
        detail=False,
        methods=["get"],
        url_path="my-subjects",
        permission_classes=[IsAuthenticated],
    )
    def my_subjects(self, request):

        # ---------------------------------------------
        # Only faculty
        # ---------------------------------------------

        if request.user.role != request.user.Role.FACULTY:

            return Response(
                {
                    "message": "Only faculty can view their subjects."
                },
                status=status.HTTP_403_FORBIDDEN,
            )

        # ---------------------------------------------
        # Faculty profile
        # ---------------------------------------------

        try:

            faculty = request.user.faculty_profile

        except Exception:

            return Response(
                {
                    "message": "Faculty profile not found."
                },
                status=status.HTTP_404_NOT_FOUND,
            )

        # ---------------------------------------------
        # Get faculty's subjects
        # ---------------------------------------------

        subjects = Subject.objects.filter(
            faculty=faculty
        ).select_related(
            "class_relation"
        ).order_by(
            "semester",
            "name",
        )

        serializer = self.get_serializer(
            subjects,
            many=True,
        )

        return Response(
            serializer.data,
            status=status.HTTP_200_OK,
        )

