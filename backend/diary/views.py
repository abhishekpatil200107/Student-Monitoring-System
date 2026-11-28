from rest_framework import status, viewsets
from rest_framework.decorators import action
from rest_framework.response import Response
from django.db.models import Q

from .models import DailyDiary
from .serializers import DailyDiarySerializer
from subjects.models import Subject


class DailyDiaryViewSet(viewsets.ModelViewSet):
    serializer_class = DailyDiarySerializer

    def get_queryset(self):
        queryset = (
            DailyDiary.objects
            .select_related("student")
            .order_by("-date", "-id")
        )

        user = self.request.user
        if user.is_authenticated:
            # Student view: only their own diary records
            if user.role == "STUDENT" and hasattr(user, "student_profile"):
                queryset = queryset.filter(student=user.student_profile)

            # Faculty view: records belonging to assigned subjects
            elif user.role == "FACULTY" and hasattr(user, "faculty_profile"):
                faculty_subjects = Subject.objects.filter(faculty=user.faculty_profile)
                subject_names = list(faculty_subjects.values_list("name", flat=True))
                subject_codes = list(faculty_subjects.values_list("code", flat=True))
                all_subs = list(set(subject_names + subject_codes))
                if all_subs:
                    queryset = queryset.filter(
                        Q(subject__in=all_subs) |
                        Q(subject__in=subject_names)
                    )
                else:
                    queryset = queryset.none()

        # Query param filtering
        subject_param = self.request.query_params.get("subject")
        if subject_param:
            queryset = queryset.filter(
                Q(subject__iexact=subject_param) |
                Q(subject__icontains=subject_param)
            )

        student_param = self.request.query_params.get("student")
        if student_param:
            queryset = queryset.filter(student_id=student_param)

        status_param = self.request.query_params.get("status")
        if status_param:
            queryset = queryset.filter(status__iexact=status_param)

        date_param = self.request.query_params.get("date")
        if date_param:
            queryset = queryset.filter(date=date_param)

        return queryset

    def perform_create(self, serializer):
        user = self.request.user
        if user.is_authenticated and user.role == "STUDENT" and hasattr(user, "student_profile"):
            serializer.save(student=user.student_profile)
        else:
            serializer.save()

    @action(detail=True, methods=["patch"], url_path="review")
    def review(self, request, pk=None):
        diary = self.get_object()
        new_status = request.data.get("status", "Reviewed")
        teacher_remarks = request.data.get("remarks")

        diary.status = new_status
        if teacher_remarks is not None:
            diary.remarks = teacher_remarks
        diary.save()

        serializer = self.get_serializer(diary)
        return Response(serializer.data, status=status.HTTP_200_OK)
