from datetime import timedelta
import hashlib
import hmac
import math
import secrets
import time

from django.db import transaction
from django.db.models import Exists, OuterRef, Q
from django.utils import timezone

from rest_framework import status, viewsets
from rest_framework.decorators import action
from rest_framework.permissions import IsAuthenticated, AllowAny
from rest_framework.response import Response

from .models import (
    Attendance,
    AttendancePermission,
    CRAttendanceAccess,
    CollegeHoliday,
    OffLecture,
)

from .serializers import (
    AttendanceSerializer,
    AttendancePermissionSerializer,
    CRAttendanceAccessSerializer,
    CollegeHolidaySerializer,
    OffLectureSerializer,
)

from faculty.models import Faculty
from students.models import Student
from subjects.models import Subject


def calculate_student_attendance_stats(student, subject=None):
    """
    Calculates attendance statistics for a student, excluding College Holidays
    and Off Lectures.
    """
    holiday_dates = CollegeHoliday.objects.values_list("date", flat=True)
    records = Attendance.objects.filter(student=student).exclude(date__in=holiday_dates)

    if subject:
        off_dates = OffLecture.objects.filter(subject=subject).values_list("date", flat=True)
        records = records.filter(subject=subject).exclude(date__in=off_dates)
    else:
        off_lectures = OffLecture.objects.filter(
            subject=OuterRef("subject"),
            date=OuterRef("date")
        )
        records = records.exclude(Exists(off_lectures))

    total = records.count()
    present = records.filter(status="Present").count()
    absent = records.filter(status="Absent").count()
    percentage = round((present / total) * 100, 2) if total > 0 else 0.0

    return {
        "total": total,
        "present": present,
        "absent": absent,
        "percentage": percentage,
    }


