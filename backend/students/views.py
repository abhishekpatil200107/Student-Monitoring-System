from django.db import transaction

from rest_framework import viewsets
from rest_framework.decorators import action
from rest_framework.permissions import IsAuthenticated
from rest_framework.response import Response

from accounts.models import User

from .models import Student
from .serializers import StudentSerializer


class StudentViewSet(viewsets.ModelViewSet):

    queryset = Student.objects.all()
    serializer_class = StudentSerializer

    def create(self, request, *args, **kwargs):

        data = request.data

        username = data.get("username")
        password = data.get("password")

        # -------------------------
        # Validate login details
        # -------------------------

        if not username:
            return Response(
                {
                    "message": "Username is required."
                },
                status=400,
            )

        if not password:
            return Response(
                {
                    "message": "Password is required."
                },
                status=400,
            )

        if User.objects.filter(username=username).exists():
            return Response(
                {
                    "message": "Username already exists."
                },
                status=400,
            )

        if User.objects.filter(email=data.get("email")).exists():
            return Response(
                {
                    "message": "Email is already registered."
                },
                status=400,
            )

        # -------------------------
        # Create User + Student
        # -------------------------

        try:

            with transaction.atomic():

                user = User.objects.create_user(
                    username=username,
                    email=data.get("email"),
                    password=password,
                    role=User.Role.STUDENT,
                    account_status=User.AccountStatus.PENDING,
                    phone=data.get("phone", ""),
                )

                student = Student.objects.create(
                    user=user,
                    roll_no=data.get("roll_no"),
                    name=data.get("name"),
                    email=data.get("email"),
                    phone=data.get("phone", ""),
                    department=data.get("department"),
                    year=data.get("year"),
                    division=data.get("division", "A"),
                    attendance=0,
                    status="Active",
                )

            serializer = self.get_serializer(student)

            return Response(
                serializer.data,
                status=201,
            )

        except Exception as e:

            return Response(
                {
                    "message": str(e)
                },
                status=400,
            )

    @action(
        detail=False,
        methods=["get", "put", "patch"],
        permission_classes=[IsAuthenticated],
        url_path="me",
    )
    def me(self, request):

        try:
            student = Student.objects.get(
                user=request.user
            )
        except Student.DoesNotExist:
            return Response(
                {
                    "message": "Student profile not found."
                },
                status=404,
            )

        if request.method in ["PUT", "PATCH"]:
            data = request.data
            name = data.get("name")
            phone = data.get("phone")

            if name is not None:
                student.name = str(name).strip()
                request.user.first_name = str(name).strip()
                request.user.save(update_fields=["first_name"])

            if phone is not None:
                student.phone = str(phone).strip()
                request.user.phone = str(phone).strip()
                request.user.save(update_fields=["phone"])

            for field in ["address", "blood_group", "dob", "gender", "guardian_name", "guardian_phone", "admission_year"]:
                if hasattr(student, field) and field in data:
                    setattr(student, field, data[field])

            student.save()

        serializer = self.get_serializer(student)

        return Response(serializer.data)

    # -------------------------------------------------
    # Student Dashboard
    # -------------------------------------------------

    @action(
        detail=False,
        methods=["get"],
        permission_classes=[IsAuthenticated],
        url_path="dashboard",
    )
    def dashboard(self, request):

        # Make sure logged-in user is a student
        if request.user.role != User.Role.STUDENT:
            return Response(
                {
                    "message": "Only students can view the dashboard."
                },
                status=403,
            )

        try:
            student = Student.objects.select_related(
                "department_relation",
                "class_relation",
            ).get(
                user=request.user
            )

        except Student.DoesNotExist:
            return Response(
                {
                    "message": "Student profile not found."
                },
                status=404,
            )

        from classes.services import resolve_student_academic_state
        from subjects.models import Subject
        from subjects.serializers import SubjectSerializer

        academic_state = resolve_student_academic_state(student)
        curr_sem_str = str(academic_state["current_semester"])

        # Subjects for student's class or department
        subjects_qs = Subject.objects.none()
        if student.class_relation:
            subjects_qs = Subject.objects.filter(class_relation=student.class_relation)
        elif student.department:
            subjects_qs = Subject.objects.filter(department__iexact=student.department)

        active_sem_subjects = subjects_qs.filter(semester=curr_sem_str)
        if not active_sem_subjects.exists():
            active_sem_subjects = subjects_qs

        return Response(
            {
                "student": {
                    "id": student.id,
                    "name": student.name,
                    "email": student.email,
                    "roll_no": student.roll_no,
                    "phone": student.phone,
                    "department": student.department,
                    "year": academic_state["effective_year"],
                    "enrolled_year": student.year,
                    "division": student.division,
                    "attendance": student.attendance,
                    "status": student.status,
                    "approval_status": student.approval_status,
                    "current_semester": academic_state["current_semester"],
                    "academic_state": academic_state,
                    "class_name": (
                        student.class_relation.name
                        if student.class_relation
                        else None
                    ),
                },

                "current_semester_subjects": SubjectSerializer(active_sem_subjects, many=True).data,

                "statistics": {
                    "attendance": student.attendance,
                    "assignments": 0,
                    "performance": 0,
                    "pending_tasks": 0,
                },
            },
            status=200,
        )