from django.utils import timezone

from rest_framework import viewsets
from rest_framework.decorators import action
from rest_framework.permissions import IsAuthenticated
from rest_framework.response import Response
from rest_framework import status

from .models import Faculty
from .serializers import FacultySerializer

from students.models import Student
from students.serializers import StudentSerializer

from attendance.models import Attendance
from attendance.views import calculate_student_attendance_stats


class FacultyViewSet(viewsets.ModelViewSet):

    queryset = Faculty.objects.all()
    serializer_class = FacultySerializer

    permission_classes = [
        IsAuthenticated,
    ]

    # -------------------------------------------------
    # Faculty's pending students
    # -------------------------------------------------

    @action(
        detail=False,
        methods=["get"],
        url_path="pending-students",
        permission_classes=[IsAuthenticated],
    )
    def pending_students(self, request):

        # Make sure logged-in user is a faculty member
        if request.user.role != request.user.Role.FACULTY:

            return Response(
                {
                    "message": "Only faculty can view pending students."
                },
                status=status.HTTP_403_FORBIDDEN,
            )

        try:

            faculty = request.user.faculty_profile

        except Faculty.DoesNotExist:

            return Response(
                {
                    "message": "Faculty profile not found."
                },
                status=status.HTTP_404_NOT_FOUND,
            )

        # Students belonging strictly to classes assigned to this faculty (or faculty's subjects)
        class_ids = set(faculty.assigned_classes.values_list("id", flat=True)) | set(
            faculty.subjects.filter(class_relation__isnull=False).values_list("class_relation_id", flat=True)
        )

        students = Student.objects.filter(
            class_relation_id__in=class_ids,
            approval_status="PENDING",
        ).select_related(
            "department_relation",
            "class_relation",
        )

        serializer = StudentSerializer(
            students,
            many=True,
        )

        return Response(
            serializer.data,
            status=status.HTTP_200_OK,
        )

    # -------------------------------------------------
    # Faculty's students
    # -------------------------------------------------

    @action(
        detail=False,
        methods=["get"],
        url_path="students",
        permission_classes=[IsAuthenticated],
    )
    def students(self, request):

        # Make sure logged-in user is a faculty member
        if request.user.role != request.user.Role.FACULTY:

            return Response(
                {
                    "message": "Only faculty can view students."
                },
                status=status.HTTP_403_FORBIDDEN,
            )

        try:

            faculty = request.user.faculty_profile

        except Faculty.DoesNotExist:

            return Response(
                {
                    "message": "Faculty profile not found."
                },
                status=status.HTTP_404_NOT_FOUND,
            )

        from django.db.models import Q

        # Students belonging to classes assigned to this faculty, subjects taught, or assigned departments
        class_ids = set(faculty.assigned_classes.values_list("id", flat=True)) | set(
            faculty.subjects.filter(class_relation__isnull=False).values_list("class_relation_id", flat=True)
        )

        dept_ids = set(faculty.departments.values_list("id", flat=True))
        if getattr(faculty, "department_relation_id", None):
            dept_ids.add(faculty.department_relation_id)

        subject_id = request.query_params.get("subject_id")
        selected_subject = None

        if subject_id and str(subject_id).strip().lower() not in ("undefined", "null", "all", "", "none"):
            # Verify subject belongs to this faculty
            try:
                sub_id_int = int(subject_id)
                selected_subject = faculty.subjects.filter(id=sub_id_int).first()
            except (ValueError, TypeError):
                selected_subject = faculty.subjects.filter(
                    Q(name__iexact=str(subject_id).strip()) | Q(code__iexact=str(subject_id).strip())
                ).first()

            if selected_subject:
                if selected_subject.class_relation_id:
                    students_qs = Student.objects.filter(
                        class_relation_id=selected_subject.class_relation_id,
                        approval_status="APPROVED",
                    )
                else:
                    students_qs = Student.objects.filter(
                        Q(department=selected_subject.department) | Q(department_relation__name=selected_subject.department),
                        approval_status="APPROVED",
                    )
            else:
                return Response([], status=status.HTTP_200_OK)
        else:
            q_dept = Q(department=faculty.department)
            if dept_ids:
                q_dept |= Q(department_relation_id__in=dept_ids)
            students_qs = Student.objects.filter(
                Q(class_relation_id__in=class_ids) | q_dept,
                approval_status="APPROVED",
            )

        students = list(
            students_qs.select_related(
                "department_relation",
                "class_relation",
            ).order_by("roll_no", "name")
        )

        serializer = StudentSerializer(
            students,
            many=True,
        )
        student_data = serializer.data

        faculty_subjects = list(faculty.subjects.all())
        selected_subject = None
        if subject_id and str(subject_id).strip().lower() not in ("undefined", "null", "all", "", "none"):
            try:
                sub_id_int = int(subject_id)
                selected_subject = faculty.subjects.filter(id=sub_id_int).first()
            except (ValueError, TypeError):
                selected_subject = faculty.subjects.filter(
                    Q(name__iexact=str(subject_id).strip()) | Q(code__iexact=str(subject_id).strip())
                ).first()

        for idx, item in enumerate(student_data):
            stu_obj = students[idx]
            overall_stats = calculate_student_attendance_stats(stu_obj, subject=None)
            item["overall_attendance"] = overall_stats["percentage"]
            item["overall_total"] = overall_stats["total"]
            item["overall_present"] = overall_stats["present"]

            matching_subjects = [
                s for s in faculty_subjects
                if s.class_relation_id == stu_obj.class_relation_id
            ]
            subjects_breakdown = []
            for s in matching_subjects:
                s_stats = calculate_student_attendance_stats(stu_obj, subject=s)
                subjects_breakdown.append({
                    "subject_id": s.id,
                    "subject_name": s.name,
                    "subject_code": s.code,
                    "percentage": s_stats["percentage"],
                    "total": s_stats["total"],
                    "present": s_stats["present"],
                })
            item["subjects_breakdown"] = subjects_breakdown

            if selected_subject:
                sub_stats = calculate_student_attendance_stats(stu_obj, subject=selected_subject)
                item["subject_attendance"] = sub_stats["percentage"]
            elif matching_subjects:
                item["subject_attendance"] = subjects_breakdown[0]["percentage"]
            else:
                item["subject_attendance"] = item["overall_attendance"]

            item["attendance"] = item["overall_attendance"]

        return Response(
            student_data,
            status=status.HTTP_200_OK,
        )


   
    # -------------------------------------------------
    # Approve Student
    # -------------------------------------------------

    @action(
        detail=True,
        methods=["post"],
        url_path="approve-student",
        permission_classes=[IsAuthenticated],
    )
    def approve_student(self, request, pk=None):

        # -----------------------------------------
        # Make sure logged-in user is faculty
        # -----------------------------------------

        if request.user.role != request.user.Role.FACULTY:

            return Response(
                {
                    "message": "Only faculty can approve students."
                },
                status=status.HTTP_403_FORBIDDEN,
            )

        # -----------------------------------------
        # Get faculty profile
        # -----------------------------------------

        try:
 
            faculty = request.user.faculty_profile

        except Faculty.DoesNotExist:

            return Response(
                {
                    "message": "Faculty profile not found."
                },
                status=status.HTTP_404_NOT_FOUND,
            )

        # -----------------------------------------
        # Get pending student
        # -----------------------------------------

        try:
  
            student = Student.objects.get(
                id=pk,
                approval_status="PENDING",
            )

        except Student.DoesNotExist:

            return Response(
                {
                    "message": "Pending student not found."
                },
                status=status.HTTP_404_NOT_FOUND,
            )

        # -----------------------------------------
        # Authorization check
        # -----------------------------------------

        allowed_class_ids = set(faculty.assigned_classes.values_list("id", flat=True)) | set(
            faculty.subjects.filter(class_relation__isnull=False).values_list("class_relation_id", flat=True)
        )

        if student.class_relation_id not in allowed_class_ids:

            return Response(
                {
                    "message": (
                        "You are not authorized to approve "
                        "this student. The student belongs to a class outside your teaching assignments."
                    )
                },
                status=status.HTTP_403_FORBIDDEN,
            )

        # -----------------------------------------
        # Approve student
        # -----------------------------------------

        student.approval_status = "APPROVED"
        student.approved_by = faculty
        student.approved_at = timezone.now()

        student.save(
            update_fields=[
                "approval_status",
                "approved_by",
                "approved_at",
                "updated_at",
            ]
        )

        # -----------------------------------------
        # Activate student's login account
        # -----------------------------------------

        if student.user:
 
            student.user.account_status = (
                student.user.AccountStatus.ACTIVE
            )

            student.user.save(
                update_fields=[
                    "account_status",
                    "updated_at",
                ]
            )

        # -----------------------------------------
        # Success response
        # -----------------------------------------

        return Response(
            {
                "message": "Student approved successfully.",
                "student_id": student.id,
                "approval_status": student.approval_status,
                "account_status": student.user.account_status,
            },
            status=status.HTTP_200_OK,
        )



    # -------------------------------------------------
    # Reject Student
    # -------------------------------------------------

    @action(
        detail=True,
        methods=["post"],
        url_path="reject-student",
        permission_classes=[IsAuthenticated],
    )
    def reject_student(self, request, pk=None):

        if request.user.role != request.user.Role.FACULTY:

            return Response(
                {
                    "message": "Only faculty can reject students."
                },
                status=status.HTTP_403_FORBIDDEN,
            )

        try:

            faculty = request.user.faculty_profile

        except Faculty.DoesNotExist:

            return Response(
                {
                    "message": "Faculty profile not found."
                },
                status=status.HTTP_404_NOT_FOUND,
            )

        try:

            student = Student.objects.get(
                id=pk,
                approval_status="PENDING",
            )

        except Student.DoesNotExist:

            return Response(
                {
                    "message": "Pending student not found."
                },
                status=status.HTTP_404_NOT_FOUND,
            )

        # Authorization check

        allowed_class_ids = set(faculty.assigned_classes.values_list("id", flat=True)) | set(
            faculty.subjects.filter(class_relation__isnull=False).values_list("class_relation_id", flat=True)
        )

        if student.class_relation_id not in allowed_class_ids:

            return Response(
                {
                    "message": (
                        "You are not authorized to reject "
                        "this student. The student belongs to a class outside your teaching assignments."
                    )
                },
                status=status.HTTP_403_FORBIDDEN,
            )

        student.approval_status = "REJECTED"
        student.approved_by = faculty
        student.approved_at = timezone.now()

        student.save(
            update_fields=[
                "approval_status",
                "approved_by",
                "approved_at",
                "updated_at",
            ]
        )

        # Block student's login account
        if student.user:
            student.user.account_status = (
                student.user.AccountStatus.REJECTED
            )

            student.user.save(
                update_fields=[
                    "account_status",
                    "updated_at",
                ]
            )

        return Response(
            {
                "message": "Student rejected successfully.",
                "student_id": student.id,
                "approval_status": student.approval_status,
            },
            status=status.HTTP_200_OK,
        )

        # -------------------------------------------------
    # Faculty Attendance - Students
    # -------------------------------------------------

    @action(
        detail=False,
        methods=["get"],
        url_path="attendance/students",
        permission_classes=[IsAuthenticated],
    )
    def attendance_students(self, request):

        if request.user.role != request.user.Role.FACULTY:

            return Response(
                {
                    "message": "Only faculty can access attendance."
                },
                status=status.HTTP_403_FORBIDDEN,
            )

        try:

            faculty = request.user.faculty_profile

        except Faculty.DoesNotExist:

            return Response(
                {
                    "message": "Faculty profile not found."
                },
                status=status.HTTP_404_NOT_FOUND,
            )

        # Students belonging strictly to classes assigned to this faculty
        class_ids = set(faculty.assigned_classes.values_list("id", flat=True)) | set(
            faculty.subjects.filter(class_relation__isnull=False).values_list("class_relation_id", flat=True)
        )

        subject_id = request.query_params.get("subject_id")

        students = list(
            Student.objects.filter(
                class_relation_id__in=class_ids,
                approval_status="APPROVED",
            ).select_related(
                "department_relation",
                "class_relation",
            )
        )

        serializer = StudentSerializer(
            students,
            many=True,
        )
        student_data = serializer.data

        faculty_subjects = list(faculty.subjects.all())
        selected_subject = None
        if subject_id and str(subject_id).strip().lower() not in ("undefined", "null", "all", "", "none"):
            try:
                sub_id_int = int(subject_id)
                selected_subject = faculty.subjects.filter(id=sub_id_int).first()
            except (ValueError, TypeError):
                selected_subject = faculty.subjects.filter(
                    Q(name__iexact=str(subject_id).strip()) | Q(code__iexact=str(subject_id).strip())
                ).first()

        for idx, item in enumerate(student_data):
            stu_obj = students[idx]
            overall_stats = calculate_student_attendance_stats(stu_obj, subject=None)
            item["overall_attendance"] = overall_stats["percentage"]
            item["overall_total"] = overall_stats["total"]
            item["overall_present"] = overall_stats["present"]

            matching_subjects = [
                s for s in faculty_subjects
                if s.class_relation_id == stu_obj.class_relation_id
            ]
            subjects_breakdown = []
            for s in matching_subjects:
                s_stats = calculate_student_attendance_stats(stu_obj, subject=s)
                subjects_breakdown.append({
                    "subject_id": s.id,
                    "subject_name": s.name,
                    "subject_code": s.code,
                    "percentage": s_stats["percentage"],
                    "total": s_stats["total"],
                    "present": s_stats["present"],
                })
            item["subjects_breakdown"] = subjects_breakdown

            if selected_subject:
                sub_stats = calculate_student_attendance_stats(stu_obj, subject=selected_subject)
                item["subject_attendance"] = sub_stats["percentage"]
            elif matching_subjects:
                item["subject_attendance"] = subjects_breakdown[0]["percentage"]
            else:
                item["subject_attendance"] = item["overall_attendance"]

            item["attendance"] = item["overall_attendance"]

        return Response(
            student_data,
            status=status.HTTP_200_OK,
        )

    # -------------------------------------------------
    # Faculty Mark Attendance
    # -------------------------------------------------

    @action(
        detail=False,
        methods=["post"],
        url_path="attendance/mark",
        permission_classes=[IsAuthenticated],
    )
    def mark_attendance(self, request):

        if request.user.role != request.user.Role.FACULTY:

            return Response(
                {
                    "message": "Only faculty can mark attendance."
                },
                status=status.HTTP_403_FORBIDDEN,
            )

        try:

            faculty = request.user.faculty_profile

        except Faculty.DoesNotExist:

            return Response(
                {
                    "message": "Faculty profile not found."
                },
                status=status.HTTP_404_NOT_FOUND,
            )

        student_id = request.data.get("student")
        attendance_date = request.data.get("date")
        attendance_status = request.data.get("status")

        if not student_id:

            return Response(
                {
                    "message": "Student is required."
                },
                status=status.HTTP_400_BAD_REQUEST,
            )

        if not attendance_date:

            attendance_date = timezone.localdate()

        if attendance_status not in [
            "Present",
            "Absent",
        ]:

            return Response(
                {
                    "message": "Invalid attendance status."
                },
                status=status.HTTP_400_BAD_REQUEST,
            )

        try:

            student = Student.objects.get(
                id=student_id,
                approval_status="APPROVED",
            )

        except Student.DoesNotExist:

            return Response(
                {
                    "message": "Approved student not found."
                },
                status=status.HTTP_404_NOT_FOUND,
            )

        allowed_class_ids = set(faculty.assigned_classes.values_list("id", flat=True)) | set(
            faculty.subjects.filter(class_relation__isnull=False).values_list("class_relation_id", flat=True)
        )

        if student.class_relation_id not in allowed_class_ids:

            return Response(
                {
                    "message": (
                        "You are not authorized to mark "
                        "attendance for this student."
                    )
                },
                status=status.HTTP_403_FORBIDDEN,
            )

        attendance, created = Attendance.objects.update_or_create(
            student=student,
            date=attendance_date,
            defaults={
                "status": attendance_status,
            },
        )

        return Response(
            {
                "message": (
                    "Attendance marked successfully."
                    if created
                    else "Attendance updated successfully."
                ),
                "attendance_id": attendance.id,
                "student": student.name,
                "date": attendance.date,
                "status": attendance.status,
            },
            status=status.HTTP_200_OK,
        )

    # -------------------------------------------------
    # Admin Course Assignments (Department, Class, Division, Semester, Subject)
    # -------------------------------------------------

    @action(
        detail=True,
        methods=["get", "post"],
        url_path="course-assignments",
        permission_classes=[IsAuthenticated],
    )
    def course_assignments(self, request, pk=None):
        faculty = self.get_object()

        from departments.models import Department
        from classes.models import Class
        from subjects.models import Subject

        if request.method == "GET":
            assigned_classes = list(
                faculty.assigned_classes.values(
                    "id", "name", "year", "division", "department_id", "department__code"
                )
            )
            assigned_subjects = list(
                faculty.subjects.values(
                    "id", "name", "code", "semester", "department", "class_relation_id", "class_relation__name"
                )
            )

            all_departments = list(Department.objects.filter(status=True).values("id", "name", "code"))
            assigned_departments = list(faculty.departments.values("id", "name", "code"))
            if not assigned_departments and faculty.department_relation:
                assigned_departments = [{"id": faculty.department_relation.id, "name": faculty.department_relation.name, "code": faculty.department_relation.code}]

            all_classes = list(Class.objects.filter(status=True).values("id", "name", "year", "division", "department_id", "department__code"))
            all_subjects = list(Subject.objects.all().values("id", "name", "code", "semester", "department", "class_relation_id", "class_relation__name", "faculty_id"))

            return Response({
                "faculty": {
                    "id": faculty.id,
                    "name": faculty.name,
                    "email": faculty.email,
                    "phone": faculty.phone,
                    "department": faculty.department,
                    "department_id": faculty.department_relation_id,
                },
                "assigned_departments": assigned_departments,
                "assigned_classes": assigned_classes,
                "assigned_subjects": assigned_subjects,
                "departments": all_departments,
                "classes": all_classes,
                "subjects": all_subjects,
            }, status=status.HTTP_200_OK)

        if request.method == "POST":
            if request.user.role != request.user.Role.ADMIN:
                return Response(
                    {"message": "Only administrators can assign courses and classes."},
                    status=status.HTTP_403_FORBIDDEN,
                )

            department_id = request.data.get("department_id")
            department_ids = request.data.get("department_ids")
            class_ids = request.data.get("class_ids")
            subject_ids = request.data.get("subject_ids")

            if department_ids is not None:
                faculty.departments.set(department_ids)
                dept_objs = list(Department.objects.filter(id__in=department_ids))
                if dept_objs:
                    faculty.department = ", ".join(d.code for d in dept_objs)
                    if not faculty.department_relation or faculty.department_relation.id not in department_ids:
                        faculty.department_relation = dept_objs[0]
                faculty.save(update_fields=["department", "department_relation"])
            elif department_id:
                dept = Department.objects.filter(id=department_id).first()
                if dept:
                    faculty.department_relation = dept
                    faculty.department = dept.name
                    faculty.departments.set([dept.id])
                    faculty.save()

            if class_ids is not None:
                faculty.assigned_classes.set(class_ids)

            if subject_ids is not None:
                Subject.objects.filter(faculty=faculty).exclude(id__in=subject_ids).update(faculty=None)
                Subject.objects.filter(id__in=subject_ids).update(faculty=faculty)

            assigned_departments = list(faculty.departments.values("id", "name", "code"))
            assigned_classes = list(
                faculty.assigned_classes.values(
                    "id", "name", "year", "division", "department_id", "department__code"
                )
            )
            assigned_subjects = list(
                faculty.subjects.values(
                    "id", "name", "code", "semester", "department", "class_relation_id", "class_relation__name"
                )
            )

            return Response({
                "message": f"Successfully updated course and department assignments for {faculty.name or faculty.email}.",
                "assigned_departments": assigned_departments,
                "assigned_classes": assigned_classes,
                "assigned_subjects": assigned_subjects,
                "department": faculty.department,
            }, status=status.HTTP_200_OK)

    @action(
        detail=False,
        methods=["get"],
        url_path="academic-state",
        permission_classes=[IsAuthenticated],
    )
    def academic_state(self, request):
        if request.user.role != request.user.Role.FACULTY:
            return Response({"message": "Only faculty allowed."}, status=status.HTTP_403_FORBIDDEN)
        try:
            faculty = request.user.faculty_profile
        except Exception:
            return Response({"message": "Faculty not found."}, status=status.HTTP_404_NOT_FOUND)

        from classes.services import resolve_faculty_academic_state
        state = resolve_faculty_academic_state(faculty)
        assigned_departments = list(faculty.departments.values("id", "name", "code"))
        if not assigned_departments and faculty.department_relation:
            assigned_departments = [{"id": faculty.department_relation.id, "name": faculty.department_relation.name, "code": faculty.department_relation.code}]

        return Response({
            "faculty_id": faculty.id,
            "faculty_name": faculty.name,
            "academic_state": state,
            "assigned_departments": assigned_departments,
        }, status=status.HTTP_200_OK)