class AttendanceViewSet(viewsets.ModelViewSet):

    queryset = Attendance.objects.all()
    serializer_class = AttendanceSerializer
    permission_classes = [IsAuthenticated]

    # =========================================================
    # ATTENDANCE SECURITY SETTINGS
    # =========================================================

    QR_VALIDITY_SECONDS = 15
    ATTENDANCE_SESSION_MINUTES = 20
    ACCESS_VALIDITY_DAYS = 2
    GEOFENCE_RADIUS_METERS = 50

    # =========================================================
    # FIXED COLLEGE ATTENDANCE LOCATION
    # =========================================================

    COLLEGE_LATITUDE = 18.506108
    COLLEGE_LONGITUDE = 73.802676

    # =========================================================
    # INTERNAL HELPERS
    # =========================================================

    def _get_faculty(self, request):

        if request.user.role != request.user.Role.FACULTY:
            return None, Response(
                {
                    "message": "Only faculty can access this endpoint."
                },
                status=status.HTTP_403_FORBIDDEN,
            )

        try:
            faculty = request.user.faculty_profile
        except Exception:
            return None, Response(
                {
                    "message": "Faculty profile not found."
                },
                status=status.HTTP_404_NOT_FOUND,
            )

        return faculty, None

    def _get_student(self, request):

        if request.user.role != request.user.Role.STUDENT:
            return None, Response(
                {
                    "message": "Only students can access this endpoint."
                },
                status=status.HTTP_403_FORBIDDEN,
            )

        try:
            student = request.user.student_profile
        except Exception:
            return None, Response(
                {
                    "message": "Student profile not found."
                },
                status=status.HTTP_404_NOT_FOUND,
            )

        return student, None

    def _parse_date(self, value):

        try:
            return timezone.datetime.strptime(
                value,
                "%Y-%m-%d",
            ).date()
        except (TypeError, ValueError):
            return None

    def _get_subject_for_faculty(
        self,
        subject_id,
        faculty,
    ):
        if not subject_id or str(subject_id).strip().lower() in ("undefined", "null", "all", "", "none"):
            return None

        try:
            sub_id_int = int(subject_id)
            return (
                Subject.objects
                .select_related("class_relation")
                .get(id=sub_id_int, faculty=faculty)
            )
        except (Subject.DoesNotExist, ValueError, TypeError):
            sub_str = str(subject_id).strip()
            return (
                Subject.objects
                .select_related("class_relation")
                .filter(
                    Q(name__iexact=sub_str) | Q(code__iexact=sub_str),
                    faculty=faculty,
                )
                .first()
            )

    def _get_approved_students(self, subject):

        if not subject.class_relation_id:
            return Student.objects.none()

        return (
            Student.objects
            .filter(
                class_relation=subject.class_relation,
                approval_status="APPROVED",
            )
            .order_by("roll_no")
        )

    # =========================================================
    # GEOLOCATION
    # =========================================================

    def _validate_coordinates(
        self,
        latitude,
        longitude,
    ):

        try:
            latitude = float(latitude)
            longitude = float(longitude)
        except (TypeError, ValueError):
            return None, None

        if not (-90 <= latitude <= 90):
            return None, None

        if not (-180 <= longitude <= 180):
            return None, None

        return latitude, longitude

    def _distance_meters(
        self,
        latitude1,
        longitude1,
        latitude2,
        longitude2,
    ):

        radius = 6371000

        lat1 = math.radians(float(latitude1))
        lat2 = math.radians(float(latitude2))

        delta_lat = math.radians(
            float(latitude2) - float(latitude1)
        )

        delta_lon = math.radians(
            float(longitude2) - float(longitude1)
        )

        a = (
            math.sin(delta_lat / 2) ** 2
            + math.cos(lat1)
            * math.cos(lat2)
            * math.sin(delta_lon / 2) ** 2
        )

        c = 2 * math.atan2(
            math.sqrt(a),
            math.sqrt(1 - a),
        )

        return radius * c

    def _check_geofence(
        self,
        access,
        latitude,
        longitude,
    ):

        latitude, longitude = self._validate_coordinates(
            latitude,
            longitude,
        )

        if latitude is None:
            return False, None, (
                "Valid latitude and longitude are required."
            )

        # =====================================================
        # IMPORTANT:
        # Always check against the fixed college location.
        # Never trust the location supplied by the faculty,
        # CR, or attendance session.
        # =====================================================

        distance = self._distance_meters(
            self.COLLEGE_LATITUDE,
            self.COLLEGE_LONGITUDE,
            latitude,
            longitude,
        )

        if distance > self.GEOFENCE_RADIUS_METERS:
            return (
                False,
                distance,
                (
                    "You are outside the 50-meter "
                    "attendance area."
                ),
            )

        return True, distance, None

    # =========================================================
    # QR SECURITY
    # =========================================================

    def _get_qr_version(self):

        return int(
            time.time()
            // self.QR_VALIDITY_SECONDS
        )

    def _generate_qr_signature(
        self,
        access,
        version,
    ):

        secret = access.qr_secret

        if not secret:
            return None

        message = (
            f"{access.id}:"
            f"{version}:"
            f"{access.subject_id}:"
            f"{access.date.isoformat()}"
        )

        digest = hmac.new(
            secret.encode("utf-8"),
            message.encode("utf-8"),
            hashlib.sha256,
        ).hexdigest()

        return digest

    def _refresh_qr(self, access):

        now = timezone.now()

        current_version = self._get_qr_version()

        if (
            access.qr_secret
            and access.qr_version == current_version
            and access.qr_expires_at
            and access.qr_expires_at > now
        ):
            expires_at = access.qr_expires_at

        else:

            if not access.qr_secret:
                access.qr_secret = secrets.token_urlsafe(48)

            access.qr_version = current_version

            expires_at = (
                now
                + timedelta(
                    seconds=self.QR_VALIDITY_SECONDS
                )
            )

            access.qr_expires_at = expires_at

            access.save(
                update_fields=[
                    "qr_secret",
                    "qr_version",
                    "qr_expires_at",
                ]
            )

        signature = self._generate_qr_signature(
            access,
            current_version,
        )

        qr_token = (
            f"ATTENDANCE:"
            f"{access.id}:"
            f"{current_version}:"
            f"{signature}"
        )

        return {
            "token": qr_token,
            "version": current_version,
            "expires_at": expires_at,
            "expires_in": max(
                0,
                int(
                    (
                        expires_at - now
                    ).total_seconds()
                ),
            ),
        }

    def _verify_qr_token(
        self,
        qr_token,
    ):

        if not qr_token:
            return None, (
                "QR token is required."
            )

        parts = qr_token.split(":")

        if len(parts) != 4:
            return None, (
                "Invalid QR token."
            )

        prefix = parts[0]

        if prefix != "ATTENDANCE":
            return None, (
                "Invalid QR token."
            )

        try:
            access_id = int(parts[1])
            version = int(parts[2])
        except (TypeError, ValueError):
            return None, (
                "Invalid QR token."
            )

        supplied_signature = parts[3]

        try:
            access = (
                CRAttendanceAccess.objects
                .select_related(
                    "faculty",
                    "subject",
                    "subject__class_relation",
                )
                .get(
                    id=access_id,
                )
            )
        except CRAttendanceAccess.DoesNotExist:
            return None, (
                "Attendance QR session not found."
            )

        if not access.is_active:
            return None, (
                "This attendance session is no longer active."
            )

        if access.completed_at:
            return None, (
                "This attendance session has already been completed."
            )

        now = timezone.now()

        if (
            access.expires_at
            and access.expires_at <= now
        ):
            access.is_active = False

            access.save(
                update_fields=["is_active"]
            )

            return None, (
                "This attendance access has expired."
            )

        if not access.opened_at:
            return None, (
                "The attendance session has not been opened."
            )

        if (
            not access.session_expires_at
            or access.session_expires_at <= now
        ):
            access.is_active = False

            access.save(
                update_fields=["is_active"]
            )

            return None, (
                "The attendance session has expired."
            )

        current_version = self._get_qr_version()

        if version != current_version:
            return None, (
                "This QR code has expired. "
                "Please scan the latest QR code."
            )

        expected_signature = (
            self._generate_qr_signature(
                access,
                version,
            )
        )

        if not expected_signature:
            return None, (
                "QR security information is missing."
            )

        if not hmac.compare_digest(
            supplied_signature,
            expected_signature,
        ):
            return None, (
                "Invalid QR code."
            )

        qr_info = self._refresh_qr(
            access
        )

        if qr_info["version"] != version:
            return None, (
                "This QR code has expired."
            )

        return access, None

    # =========================================================
    # INTERNAL ATTENDANCE RESPONSE
    # =========================================================

    def _attendance_session_response(
        self,
        access,
    ):

        now = timezone.now()

        remaining_seconds = max(
            0,
            int(
                (
                    access.session_expires_at
                    - now
                ).total_seconds()
            ),
        )

        students = list(
            self._get_approved_students(
                access.subject
            )
        )

        attendance_records = (
            Attendance.objects
            .filter(
                subject=access.subject,
                date=access.date,
                student__in=students,
            )
        )

        attendance_map = {
            record.student_id: record.status
            for record in attendance_records
        }

        student_data = []

        for student in students:

            student_data.append(
                {
                    "student": student.id,
                    "roll_no": student.roll_no,
                    "name": student.name,
                    "department": student.department,
                    "status": attendance_map.get(
                        student.id
                    ),
                }
            )

        qr = self._refresh_qr(
            access
        )

        return {
            "access": {
                "id": access.id,
                "access_type": access.access_type,
                "faculty": access.faculty_id,
                "cr_student": (
                    access.cr_student_id
                ),
                "subject": access.subject_id,
                "subject_name": (
                    access.subject.name
                ),
                "subject_code": (
                    access.subject.code
                ),
                "class": (
                    access.subject.class_relation_id
                ),
                "class_name": (
                    access.subject.class_relation.name
                ),
                "date": access.date,

                # Always return fixed college location
                "latitude": self.COLLEGE_LATITUDE,
                "longitude": self.COLLEGE_LONGITUDE,

                "opened_at": access.opened_at,
                "session_expires_at": (
                    access.session_expires_at
                ),
                "completed_at": access.completed_at,
                "expires_at": access.expires_at,
                "is_active": access.is_active,
                "remaining_seconds": remaining_seconds,
            },
            "qr": qr,
            "students": student_data,
            "total_students": len(student_data),
        }

    # =========================================================
    # STUDENT - MY ATTENDANCE
    # =========================================================

    @action(
        detail=False,
        methods=["get"],
        url_path="me",
        permission_classes=[IsAuthenticated],
    )
    def me(self, request):

        student, error = self._get_student(
            request
        )

        if error:
            return error

        holiday_dates = CollegeHoliday.objects.values_list("date", flat=True)
        off_lectures = OffLecture.objects.filter(
            subject=OuterRef("subject"),
            date=OuterRef("date")
        )

        records = (
            Attendance.objects
            .filter(
                student=student
            )
            .exclude(
                date__in=holiday_dates
            )
            .exclude(
                Exists(off_lectures)
            )
            .select_related(
                "subject"
            )
            .order_by("-date")
        )

        total = records.count()

        present = records.filter(
            status="Present"
        ).count()

        absent = records.filter(
            status="Absent"
        ).count()

        percentage = (
            round(
                (present / total) * 100,
                2,
            )
            if total > 0
            else 0.0
        )

        serializer = self.get_serializer(
            records,
            many=True,
        )

        return Response(
            {
                "student": {
                    "id": student.id,
                    "name": student.name,
                    "roll_no": student.roll_no,
                },
                "statistics": {
                    "total": total,
                    "present": present,
                    "absent": absent,
                    "percentage": percentage,
                },
                "records": serializer.data,
            },
            status=status.HTTP_200_OK,
        )

    # =========================================================
    # STUDENT - SUBJECT SUMMARY
    # =========================================================

    @action(
        detail=False,
        methods=["get"],
        url_path="student-summary",
        permission_classes=[IsAuthenticated],
    )
    def student_summary(self, request):

        student, error = self._get_student(
            request
        )

        if error:
            return error

        subjects = (
            Subject.objects
            .filter(
                class_relation=student.class_relation
            )
            .order_by(
                "semester",
                "name",
            )
        )

        summary = []

        overall_total = 0
        overall_present = 0
        overall_absent = 0

        for subject in subjects:
            stats = calculate_student_attendance_stats(
                student,
                subject=subject,
            )

            overall_total += stats["total"]
            overall_present += stats["present"]
            overall_absent += stats["absent"]

            summary.append(
                {
                    "subject": {
                        "id": subject.id,
                        "code": subject.code,
                        "name": subject.name,
                        "semester": subject.semester,
                    },
                    "total": stats["total"],
                    "present": stats["present"],
                    "absent": stats["absent"],
                    "percentage": stats["percentage"],
                }
            )

        overall_percentage = (
            round(
                (
                    overall_present
                    / overall_total
                )
                * 100,
                2,
            )
            if overall_total > 0
            else 0.0
        )

        return Response(
            {
                "subjects": summary,
                "overall": {
                    "total": overall_total,
                    "present": overall_present,
                    "absent": overall_absent,
                    "percentage": overall_percentage,
                },
            },
            status=status.HTTP_200_OK,
        )

    # =========================================================
    # FACULTY - STUDENTS FOR SUBJECT + DATE
    # =========================================================

    @action(
        detail=False,
        methods=["get"],
        url_path="faculty-students",
        permission_classes=[IsAuthenticated],
    )
    def faculty_students(self, request):

        faculty, error = self._get_faculty(
            request
        )

        if error:
            return error

        subject_id = request.query_params.get(
            "subject"
        )

        if not subject_id or str(subject_id).strip().lower() in ("undefined", "null", "none", ""):
            return Response(
                {
                    "message": "Subject is required."
                },
                status=status.HTTP_400_BAD_REQUEST,
            )

        subject = self._get_subject_for_faculty(
            subject_id,
            faculty,
        )

        if not subject:
            return Response(
                {
                    "message": (
                        "Subject not found or "
                        "not assigned to you."
                    )
                },
                status=status.HTTP_404_NOT_FOUND,
            )

        if not subject.class_relation_id:
            return Response(
                {
                    "message": (
                        "This subject does not have "
                        "a class assigned."
                    )
                },
                status=status.HTTP_400_BAD_REQUEST,
            )

        selected_date = request.query_params.get(
            "date"
        )

        if selected_date:
            selected_date = self._parse_date(
                selected_date
            )

            if selected_date is None:
                return Response(
                    {
                        "message": (
                            "Invalid date format. "
                            "Use YYYY-MM-DD."
                        )
                    },
                    status=status.HTTP_400_BAD_REQUEST,
                )
        else:
            selected_date = timezone.localdate()

        # Check College Holiday
        holiday = CollegeHoliday.objects.filter(
            date=selected_date
        ).first()
        is_college_holiday = bool(holiday)
        holiday_name = holiday.name if holiday else None

        # Check Off Lecture
        off_lecture = OffLecture.objects.filter(
            subject=subject,
            date=selected_date,
        ).first()
        is_off_lecture = bool(off_lecture)
        off_lecture_reason = off_lecture.reason if off_lecture else None

        students = self._get_approved_students(
            subject
        )

        attendance_records = (
            Attendance.objects
            .filter(
                subject=subject,
                date=selected_date,
                student__in=students,
            )
        )

        attendance_map = {
            record.student_id: record.status
            for record in attendance_records
        }

        student_data = []

        for student in students:
            sub_stats = calculate_student_attendance_stats(
                student,
                subject=subject,
            )
            overall_stats = calculate_student_attendance_stats(
                student,
                subject=None,
            )

            student_data.append(
                {
                    "student": student.id,
                    "roll_no": student.roll_no,
                    "name": student.name,
                    "department": student.department,
                    "status": attendance_map.get(
                        student.id
                    ),
                    "subject_attendance": sub_stats["percentage"],
                    "subject_total": sub_stats["total"],
                    "subject_present": sub_stats["present"],
                    "overall_attendance": overall_stats["percentage"],
                    "overall_total": overall_stats["total"],
                    "overall_present": overall_stats["present"],
                }
            )

        return Response(
            {
                "subject": {
                    "id": subject.id,
                    "code": subject.code,
                    "name": subject.name,
                },
                "class": {
                    "id": subject.class_relation.id,
                    "name": subject.class_relation.name,
                    "year": subject.class_relation.year,
                    "division": (
                        subject.class_relation.division
                    ),
                },
                "date": selected_date,
                "is_college_holiday": is_college_holiday,
                "holiday_name": holiday_name,
                "is_off_lecture": is_off_lecture,
                "off_lecture_reason": off_lecture_reason,
                "students": student_data,
            },
            status=status.HTTP_200_OK,
        )

    # =========================================================
    # ADMIN - STUDENT ATTENDANCE BY DEPARTMENT & SUBJECT
    # =========================================================

    @action(
        detail=False,
        methods=["get"],
        url_path="admin-roster",
        permission_classes=[IsAuthenticated],
    )
    def admin_roster(self, request):

        if request.user.role != request.user.Role.ADMIN:
            return Response(
                {"message": "Only admins can access admin roster."},
                status=status.HTTP_403_FORBIDDEN,
            )

        department_id = request.query_params.get("department")
        subject_id = request.query_params.get("subject")

        students_qs = (
            Student.objects
            .filter(approval_status="APPROVED")
            .select_related("department_relation", "class_relation")
        )

        if department_id:
            try:
                dept_num = int(department_id)
                students_qs = students_qs.filter(
                    Q(department_relation_id=dept_num) | Q(department=department_id)
                )
            except ValueError:
                students_qs = students_qs.filter(department=department_id)

        subject = None
        if subject_id:
            subject = (
                Subject.objects
                .filter(id=subject_id)
                .select_related("class_relation")
                .first()
            )
            if subject and subject.class_relation_id:
                students_qs = students_qs.filter(class_relation_id=subject.class_relation_id)

        student_list = list(students_qs.order_by("roll_no", "name"))
        results = []
        for student in student_list:
            stats = calculate_student_attendance_stats(student, subject=subject)
            overall_stats = calculate_student_attendance_stats(student, subject=None)
            results.append({
                "student_id": student.id,
                "roll_no": student.roll_no,
                "name": student.name,
                "email": student.email,
                "department": student.department_relation.name if student.department_relation else student.department,
                "department_id": student.department_relation_id,
                "class_name": student.class_relation.name if student.class_relation else None,
                "year": student.year,
                "division": student.division,
                "subject_id": subject.id if subject else None,
                "subject_name": subject.name if subject else None,
                "subject_code": subject.code if subject else None,
                "total": stats["total"],
                "present": stats["present"],
                "absent": stats["absent"],
                "percentage": stats["percentage"],
                "overall_total": overall_stats["total"],
                "overall_present": overall_stats["present"],
                "overall_percentage": overall_stats["percentage"],
            })

        return Response(results, status=status.HTTP_200_OK)

    # =========================================================
    # FACULTY - ATTENDANCE ANALYSIS & SUBJECT-WISE ROSTER
    # =========================================================

    @action(
        detail=False,
        methods=["get"],
        url_path="faculty-analysis",
        permission_classes=[IsAuthenticated],
    )
    def faculty_analysis(self, request):

        faculty, error = self._get_faculty(request)
        if error:
            return error

        my_subjects = list(
            faculty.subjects
            .all()
            .select_related("class_relation", "class_relation__department")
            .order_by("name")
        )

        class_ids = set(faculty.assigned_classes.values_list("id", flat=True)) | set(
            s.class_relation_id for s in my_subjects if s.class_relation_id
        )

        dept_ids = set(faculty.departments.values_list("id", flat=True))
        if getattr(faculty, "department_relation_id", None):
            dept_ids.add(faculty.department_relation_id)

        selected_subject_id = request.query_params.get("subject")
        selected_subject = None
        if selected_subject_id and str(selected_subject_id).strip().lower() not in ("undefined", "null", "all", "", "none"):
            try:
                sub_id_int = int(selected_subject_id)
                selected_subject = next(
                    (s for s in my_subjects if s.id == sub_id_int),
                    None
                )
                if not selected_subject:
                    selected_subject = faculty.subjects.filter(id=sub_id_int).first()
            except (ValueError, TypeError):
                sub_str = str(selected_subject_id).strip().lower()
                selected_subject = next(
                    (s for s in my_subjects if s.name.lower() == sub_str or s.code.lower() == sub_str),
                    None
                )

        # Subject-wise statistics summary
        subjects_summary = []
        for s in my_subjects:
            s_class_id = s.class_relation_id
            if s_class_id:
                s_students = list(
                    Student.objects.filter(
                        class_relation_id=s_class_id,
                        approval_status="APPROVED",
                        status="Active",
                    )
                )
            else:
                s_students = list(
                    Student.objects.filter(
                        Q(department=s.department) | Q(department_relation__name=s.department),
                        approval_status="APPROVED",
                        status="Active",
                    )
                )

            s_pcts = []
            s_eligible = 0
            s_at_risk = 0
            for stu in s_students:
                stats = calculate_student_attendance_stats(stu, subject=s)
                pct = stats["percentage"]
                s_pcts.append(pct)
                if pct >= 75:
                    s_eligible += 1
                else:
                    s_at_risk += 1

            avg_pct = round(sum(s_pcts) / len(s_pcts), 1) if s_pcts else 0.0

            conducted_count = (
                Attendance.objects
                .filter(subject=s)
                .values("date")
                .distinct()
                .count()
            )

            subjects_summary.append({
                "id": s.id,
                "name": s.name,
                "code": s.code,
                "department": s.department,
                "semester": s.semester,
                "class_id": s.class_relation_id,
                "class_name": s.class_relation.name if s.class_relation else None,
                "class_year": s.class_relation.year if s.class_relation else None,
                "class_division": s.class_relation.division if s.class_relation else None,
                "enrolled_count": len(s_students),
                "conducted_count": conducted_count,
                "average_attendance": avg_pct,
                "eligible_count": s_eligible,
                "at_risk_count": s_at_risk,
            })

        # Base student query for the roster
        students_qs = Student.objects.filter(approval_status="APPROVED", status="Active").select_related("class_relation", "department_relation")

        if selected_subject:
            if selected_subject.class_relation_id:
                students_qs = students_qs.filter(class_relation_id=selected_subject.class_relation_id)
            else:
                students_qs = students_qs.filter(
                    Q(department=selected_subject.department) | Q(department_relation__name=selected_subject.department)
                )
        else:
            q_dept = Q(department=faculty.department)
            if dept_ids:
                q_dept |= Q(department_relation_id__in=dept_ids)
            students_qs = students_qs.filter(
                Q(class_relation_id__in=class_ids) | q_dept
            )

        student_list = list(students_qs.order_by("roll_no", "name"))
        roster_results = []

        total_subject_pcts = []
        total_overall_pcts = []

        for stu in student_list:
            if selected_subject:
                sub_stats = calculate_student_attendance_stats(stu, subject=selected_subject)
                subj_name = selected_subject.name
                subj_code = selected_subject.code
                subj_id = selected_subject.id
            else:
                matching_subj = next(
                    (s for s in my_subjects if s.class_relation_id == stu.class_relation_id),
                    my_subjects[0] if my_subjects else None
                )
                if matching_subj:
                    sub_stats = calculate_student_attendance_stats(stu, subject=matching_subj)
                    subj_name = matching_subj.name
                    subj_code = matching_subj.code
                    subj_id = matching_subj.id
                else:
                    sub_stats = {"total": 0, "present": 0, "absent": 0, "percentage": 0.0}
                    subj_name = "Assigned Subject"
                    subj_code = ""
                    subj_id = None

            overall_stats = calculate_student_attendance_stats(stu, subject=None)

            faculty_sub_breakdown = []
            for s in my_subjects:
                if s.class_relation_id == stu.class_relation_id or not s.class_relation_id:
                    st = calculate_student_attendance_stats(stu, subject=s)
                    faculty_sub_breakdown.append({
                        "subject_id": s.id,
                        "subject_name": s.name,
                        "subject_code": s.code,
                        "total": st["total"],
                        "present": st["present"],
                        "absent": st["absent"],
                        "percentage": st["percentage"],
                    })

            sub_pct = sub_stats["percentage"]
            ov_pct = overall_stats["percentage"]
            total_subject_pcts.append(sub_pct)
            total_overall_pcts.append(ov_pct)

            roster_results.append({
                "student_id": stu.id,
                "roll_no": stu.roll_no,
                "name": stu.name,
                "email": stu.email,
                "department": stu.department_relation.name if stu.department_relation else stu.department,
                "class_name": stu.class_relation.name if stu.class_relation else None,
                "year": stu.year or (stu.class_relation.year if stu.class_relation else ""),
                "division": stu.division or (stu.class_relation.division if stu.class_relation else "A"),
                "subject_id": subj_id,
                "subject_name": subj_name,
                "subject_code": subj_code,
                "conducted_lectures": sub_stats["total"],
                "attended_lectures": sub_stats["present"],
                "absent_lectures": sub_stats["absent"],
                "subject_attendance_percentage": sub_pct,
                "overall_conducted_lectures": overall_stats["total"],
                "overall_attended_lectures": overall_stats["present"],
                "overall_attendance_percentage": ov_pct,
                "is_eligible": sub_pct >= 75,
                "subjects_breakdown": faculty_sub_breakdown,
            })

        avg_subject_att = round(sum(total_subject_pcts) / len(total_subject_pcts), 1) if total_subject_pcts else 0.0
        avg_overall_att = round(sum(total_overall_pcts) / len(total_overall_pcts), 1) if total_overall_pcts else 0.0
        eligible_count = sum(1 for r in roster_results if r["is_eligible"])
        at_risk_count = len(roster_results) - eligible_count

        return Response({
            "subjects_summary": subjects_summary,
            "students_roster": roster_results,
            "overview": {
                "total_assigned_students": len(roster_results),
                "total_assigned_subjects": len(my_subjects),
                "average_subject_attendance": avg_subject_att,
                "average_overall_attendance": avg_overall_att,
                "eligible_count": eligible_count,
                "at_risk_count": at_risk_count,
            }
        }, status=status.HTTP_200_OK)

    # =========================================================
    # FACULTY - TOGGLE OFF LECTURE
    # =========================================================

    @action(
        detail=False,
        methods=["post"],
        url_path="toggle-off-lecture",
        permission_classes=[IsAuthenticated],
    )
    def toggle_off_lecture(self, request):

        faculty, error = self._get_faculty(
            request
        )

        if error:
            return error

        subject_id = request.data.get("subject")
        date_str = request.data.get("date")
        reason = request.data.get("reason", "")

        if not subject_id or not date_str:
            return Response(
                {
                    "message": "subject and date are required."
                },
                status=status.HTTP_400_BAD_REQUEST,
            )

        subject = self._get_subject_for_faculty(
            subject_id,
            faculty,
        )

        if not subject:
            return Response(
                {
                    "message": (
                        "Subject not found or not assigned to you."
                    )
                },
                status=status.HTTP_404_NOT_FOUND,
            )

        lecture_date = self._parse_date(date_str)
        if not lecture_date:
            return Response(
                {
                    "message": "Invalid date format. Use YYYY-MM-DD."
                },
                status=status.HTTP_400_BAD_REQUEST,
            )

        off = OffLecture.objects.filter(
            subject=subject,
            date=lecture_date,
        ).first()

        if off:
            off.delete()
            return Response(
                {
                    "message": "Off lecture removed. Lecture is now marked active.",
                    "is_off_lecture": False,
                },
                status=status.HTTP_200_OK,
            )
        else:
            OffLecture.objects.create(
                subject=subject,
                faculty=faculty,
                date=lecture_date,
                reason=reason or "Lecture not conducted / Faculty on leave",
            )
            return Response(
                {
                    "message": "Lecture marked as Off Lecture. Excluded from attendance percentage.",
                    "is_off_lecture": True,
                    "reason": reason,
                },
                status=status.HTTP_200_OK,
            )

    # =========================================================
    # FACULTY - MARK MANUAL ATTENDANCE
    # =========================================================

    @action(
        detail=False,
        methods=["post"],
        url_path="mark",
        permission_classes=[IsAuthenticated],
    )
    def mark(self, request):

        faculty, error = self._get_faculty(
            request
        )

        if error:
            return error

        student_id = request.data.get(
            "student"
        )

        subject_id = request.data.get(
            "subject"
        )

        selected_date = request.data.get(
            "date"
        )

        attendance_status = request.data.get(
            "status"
        )

        if not all(
            [
                student_id,
                subject_id,
                selected_date,
                attendance_status,
            ]
        ):
            return Response(
                {
                    "message": (
                        "student, subject, date and "
                        "status are required."
                    )
                },
                status=status.HTTP_400_BAD_REQUEST,
            )

        allowed_statuses = {
            "Present",
            "Absent",
        }

        if attendance_status not in allowed_statuses:
            return Response(
                {
                    "message": (
                        "Attendance status must be "
                        "Present or Absent."
                    )
                },
                status=status.HTTP_400_BAD_REQUEST,
            )

        selected_date = self._parse_date(
            selected_date
        )

        if selected_date is None:
            return Response(
                {
                    "message": (
                        "Invalid date format. "
                        "Use YYYY-MM-DD."
                    )
                },
                status=status.HTTP_400_BAD_REQUEST,
            )

        today = timezone.localdate()

        if selected_date > today:
            return Response(
                {
                    "message": (
                        "Attendance cannot be marked "
                        "for a future date."
                    )
                },
                status=status.HTTP_400_BAD_REQUEST,
            )

        subject = self._get_subject_for_faculty(
            subject_id,
            faculty,
        )

        if not subject:
            return Response(
                {
                    "message": (
                        "Subject not found or "
                        "not assigned to you."
                    )
                },
                status=status.HTTP_404_NOT_FOUND,
            )

        if not subject.class_relation_id:
            return Response(
                {
                    "message": (
                        "This subject does not have "
                        "a class assigned."
                    )
                },
                status=status.HTTP_400_BAD_REQUEST,
            )

        three_days_ago = (
            today - timedelta(days=3)
        )

        if selected_date < three_days_ago:

            permission_exists = (
                AttendancePermission.objects
                .filter(
                    faculty=faculty,
                    subject=subject,
                    date=selected_date,
                )
                .exists()
            )

            if not permission_exists:
                return Response(
                    {
                        "message": (
                            "Attendance for this date "
                            "requires Admin permission."
                        )
                    },
                    status=status.HTTP_403_FORBIDDEN,
                )

        try:
            student = (
                Student.objects
                .get(
                    id=student_id,
                    class_relation=(
                        subject.class_relation
                    ),
                )
            )
        except Student.DoesNotExist:
            return Response(
                {
                    "message": (
                        "Student does not belong "
                        "to this subject's class."
                    )
                },
                status=status.HTTP_400_BAD_REQUEST,
            )

        if student.approval_status != "APPROVED":
            return Response(
                {
                    "message": (
                        "Attendance cannot be marked "
                        "for a student who is not approved."
                    )
                },
                status=status.HTTP_403_FORBIDDEN,
            )

        attendance, created = (
            Attendance.objects.update_or_create(
                student=student,
                subject=subject,
                date=selected_date,
                defaults={
                    "status": attendance_status,
                },
            )
        )

        serializer = self.get_serializer(
            attendance
        )

        return Response(
            {
                "message": (
                    "Attendance marked successfully."
                    if created
                    else "Attendance updated successfully."
                ),
                "attendance": serializer.data,
            },
            status=(
                status.HTTP_201_CREATED
                if created
                else status.HTTP_200_OK
            ),
        )

    # =========================================================
    # ADMIN - ATTENDANCE PERMISSIONS
    # =========================================================

    @action(
        detail=False,
        methods=["get", "post"],
        url_path="permissions",
        permission_classes=[IsAuthenticated],
    )
    def permissions(self, request):

        if request.user.role != request.user.Role.ADMIN:
            return Response(
                {
                    "message": (
                        "Only Admin can manage "
                        "attendance permissions."
                    )
                },
                status=status.HTTP_403_FORBIDDEN,
            )

        if request.method == "GET":

            permissions = (
                AttendancePermission.objects
                .select_related(
                    "faculty",
                    "subject",
                    "subject__class_relation",
                )
                .all()
            )

            serializer = (
                AttendancePermissionSerializer(
                    permissions,
                    many=True,
                )
            )

            return Response(
                serializer.data,
                status=status.HTTP_200_OK,
            )

        faculty_id = request.data.get(
            "faculty"
        )

        subject_id = request.data.get(
            "subject"
        )

        selected_date = request.data.get(
            "date"
        )

        if not all(
            [
                faculty_id,
                subject_id,
                selected_date,
            ]
        ):
            return Response(
                {
                    "message": (
                        "faculty, subject and "
                        "date are required."
                    )
                },
                status=status.HTTP_400_BAD_REQUEST,
            )

        selected_date = self._parse_date(
            selected_date
        )

        if selected_date is None:
            return Response(
                {
                    "message": (
                        "Invalid date format. "
                        "Use YYYY-MM-DD."
                    )
                },
                status=status.HTTP_400_BAD_REQUEST,
            )

        try:
            faculty = Faculty.objects.get(
                id=faculty_id
            )
        except Faculty.DoesNotExist:
            return Response(
                {
                    "message": "Faculty not found."
                },
                status=status.HTTP_404_NOT_FOUND,
            )

        subject = self._get_subject_for_faculty(
            subject_id,
            faculty,
        )

        if not subject:
            return Response(
                {
                    "message": (
                        "Subject does not exist or "
                        "is not assigned to this faculty."
                    )
                },
                status=status.HTTP_404_NOT_FOUND,
            )

        if not subject.class_relation_id:
            return Response(
                {
                    "message": (
                        "This subject does not have "
                        "a class assigned."
                    )
                },
                status=status.HTTP_400_BAD_REQUEST,
            )

        permission, created = (
            AttendancePermission.objects.get_or_create(
                faculty=faculty,
                subject=subject,
                date=selected_date,
                defaults={
                    "granted_by": request.user,
                },
            )
        )

        serializer = (
            AttendancePermissionSerializer(
                permission
            )
        )

        return Response(
            {
                "message": (
                    "Attendance permission created."
                    if created
                    else "Attendance permission already exists."
                ),
                "permission": serializer.data,
            },
            status=(
                status.HTTP_201_CREATED
                if created
                else status.HTTP_200_OK
            ),
        )

    # =========================================================
    # FACULTY - MY ATTENDANCE PERMISSIONS
    # =========================================================

    @action(
        detail=False,
        methods=["get"],
        url_path="my-permissions",
        permission_classes=[IsAuthenticated],
    )
    def my_permissions(self, request):

        faculty, error = self._get_faculty(
            request
        )

        if error:
            return error

        attendance_exists = Attendance.objects.filter(
            subject=OuterRef("subject"),
            date=OuterRef("date"),
        )

        permissions = (
            AttendancePermission.objects
            .filter(
                faculty=faculty,
            )
            .filter(
                Exists(attendance_exists)
            )
            .select_related(
                "subject",
                "subject__class_relation",
            )
            .order_by("-date")
        )

        serializer = (
            AttendancePermissionSerializer(
                permissions,
                many=True,
            )
        )

        return Response(
            serializer.data,
            status=status.HTTP_200_OK,
        )

    # =========================================================
    # FACULTY - CREATE CR ATTENDANCE ACCESS
    # =========================================================

    @action(
        detail=False,
        methods=["post"],
        url_path="cr-access/create",
        permission_classes=[IsAuthenticated],
    )
    def create_cr_access(self, request):

        faculty, error = self._get_faculty(
            request
        )

        if error:
            return error

        subject_id = request.data.get(
            "subject"
        )

        selected_date = request.data.get(
            "date"
        )

        cr_student_id = request.data.get(
            "cr_student"
        )

        if not subject_id or not selected_date:
            return Response(
                {
                    "message": (
                        "Subject and date are required."
                    )
                },
                status=status.HTTP_400_BAD_REQUEST,
            )

        selected_date = self._parse_date(
            selected_date
        )

        if selected_date is None:
            return Response(
                {
                    "message": (
                        "Invalid date format. "
                        "Use YYYY-MM-DD."
                    )
                },
                status=status.HTTP_400_BAD_REQUEST,
            )

        today = timezone.localdate()

        if selected_date > today:
            return Response(
                {
                    "message": (
                        "Attendance cannot be created "
                        "for a future date."
                    )
                },
                status=status.HTTP_400_BAD_REQUEST,
            )

        subject = self._get_subject_for_faculty(
            subject_id,
            faculty,
        )

        if not subject:
            return Response(
                {
                    "message": (
                        "Subject not found or "
                        "not assigned to you."
                    )
                },
                status=status.HTTP_404_NOT_FOUND,
            )

        if not subject.class_relation_id:
            return Response(
                {
                    "message": (
                        "This subject does not have "
                        "a class assigned."
                    )
                },
                status=status.HTTP_400_BAD_REQUEST,
            )

        students = self._get_approved_students(
            subject
        )

        total_students = students.count()

        if total_students == 0:
            return Response(
                {
                    "message": (
                        "No approved students are "
                        "available for this class."
                    )
                },
                status=status.HTTP_400_BAD_REQUEST,
            )

        # -----------------------------------------------------
        # Specific CR is required
        # -----------------------------------------------------

        if not cr_student_id:
            return Response(
                {
                    "message": (
                        "A specific CR student is required."
                    )
                },
                status=status.HTTP_400_BAD_REQUEST,
            )

        try:
            cr_student = students.get(
                id=cr_student_id
            )
        except Student.DoesNotExist:
            return Response(
                {
                    "message": (
                        "Selected CR is not an approved "
                        "student in this class."
                    )
                },
                status=status.HTTP_400_BAD_REQUEST,
            )

        marked_students = Attendance.objects.filter(
            subject=subject,
            date=selected_date,
            student__in=students,
        ).count()

        if marked_students >= total_students:
            return Response(
                {
                    "message": (
                        "Attendance has already been "
                        "completed for this subject and date."
                    )
                },
                status=status.HTTP_400_BAD_REQUEST,
            )

        now = timezone.now()

        existing_access = (
            CRAttendanceAccess.objects
            .filter(
                faculty=faculty,
                subject=subject,
                date=selected_date,
                access_type="CR",
                cr_student=cr_student,
                is_active=True,
            )
            .order_by("-created_at")
            .first()
        )

        if existing_access:

            if existing_access.expires_at > now:

                serializer = (
                    CRAttendanceAccessSerializer(
                        existing_access
                    )
                )

                return Response(
                    {
                        "message": (
                            "An active CR attendance "
                            "access already exists."
                        ),
                        "access": serializer.data,
                    },
                    status=status.HTTP_200_OK,
                )

            existing_access.is_active = False

            existing_access.save(
                update_fields=[
                    "is_active"
                ]
            )

        token = secrets.token_urlsafe(
            48
        )

        expires_at = (
            now
            + timedelta(
                days=self.ACCESS_VALIDITY_DAYS
            )
        )

        # =====================================================
        # FIXED COLLEGE LOCATION
        # =====================================================

        access = (
            CRAttendanceAccess.objects.create(
                access_type="CR",
                faculty=faculty,
                cr_student=cr_student,
                subject=subject,
                date=selected_date,
                token=token,

                # Never use faculty/CR GPS.
                latitude=self.COLLEGE_LATITUDE,
                longitude=self.COLLEGE_LONGITUDE,

                qr_secret=secrets.token_urlsafe(
                    48
                ),
                expires_at=expires_at,
                is_active=True,
            )
        )

        serializer = (
            CRAttendanceAccessSerializer(
                access
            )
        )

        return Response(
            {
                "message": (
                    "CR attendance access created "
                    "successfully."
                ),
                "access": serializer.data,
            },
            status=status.HTTP_201_CREATED,
        )

    # =========================================================
    # FACULTY - MY CR ACCESS
    # =========================================================

    @action(
        detail=False,
        methods=["get"],
        url_path="my-cr-access",
        permission_classes=[IsAuthenticated],
    )
    def my_cr_access(self, request):

        faculty, error = self._get_faculty(
            request
        )

        if error:
            return error

        accesses = (
            CRAttendanceAccess.objects
            .filter(
                faculty=faculty,
                access_type="CR",
            )
            .select_related(
                "faculty",
                "cr_student",
                "subject",
                "subject__class_relation",
            )
            .order_by("-created_at")
        )

        serializer = (
            CRAttendanceAccessSerializer(
                accesses,
                many=True,
            )
        )

        return Response(
            serializer.data,
            status=status.HTTP_200_OK,
        )

    # =========================================================
    # FACULTY - RESEND / ROTATE CR ACCESS
    # =========================================================

    @action(
        detail=True,
        methods=["post"],
        url_path="resend",
        permission_classes=[IsAuthenticated],
    )
    def resend_cr_access(
        self,
        request,
        pk=None,
    ):

        faculty, error = self._get_faculty(
            request
        )

        if error:
            return error

        try:
            access = (
                CRAttendanceAccess.objects
                .select_related(
                    "subject",
                    "subject__class_relation",
                    "cr_student",
                )
                .get(
                    id=pk,
                    faculty=faculty,
                    access_type="CR",
                )
            )
        except CRAttendanceAccess.DoesNotExist:
            return Response(
                {
                    "message": "CR access not found."
                },
                status=status.HTTP_404_NOT_FOUND,
            )

        if access.completed_at:
            return Response(
                {
                    "message": (
                        "This attendance session "
                        "has already been completed."
                    )
                },
                status=status.HTTP_400_BAD_REQUEST,
            )

        now = timezone.now()

        access.token = secrets.token_urlsafe(
            48
        )

        access.qr_secret = secrets.token_urlsafe(
            48
        )

        access.qr_version = 0
        access.qr_expires_at = None

        access.expires_at = (
            now
            + timedelta(
                days=self.ACCESS_VALIDITY_DAYS
            )
        )

        access.opened_at = None
        access.session_expires_at = None
        access.completed_at = None
        access.is_active = True

        # Keep fixed college location.
        access.latitude = self.COLLEGE_LATITUDE
        access.longitude = self.COLLEGE_LONGITUDE

        access.save(
            update_fields=[
                "token",
                "qr_secret",
                "qr_version",
                "qr_expires_at",
                "expires_at",
                "opened_at",
                "session_expires_at",
                "completed_at",
                "is_active",
                "latitude",
                "longitude",
            ]
        )

        serializer = (
            CRAttendanceAccessSerializer(
                access
            )
        )

        return Response(
            {
                "message": (
                    "CR attendance access "
                    "regenerated successfully."
                ),
                "access": serializer.data,
            },
            status=status.HTTP_200_OK,
        )

    # =========================================================
    # CR - OPEN ATTENDANCE ACCESS
    # =========================================================

    @action(
        detail=False,
        methods=["get"],
        url_path=r"cr-access/(?P<token>[^/.]+)/open",
        permission_classes=[IsAuthenticated],
    )
    def open_cr_access(
        self,
        request,
        token=None,
    ):

        student, error = self._get_student(
            request
        )

        if error:
            return error

        try:
            access = (
                CRAttendanceAccess.objects
                .select_related(
                    "faculty",
                    "subject",
                    "subject__class_relation",
                    "cr_student",
                )
                .get(
                    token=token,
                    is_active=True,
                    access_type="CR",
                )
            )
        except CRAttendanceAccess.DoesNotExist:
            return Response(
                {
                    "message": (
                        "Invalid or inactive CR "
                        "attendance link."
                    )
                },
                status=status.HTTP_404_NOT_FOUND,
            )

        if (
            not access.cr_student_id
            or access.cr_student_id != student.id
        ):
            return Response(
                {
                    "message": (
                        "This attendance access is "
                        "not assigned to your account."
                    )
                },
                status=status.HTTP_403_FORBIDDEN,
            )

        now = timezone.now()

        if access.expires_at <= now:

            access.is_active = False

            access.save(
                update_fields=[
                    "is_active"
                ]
            )

            return Response(
                {
                    "message": (
                        "This CR attendance link has expired."
                    )
                },
                status=status.HTTP_410_GONE,
            )

        if access.completed_at:

            access.is_active = False

            access.save(
                update_fields=[
                    "is_active"
                ]
            )

            return Response(
                {
                    "message": (
                        "This attendance session "
                        "has already been completed."
                    )
                },
                status=status.HTTP_400_BAD_REQUEST,
            )

        if access.opened_at:

            if (
                access.session_expires_at
                and access.session_expires_at > now
            ):

                return Response(
                    self._attendance_session_response(
                        access
                    ),
                    status=status.HTTP_200_OK,
                )

            access.is_active = False

            access.save(
                update_fields=[
                    "is_active"
                ]
            )

            return Response(
                {
                    "message": (
                        "The attendance session "
                        "has expired."
                    )
                },
                status=status.HTTP_410_GONE,
            )

        access.opened_at = now

        access.session_expires_at = (
            now
            + timedelta(
                minutes=self.ATTENDANCE_SESSION_MINUTES
            )
        )

        access.save(
            update_fields=[
                "opened_at",
                "session_expires_at",
            ]
        )

        return Response(
            self._attendance_session_response(
                access
            ),
            status=status.HTTP_200_OK,
        )

    # =========================================================
    # FACULTY - CREATE QR ATTENDANCE SESSION
    # =========================================================

    @action(
        detail=False,
        methods=["post"],
        url_path="faculty-qr/create",
        permission_classes=[IsAuthenticated],
    )
    def create_faculty_qr(
        self,
        request,
    ):

        faculty, error = self._get_faculty(
            request
        )

        if error:
            return error

        subject_id = request.data.get(
            "subject"
        )

        selected_date = request.data.get(
            "date"
        )

        if not subject_id or not selected_date:
            return Response(
                {
                    "message": (
                        "Subject and date are required."
                    )
                },
                status=status.HTTP_400_BAD_REQUEST,
            )

        selected_date = self._parse_date(
            selected_date
        )

        if selected_date is None:
            return Response(
                {
                    "message": (
                        "Invalid date format. "
                        "Use YYYY-MM-DD."
                    )
                },
                status=status.HTTP_400_BAD_REQUEST,
            )

        today = timezone.localdate()

        if selected_date > today:
            return Response(
                {
                    "message": (
                        "Attendance cannot be created "
                        "for a future date."
                    )
                },
                status=status.HTTP_400_BAD_REQUEST,
            )

        subject = self._get_subject_for_faculty(
            subject_id,
            faculty,
        )

        if not subject:
            return Response(
                {
                    "message": (
                        "Subject not found or "
                        "not assigned to you."
                    )
                },
                status=status.HTTP_404_NOT_FOUND,
            )

        if not subject.class_relation_id:
            return Response(
                {
                    "message": (
                        "This subject does not have "
                        "a class assigned."
                    )
                },
                status=status.HTTP_400_BAD_REQUEST,
            )

        students = self._get_approved_students(
            subject
        )

        total_students = students.count()

        if total_students == 0:
            return Response(
                {
                    "message": (
                        "No approved students are "
                        "available for this class."
                    )
                },
                status=status.HTTP_400_BAD_REQUEST,
            )

        marked_students = Attendance.objects.filter(
            subject=subject,
            date=selected_date,
            student__in=students,
        ).count()

        if marked_students >= total_students:
            return Response(
                {
                    "message": (
                        "Attendance has already been "
                        "completed for this subject and date."
                    )
                },
                status=status.HTTP_400_BAD_REQUEST,
            )

        now = timezone.now()

        existing_access = (
            CRAttendanceAccess.objects
            .filter(
                faculty=faculty,
                subject=subject,
                date=selected_date,
                access_type="FACULTY",
                is_active=True,
            )
            .order_by("-created_at")
            .first()
        )

        if existing_access:
            session_still_active = (
                existing_access.is_active
                and not existing_access.completed_at
                and existing_access.expires_at > now
                and existing_access.session_expires_at
                and existing_access.session_expires_at > now
            )

            force_new = request.data.get("force_new", False)

            if session_still_active and not force_new:
                response_data = (
                    self._attendance_session_response(
                        existing_access
                    )
                )

                return Response(
                    {
                        "message": (
                            "An active faculty QR "
                            "session already exists."
                        ),
                        **response_data,
                    },
                    status=status.HTTP_200_OK,
                )

            existing_access.is_active = False

            existing_access.save(
                update_fields=[
                    "is_active"
                ]
            )

        # =====================================================
        # FIXED COLLEGE LOCATION
        # =====================================================

        access = (
            CRAttendanceAccess.objects.create(
                access_type="FACULTY",
                faculty=faculty,
                cr_student=None,
                subject=subject,
                date=selected_date,
                token=secrets.token_urlsafe(
                    48
                ),

                # Always use college location.
                latitude=self.COLLEGE_LATITUDE,
                longitude=self.COLLEGE_LONGITUDE,

                qr_secret=secrets.token_urlsafe(
                    48
                ),
                expires_at=(
                    now
                    + timedelta(
                        days=self.ACCESS_VALIDITY_DAYS
                    )
                ),
                opened_at=now,
                session_expires_at=(
                    now
                    + timedelta(
                        minutes=self.ATTENDANCE_SESSION_MINUTES
                    )
                ),
                is_active=True,
            )
        )

        print(
            "CREATED QR SESSION:",
            "id=", access.id,
            "now=", now,
            "opened_at=", access.opened_at,
            "session_expires_at=", access.session_expires_at,
            "expires_at=", access.expires_at,
            "is_active=", access.is_active,
        )

        return Response(
            {
                "message": (
                    "Faculty QR attendance session "
                    "created successfully."
                ),
                **self._attendance_session_response(
                    access
                ),
            },
            status=status.HTTP_201_CREATED,
        )

    # =========================================================
    # FACULTY - MY QR SESSIONS
    # =========================================================

    @action(
        detail=False,
        methods=["get"],
        url_path="my-qr-sessions",
        permission_classes=[IsAuthenticated],
    )
    def my_qr_sessions(
        self,
        request,
    ):

        faculty, error = self._get_faculty(
            request
        )

        if error:
            return error

        accesses = (
            CRAttendanceAccess.objects
            .filter(
                faculty=faculty,
                access_type="FACULTY",
            )
            .select_related(
                "subject",
                "subject__class_relation",
            )
            .order_by("-created_at")
        )

        return Response(
            CRAttendanceAccessSerializer(
                accesses,
                many=True,
            ).data,
            status=status.HTTP_200_OK,
        )

    # =========================================================
    # FACULTY - GET CURRENT QR
    # =========================================================

    @action(
        detail=True,
        methods=["get"],
        url_path="qr",
        permission_classes=[IsAuthenticated],
    )
    def get_current_qr(
        self,
        request,
        pk=None,
    ):

        faculty, error = self._get_faculty(
            request
        )

        if error:
            return error

        try:
            access = (
                CRAttendanceAccess.objects
                .select_related(
                    "subject",
                    "subject__class_relation",
                )
                .get(
                    id=pk,
                    faculty=faculty,
                )
            )
        except CRAttendanceAccess.DoesNotExist:
            return Response(
                {
                    "message": (
                        "Attendance session not found."
                    )
                },
                status=status.HTTP_404_NOT_FOUND,
            )

        if not access.is_active:
            return Response(
                {
                    "message": (
                        "Attendance session is inactive."
                    )
                },
                status=status.HTTP_400_BAD_REQUEST,
            )

        if access.completed_at:
            return Response(
                {
                    "message": (
                        "Attendance session is completed."
                    )
                },
                status=status.HTTP_400_BAD_REQUEST,
            )

        now = timezone.now()
        print(
            "QR SESSION DEBUG:",
            "id=", access.id,
            "now=", now,
            "opened_at=", access.opened_at,
            "session_expires_at=", access.session_expires_at,
            "expires_at=", access.expires_at,
            "is_active=", access.is_active,
            "completed_at=", access.completed_at,
        )

        if (
            not access.session_expires_at
            or access.session_expires_at <= now
        ):
            access.is_active = False

            access.save(
                update_fields=[
                    "is_active"
                ]
            )

            return Response(
                {
                    "message": (
                        "Attendance session has expired."
                    )
                },
                status=status.HTTP_410_GONE,
            )

        return Response(
            self._attendance_session_response(
                access
            ),
            status=status.HTTP_200_OK,
        )

    # =========================================================
    # FACULTY - COMPLETE QR SESSION
    # =========================================================

    @action(
        detail=True,
        methods=["post"],
        url_path="complete-qr",
        permission_classes=[IsAuthenticated],
    )
    def complete_qr_session(
        self,
        request,
        pk=None,
    ):

        faculty, error = self._get_faculty(
            request
        )

        if error:
            return error

        try:
            access = (
                CRAttendanceAccess.objects
                .get(
                    id=pk,
                    faculty=faculty,
                )
            )
        except CRAttendanceAccess.DoesNotExist:
            return Response(
                {
                    "message": (
                        "Attendance session not found."
                    )
                },
                status=status.HTTP_404_NOT_FOUND,
            )

        access.is_active = False

        if not access.completed_at:
            access.completed_at = timezone.now()

        access.save(
            update_fields=[
                "is_active",
                "completed_at",
            ]
        )

        return Response(
            {
                "message": (
                    "Attendance session completed "
                    "successfully."
                ),
                "completed_at": access.completed_at,
            },
            status=status.HTTP_200_OK,
        )

    # =========================================================
    # STUDENT - SCAN ROTATING QR
    # =========================================================

    @action(
        detail=False,
        methods=["post"],
        url_path="qr-scan",
        permission_classes=[IsAuthenticated],
    )
    def qr_scan(
        self,
        request,
    ):

        student, error = self._get_student(
            request
        )

        if error:
            return error

        if student.approval_status != "APPROVED":
            return Response(
                {
                    "message": (
                        "Your account is not approved "
                        "for attendance."
                    )
                },
                status=status.HTTP_403_FORBIDDEN,
            )

        qr_token = request.data.get(
            "qr_token"
        )

        latitude = request.data.get(
            "latitude"
        )

        longitude = request.data.get(
            "longitude"
        )

        access, qr_error = (
            self._verify_qr_token(
                qr_token
            )
        )

        if qr_error:
            return Response(
                {
                    "message": qr_error
                },
                status=status.HTTP_400_BAD_REQUEST,
            )

        subject = access.subject

        if not subject.class_relation_id:
            return Response(
                {
                    "message": (
                        "This attendance session "
                        "has no class assigned."
                    )
                },
                status=status.HTTP_400_BAD_REQUEST,
            )

        if (
            student.class_relation_id
            != subject.class_relation_id
        ):
            return Response(
                {
                    "message": (
                        "You are not a member of "
                        "this attendance class."
                    )
                },
                status=status.HTTP_403_FORBIDDEN,
            )

        # =====================================================
        # FIXED COLLEGE GEOFENCE
        # =====================================================

        inside_geofence, distance, location_error = (
            self._check_geofence(
                access,
                latitude,
                longitude,
            )
        )

        if not inside_geofence:
            return Response(
                {
                    "message": location_error,
                    "distance_meters": (
                        round(distance, 2)
                        if distance is not None
                        else None
                    ),
                    "allowed_radius_meters": (
                        self.GEOFENCE_RADIUS_METERS
                    ),
                },
                status=status.HTTP_403_FORBIDDEN,
            )

        existing = Attendance.objects.filter(
            student=student,
            subject=subject,
            date=access.date,
        ).first()

        if existing:
            return Response(
                {
                    "message": (
                        "Attendance has already been "
                        "marked for you for this subject "
                        "and date."
                    ),
                    "attendance": (
                        AttendanceSerializer(
                            existing
                        ).data
                    ),
                },
                status=status.HTTP_409_CONFLICT,
            )

        with transaction.atomic():

            attendance = (
                Attendance.objects.create(
                    student=student,
                    subject=subject,
                    date=access.date,
                    status="Present",
                )
            )

        total_students = (
            self._get_approved_students(
                subject
            ).count()
        )

        marked_students = (
            Attendance.objects
            .filter(
                subject=subject,
                date=access.date,
                student__in=(
                    self._get_approved_students(
                        subject
                    )
                ),
            )
            .count()
        )

        session_completed = (
            marked_students
            >= total_students
            and total_students > 0
        )

        if session_completed:

            access.completed_at = (
                timezone.now()
            )

            access.is_active = False

            access.save(
                update_fields=[
                    "completed_at",
                    "is_active",
                ]
            )

        return Response(
            {
                "message": (
                    "Attendance marked successfully."
                ),
                "attendance": (
                    AttendanceSerializer(
                        attendance
                    ).data
                ),
                "subject_name": subject.name,
                "subject_code": subject.code,
                "verified_at": timezone.now().isoformat(),
                "distance_meters": round(
                    distance,
                    2,
                ),
                "session_completed": (
                    session_completed
                ),
            },
            status=status.HTTP_201_CREATED,
        )

    # =========================================================
    # CR - SUBMIT ATTENDANCE
    # =========================================================

    @action(
        detail=False,
        methods=["post"],
        url_path=r"cr-access/(?P<token>[^/.]+)/submit",
        permission_classes=[IsAuthenticated],
    )
    def submit_cr_attendance(
        self,
        request,
        token=None,
    ):

        student, error = self._get_student(
            request
        )

        if error:
            return error

        try:
            access = (
                CRAttendanceAccess.objects
                .select_related(
                    "faculty",
                    "subject",
                    "subject__class_relation",
                    "cr_student",
                )
                .get(
                    token=token,
                    is_active=True,
                    access_type="CR",
                )
            )
        except CRAttendanceAccess.DoesNotExist:
            return Response(
                {
                    "message": (
                        "Invalid or inactive CR "
                        "attendance link."
                    )
                },
                status=status.HTTP_404_NOT_FOUND,
            )

        if (
            not access.cr_student_id
            or access.cr_student_id != student.id
        ):
            return Response(
                {
                    "message": (
                        "You are not authorized to "
                        "use this CR attendance access."
                    )
                },
                status=status.HTTP_403_FORBIDDEN,
            )

        now = timezone.now()

        if access.expires_at <= now:

            access.is_active = False

            access.save(
                update_fields=[
                    "is_active"
                ]
            )

            return Response(
                {
                    "message": (
                        "This CR attendance link has expired."
                    )
                },
                status=status.HTTP_410_GONE,
            )

        if access.completed_at:

            access.is_active = False

            access.save(
                update_fields=[
                    "is_active"
                ]
            )

            return Response(
                {
                    "message": (
                        "This attendance session "
                        "has already been completed."
                    )
                },
                status=status.HTTP_400_BAD_REQUEST,
            )

        if not access.opened_at:
            return Response(
                {
                    "message": (
                        "Attendance session has "
                        "not been opened."
                    )
                },
                status=status.HTTP_400_BAD_REQUEST,
            )

        if (
            not access.session_expires_at
            or access.session_expires_at <= now
        ):

            access.is_active = False

            access.save(
                update_fields=[
                    "is_active"
                ]
            )

            return Response(
                {
                    "message": (
                        "The attendance session has expired."
                    )
                },
                status=status.HTTP_410_GONE,
            )

        attendance_list = request.data.get(
            "attendance"
        )

        if (
            not isinstance(
                attendance_list,
                list,
            )
            or not attendance_list
        ):
            return Response(
                {
                    "message": (
                        "Attendance list is required."
                    )
                },
                status=status.HTTP_400_BAD_REQUEST,
            )

        students = list(
            self._get_approved_students(
                access.subject
            )
        )

        student_map = {
            student.id: student
            for student in students
        }

        allowed_statuses = {
            "Present",
            "Absent",
        }

        received_students = set()

        validated_attendance = []

        for item in attendance_list:

            if not isinstance(
                item,
                dict,
            ):
                return Response(
                    {
                        "message": (
                            "Invalid attendance data."
                        )
                    },
                    status=status.HTTP_400_BAD_REQUEST,
                )

            student_id = item.get(
                "student"
            )

            attendance_status = item.get(
                "status"
            )

            if (
                student_id is None
                or attendance_status is None
            ):
                return Response(
                    {
                        "message": (
                            "Each attendance record "
                            "requires student and status."
                        )
                    },
                    status=status.HTTP_400_BAD_REQUEST,
                )

            try:
                student_id = int(
                    student_id
                )
            except (
                TypeError,
                ValueError,
            ):
                return Response(
                    {
                        "message": (
                            "Invalid student ID."
                        )
                    },
                    status=status.HTTP_400_BAD_REQUEST,
                )

            if student_id in received_students:
                return Response(
                    {
                        "message": (
                            "Duplicate student found "
                            "in attendance."
                        )
                    },
                    status=status.HTTP_400_BAD_REQUEST,
                )

            if attendance_status not in allowed_statuses:
                return Response(
                    {
                        "message": (
                            "Attendance status must be "
                            "Present or Absent."
                        )
                    },
                    status=status.HTTP_400_BAD_REQUEST,
                )

            if student_id not in student_map:
                return Response(
                    {
                        "message": (
                            "Student is not eligible "
                            "for this attendance session."
                        )
                    },
                    status=status.HTTP_403_FORBIDDEN,
                )

            received_students.add(
                student_id
            )

            validated_attendance.append(
                {
                    "student": student_map[
                        student_id
                    ],
                    "status": attendance_status,
                }
            )

        expected_students = set(
            student_map.keys()
        )

        if received_students != expected_students:

            missing_students = (
                expected_students
                - received_students
            )

            return Response(
                {
                    "message": (
                        "Attendance must be submitted "
                        "for every approved student."
                    ),
                    "missing_students": list(
                        missing_students
                    ),
                },
                status=status.HTTP_400_BAD_REQUEST,
            )

        with transaction.atomic():

            for item in validated_attendance:

                Attendance.objects.update_or_create(
                    student=item["student"],
                    subject=access.subject,
                    date=access.date,
                    defaults={
                        "status": item["status"],
                    },
                )

            access.completed_at = now
            access.is_active = False

            access.save(
                update_fields=[
                    "completed_at",
                    "is_active",
                ]
            )

        return Response(
            {
                "message": (
                    "Attendance submitted successfully."
                ),
                "completed_at": access.completed_at,
            },
            status=status.HTTP_200_OK,
        )


class CollegeHolidayViewSet(viewsets.ModelViewSet):
    queryset = CollegeHoliday.objects.all().order_by("-date")
    serializer_class = CollegeHolidaySerializer
    permission_classes = [IsAuthenticated]

    def perform_create(self, serializer):
        serializer.save(created_by=self.request.user)

    def create(self, request, *args, **kwargs):
        if request.user.role != request.user.Role.ADMIN:
            return Response(
                {"message": "Only admins can add college holidays."},
                status=status.HTTP_403_FORBIDDEN,
            )
        return super().create(request, *args, **kwargs)

    def destroy(self, request, *args, **kwargs):
        if request.user.role != request.user.Role.ADMIN:
            return Response(
                {"message": "Only admins can delete college holidays."},
                status=status.HTTP_403_FORBIDDEN,
            )
        return super().destroy(request, *args, **kwargs)


class OffLectureViewSet(viewsets.ModelViewSet):
    queryset = OffLecture.objects.all().order_by("-date")
    serializer_class = OffLectureSerializer
    permission_classes = [IsAuthenticated]

    def get_queryset(self):
        user = self.request.user
        qs = OffLecture.objects.all().order_by("-date")
        if user.role == user.Role.FACULTY and hasattr(user, "faculty_profile"):
            qs = qs.filter(faculty=user.faculty_profile)
        subject_id = self.request.query_params.get("subject")
        if subject_id:
            qs = qs.filter(subject_id=subject_id)
        date_param = self.request.query_params.get("date")
        if date_param:
            qs = qs.filter(date=date_param)
        return qs

    def perform_create(self, serializer):
        faculty = getattr(self.request.user, "faculty_profile", None)
        serializer.save(faculty=faculty)
