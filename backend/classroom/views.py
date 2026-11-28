from django.db.models import Avg, Max, Min, Count, Q
from rest_framework import status, viewsets
from rest_framework.decorators import action, api_view
from rest_framework.response import Response
from django.shortcuts import get_object_or_404

from students.models import Student
from subjects.models import Subject
from .models import Lecture, LectureStudentActivity, SubjectRubric
from .serializers import (
    LectureSerializer,
    LectureStudentActivitySerializer,
    SubjectRubricSerializer,
)
from django.http import HttpResponse
from .facade import classroom_facade

from collections import defaultdict

try:
    from reportlab.lib import colors
    from reportlab.lib.styles import getSampleStyleSheet
    from reportlab.lib.units import inch
    from reportlab.platypus import (
        SimpleDocTemplate,
        Table,
        TableStyle,
        Paragraph,
        Spacer,
    )
    HAS_REPORTLAB = True
except ImportError:
    HAS_REPORTLAB = False


class LectureViewSet(viewsets.ModelViewSet):
    queryset = Lecture.objects.all()
    serializer_class = LectureSerializer

    @action(detail=False, methods=["post"])
    def start_lecture(self, request):

        data = request.data.copy() if hasattr(request.data, "copy") else dict(request.data)

        # Faculty security enforcement
        if request.user.is_authenticated and request.user.role == "FACULTY" and hasattr(request.user, "faculty_profile"):
            fp = request.user.faculty_profile
            data["faculty"] = fp.id
            if not fp.subjects.filter(id=data.get("subject")).exists():
                return Response(
                    {"message": "Unauthorized: You can only start lectures for your assigned subjects."},
                    status=status.HTTP_403_FORBIDDEN,
                )

        # Close any previously running lecture for this faculty/subject
        Lecture.objects.filter(
            faculty_id=data["faculty"],
            status="Running"
        ).update(
            status="Completed"
        )

        subject = None
        if data.get("subject"):
            subject = (
                Subject.objects
                .filter(id=data["subject"])
                .select_related("class_relation", "class_relation__department")
                .first()
            )

        lecture_year = data.get("year")
        lecture_division = data.get("division") or "A"
        lecture_department = data.get("department")

        if subject and subject.class_relation:
            cls = subject.class_relation
            if cls.year:
                lecture_year = cls.year
            if cls.division:
                lecture_division = cls.division
            if cls.department and not lecture_department:
                lecture_department = cls.department.name

        if not lecture_department:
            lecture_department = subject.department if subject else "General"

        lecture = Lecture.objects.create(
            subject_id=subject.id if subject else data["subject"],
            faculty_id=data["faculty"],
            topic=data.get("topic") or (f"{subject.name} - Lecture" if subject else "Classroom Lecture"),
            department=lecture_department,
            year=lecture_year or "FY",
            division=lecture_division,
            status="Running",
        )

        students_qs = Student.objects.filter(status="Active")
        if subject and subject.class_relation_id:
            # All active students enrolled in this subject's class OR matching dept/year/division
            q_filter = Q(class_relation_id=subject.class_relation_id)
            if lecture_department and lecture_year:
                q_filter |= (
                    (Q(department=lecture_department) | Q(department_relation__name=lecture_department))
                    & Q(year=lecture_year)
                    & (Q(division=lecture_division) | Q(division=""))
                )
            students = students_qs.filter(q_filter).distinct()
        else:
            students = students_qs.filter(
                (Q(department=lecture_department) | Q(department_relation__name=lecture_department)),
                year=lecture_year,
                division=lecture_division,
            )

        activities = []

        for student in students:
            activities.append(
                LectureStudentActivity(
                    lecture=lecture,
                    student=student,
                )
            )

        LectureStudentActivity.objects.bulk_create(activities)

        return Response(
            {
                "message": "Lecture started successfully",
                "lecture_id": lecture.id,
                "students_loaded": len(activities),
            },
            status=status.HTTP_201_CREATED,
        )

    @action(detail=False, methods=["get"], url_path="active")
    def active(self, request):
        queryset = self.get_queryset().filter(status="Running")

        user = request.user
        if user.is_authenticated and user.role == "STUDENT" and hasattr(user, "student_profile"):
            sp = user.student_profile
            matching = queryset.filter(
                Q(subject__class_relation_id=sp.class_relation_id) |
                (
                    (Q(department=sp.department) | Q(department=sp.department_relation.name if sp.department_relation else sp.department))
                    & Q(year=sp.year)
                    & Q(division=sp.division)
                )
            ).order_by("-start_time").first()

            if matching:
                serializer = self.get_serializer(matching)
                return Response(serializer.data)
            return Response(
                {"detail": "No active lecture for your class and division."},
                status=status.HTTP_404_NOT_FOUND,
            )

        if user.is_authenticated and user.role == "FACULTY" and hasattr(user, "faculty_profile"):
            fp = user.faculty_profile
            matching = queryset.filter(faculty=fp).order_by("-start_time").first()
            if matching:
                serializer = self.get_serializer(matching)
                return Response(serializer.data)
            return Response(
                {"detail": "No active lecture running for your subjects."},
                status=status.HTTP_404_NOT_FOUND,
            )

        lecture = queryset.order_by("-start_time").first()

        if not lecture:
            return Response(
                {"detail": "No active lecture"},
                status=status.HTTP_404_NOT_FOUND,
            )

        serializer = self.get_serializer(lecture)
        return Response(serializer.data)


class LectureStudentActivityViewSet(viewsets.ModelViewSet):
    serializer_class = LectureStudentActivitySerializer

    def get_queryset(self):
        queryset = (
            LectureStudentActivity.objects
            .select_related("student", "lecture", "lecture__subject", "lecture__faculty")
            .order_by("-lecture__start_time", "-id")
        )

        lecture = self.request.query_params.get("lecture")
        if lecture:
            queryset = queryset.filter(lecture_id=lecture)

        student = self.request.query_params.get("student")
        if student:
            queryset = queryset.filter(student_id=student)
        elif (
            self.request.user.is_authenticated
            and self.request.user.role == "STUDENT"
        ):
            from django.db.models import Q
            if hasattr(self.request.user, "student_profile") and self.request.user.student_profile:
                if self.action == "list":
                    queryset = queryset.filter(student=self.request.user.student_profile)
            else:
                if self.action == "list":
                    queryset = queryset.filter(Q(student__user=self.request.user) | Q(student__roll_no=self.request.user.username))

        return queryset

    def perform_update(self, serializer):
        score = self.request.data.get("participation_score")
        instance = serializer.save()
        if score is not None:
            try:
                LectureStudentActivity.objects.filter(pk=instance.pk).update(participation_score=int(score))
                instance.refresh_from_db()
            except (ValueError, TypeError):
                pass
        elif instance.custom_scores and isinstance(instance.custom_scores, dict):
            calc_score = 0
            for v in instance.custom_scores.values():
                try:
                    calc_score += int(v)
                except (ValueError, TypeError):
                    pass
            LectureStudentActivity.objects.filter(pk=instance.pk).update(participation_score=calc_score)
            instance.refresh_from_db()

    @action(detail=False, methods=["get", "post"], url_path="rubric")
    def rubric(self, request):
        subject_id = request.query_params.get("subject_id") or request.data.get("subject_id") or request.data.get("subject")
        if not subject_id:
            return Response({"error": "subject_id is required"}, status=status.HTTP_400_BAD_REQUEST)

        if request.method == "POST":
            data = request.data.copy()
            data["subject"] = subject_id
            rubric, _ = SubjectRubric.objects.get_or_create(subject_id=subject_id)
            serializer = SubjectRubricSerializer(rubric, data=data, partial=True)
            if serializer.is_valid():
                serializer.save()
                return Response(serializer.data, status=status.HTTP_200_OK)
            return Response(serializer.errors, status=status.HTTP_400_BAD_REQUEST)

        # GET request
        rubric = SubjectRubric.objects.filter(subject_id=subject_id).first()
        if not rubric:
            from subjects.models import Subject
            subj = Subject.objects.filter(id=subject_id).first()
            sname = (subj.name if subj else "").lower()
            scode = (subj.code if subj else "").lower()
            is_theory = any(k in sname or k in scode for k in ["theory", "math", "mgmt", "management", "english", "humanities", "comm"])
            is_lab = any(k in sname or k in scode for k in ["lab", "practical"])

            if is_theory:
                rubric = SubjectRubric.objects.create(
                    subject_id=subject_id,
                    subject_type="theory",
                    attendance_weight=10,
                    oral_weight=30,
                    written_weight=35,
                    coding_weight=0,
                    homework_weight=15,
                    soft_skills_weight=10,
                    show_coding=False,
                    show_oral=True,
                    show_written=True,
                    show_homework=True,
                    show_soft_skills=True,
                )
            elif is_lab:
                rubric = SubjectRubric.objects.create(
                    subject_id=subject_id,
                    subject_type="lab",
                    attendance_weight=10,
                    oral_weight=20,
                    written_weight=15,
                    coding_weight=40,
                    homework_weight=15,
                    soft_skills_weight=0,
                    show_coding=True,
                    show_oral=True,
                    show_written=True,
                    show_homework=True,
                    show_soft_skills=False,
                )
            else:
                rubric = SubjectRubric.objects.create(
                    subject_id=subject_id,
                    subject_type="coding",
                    attendance_weight=10,
                    oral_weight=20,
                    written_weight=20,
                    coding_weight=25,
                    homework_weight=15,
                    soft_skills_weight=10,
                    show_coding=True,
                    show_oral=True,
                    show_written=True,
                    show_homework=True,
                    show_soft_skills=True,
                )

        if not rubric.custom_criteria:
            criteria = []
            if rubric.attendance_weight > 0:
                criteria.append({"id": "attendance", "name": "Attendance", "max_marks": rubric.attendance_weight, "type": "check"})
            if rubric.show_oral and rubric.oral_weight > 0:
                criteria.append({"id": "oral_answer", "name": "Oral / Viva", "max_marks": rubric.oral_weight, "type": "check"})
            if rubric.show_written and rubric.written_weight > 0:
                criteria.append({"id": "written_answer", "name": "Written Work", "max_marks": rubric.written_weight, "type": "check"})
            if rubric.show_coding and rubric.coding_weight > 0:
                criteria.append({"id": "coding_answer", "name": "Coding Challenge", "max_marks": rubric.coding_weight, "type": "check"})
            if rubric.show_homework and rubric.homework_weight > 0:
                criteria.append({"id": "homework_completed", "name": "Homework / Assignment", "max_marks": rubric.homework_weight, "type": "check"})
            if rubric.show_soft_skills and rubric.soft_skills_weight > 0:
                criteria.append({"id": "soft_skills", "name": "Soft Skills & Behaviour", "max_marks": rubric.soft_skills_weight, "type": "rating"})
            rubric.custom_criteria = criteria
            rubric.save(update_fields=["custom_criteria"])

        serializer = SubjectRubricSerializer(rubric)
        return Response(serializer.data, status=status.HTTP_200_OK)


@api_view(["GET"])
def classroom_dashboard(request):

    activities = LectureStudentActivity.objects.filter(
        lecture__status="Running"
    )

    data = {
        "total_students": activities.count(),

        "present": activities.filter(
            attendance="Present"
        ).count(),

        "oral_answers": activities.filter(
            oral_answer=True
        ).count(),

        "written_answers": activities.filter(
            written_answer=True
        ).count(),

        "coding_answers": activities.filter(
            coding_answer=True
        ).count(),

        "homework_completed": activities.filter(
            homework_completed=True
        ).count(),

        "average_score": round(
            activities.aggregate(
                Avg("participation_score")
            )["participation_score__avg"] or 0,
            2,
        ),

        "active_students": activities.filter(
            participation_score__gte=60
        ).count(),
    }

    return Response(data)

@api_view(["GET"])
def attendance_analytics(request):

    activities = LectureStudentActivity.objects.select_related("student")

    total = activities.count()

    present = activities.filter(
        attendance="Present"
    ).count()

    absent = activities.filter(
        attendance="Absent"
    ).count()

    late = activities.filter(
        attendance="Late"
    ).count()

    attendance_percentage = (
        round((present / total) * 100, 2)
        if total > 0 else 0
    )

    departments = []

    department_names = Student.objects.values_list(
        "department",
        flat=True
    ).distinct()

    for department in department_names:

        department_activities = activities.filter(
            student__department=department
        )

        total_students = department_activities.count()

        present_students = department_activities.filter(
            attendance="Present"
        ).count()

        percentage = (
            round((present_students / total_students) * 100, 2)
            if total_students > 0 else 0
        )

        departments.append({
            "department": department,
            "total": total_students,
            "present": present_students,
            "percentage": percentage,
        })

   

    trend_counts = defaultdict(int)

    present_activities = LectureStudentActivity.objects.filter(
        attendance="Present"
    ).select_related("lecture")

    for activity in present_activities:
        trend_counts[str(activity.lecture.lecture_date)] += 1

    trend = []

    for date in sorted(trend_counts.keys()):
        trend.append({
            "date": date,
            "present": trend_counts[date],
        })

    return Response({
        "total": total,
        "present": present,
        "absent": absent,
        "late": late,
        "attendance_percentage": attendance_percentage,
        "departments": departments,
        "trend": trend,
    })

def download_pdf(request, pk):

    lecture = Lecture.objects.get(pk=pk)

    activities = LectureStudentActivity.objects.filter(
        lecture=lecture
    ).select_related("student")

    response = HttpResponse(content_type="application/pdf")

    response["Content-Disposition"] = (
        f'attachment; filename="Lecture_{lecture.id}.pdf"'
    )

    doc = SimpleDocTemplate(
        response,
        pagesize=(8.27 * inch, 11.69 * inch),
    )

    styles = getSampleStyleSheet()

    elements = []

    elements.append(
        Paragraph(
            "<b><font size=18>Student Monitoring System</font></b>",
            styles["Title"],
        )
    )

    elements.append(
        Paragraph(
            f"<b>Lecture Topic:</b> {lecture.topic}",
            styles["Normal"],
        )
    )

    elements.append(
        Paragraph(
            f"<b>Subject:</b> {lecture.subject.name}",
            styles["Normal"],
        )
    )

    elements.append(
        Paragraph(
            f"<b>Faculty:</b> {lecture.faculty.name}",
            styles["Normal"],
        )
    )

    elements.append(
        Paragraph(
            f"<b>Department:</b> {lecture.department}",
            styles["Normal"],
        )
    )

    elements.append(
        Paragraph(
            f"<b>Year:</b> {lecture.year}",
            styles["Normal"],
        )
    )

    elements.append(
        Paragraph(
            f"<b>Division:</b> {lecture.division}",
            styles["Normal"],
        )
    )

    elements.append(
        Paragraph(
            f"<b>Date:</b> {lecture.lecture_date}",
            styles["Normal"],
        )
    )

    elements.append(Spacer(1, 20))

    data = [
        [
            "Roll No",
            "Student",
            "Attendance",
            "Oral",
            "Written",
            "Coding",
            "Homework",
            "Score",
        ]
    ]

    for activity in activities:

        data.append(
            [
                activity.student.roll_no,
                activity.student.name,
                activity.attendance,
                "Yes" if activity.oral_answer else "No",
                "Yes" if activity.written_answer else "No",
                "Yes" if activity.coding_answer else "No",
                "Yes" if activity.homework_completed else "No",
                activity.participation_score,
            ]
        )

    table = Table(data)

    table.setStyle(
        TableStyle(
            [
                ("BACKGROUND", (0, 0), (-1, 0), colors.blue),
                ("TEXTCOLOR", (0, 0), (-1, 0), colors.white),
                ("GRID", (0, 0), (-1, -1), 1, colors.black),
                ("FONTNAME", (0, 0), (-1, 0), "Helvetica-Bold"),
                ("ALIGN", (0, 0), (-1, -1), "CENTER"),
                ("BOTTOMPADDING", (0, 0), (-1, 0), 8),
            ]
        )
    )

    elements.append(table)

    doc.build(elements)

    return response

@api_view(["GET"])
def performance_dashboard(request):

    activities = LectureStudentActivity.objects.select_related(
        "student"
    )

    top_students = (
        activities.order_by("-participation_score")[:5]
    )

    weak_students = (
        activities.order_by("participation_score")[:5]
    )

    average_score = (
        activities.aggregate(
            Avg("participation_score")
        )["participation_score__avg"] or 0
    )

    return Response(
        {
            "average_score": round(average_score, 2),

            "total_students": activities.count(),

            "highest_score":
                activities.order_by(
                    "-participation_score"
                ).first().participation_score
                if activities.exists()
                else 0,

            "lowest_score":
                activities.order_by(
                    "participation_score"
                ).first().participation_score
                if activities.exists()
                else 0,

            "top_students": [
                {
                    "name": item.student.name,
                    "roll_no": item.student.roll_no,
                    "score": item.participation_score,
                }
                for item in top_students
            ],

            "weak_students": [
                {
                    "name": item.student.name,
                    "roll_no": item.student.roll_no,
                    "score": item.participation_score,
                }
                for item in weak_students
            ],
        }
    )

def build_student_report_dict(student):
    activities = LectureStudentActivity.objects.filter(
        student=student
    ).select_related("lecture__subject")

    total = activities.count()
    present = activities.filter(attendance="Present").count()
    attendance_percentage = (
        round((present / total) * 100, 1)
        if total > 0 else 0
    )

    average_score = (
        activities.aggregate(
            Avg("participation_score")
        )["participation_score__avg"] or 0
    )

    # Subject-wise breakdown
    subject_map = defaultdict(lambda: {
        "subject_name": "",
        "subject_code": "",
        "total": 0,
        "present": 0,
        "scores": [],
        "oral": 0,
        "written": 0,
        "coding": 0,
        "homework": 0,
    })

    for act in activities:
        subj = getattr(act.lecture, "subject", None)
        s_id = subj.id if subj else "general"
        entry = subject_map[s_id]
        if subj:
            entry["subject_name"] = subj.name
            entry["subject_code"] = subj.code
        else:
            entry["subject_name"] = act.lecture.topic or "General Lecture"
            entry["subject_code"] = "GEN"

        entry["total"] += 1
        if act.attendance == "Present":
            entry["present"] += 1
        if act.participation_score is not None:
            entry["scores"].append(act.participation_score)
        if act.oral_answer:
            entry["oral"] += 1
        if act.written_answer:
            entry["written"] += 1
        if act.coding_answer:
            entry["coding"] += 1
        if act.homework_completed:
            entry["homework"] += 1

    subject_breakdown = []
    for s_id, s_data in subject_map.items():
        sub_total = s_data["total"]
        sub_pres = s_data["present"]
        sub_att = round((sub_pres / sub_total) * 100, 1) if sub_total > 0 else 0
        avg_sc = (
            round(sum(s_data["scores"]) / len(s_data["scores"]), 1)
            if s_data["scores"] else 0
        )
        subject_breakdown.append({
            "subject_id": s_id,
            "subject_name": s_data["subject_name"],
            "subject_code": s_data["subject_code"],
            "total_lectures": sub_total,
            "attended_lectures": sub_pres,
            "attendance_percentage": sub_att,
            "average_score": avg_sc,
            "oral_answers": s_data["oral"],
            "written_answers": s_data["written"],
            "coding_answers": s_data["coding"],
            "homework_completed": s_data["homework"],
            "status": "NORMAL" if sub_att >= 75 else "WARNING",
        })

    return {
        "student": {
            "id": student.id,
            "name": student.name,
            "roll_no": student.roll_no,
            "department": student.department,
            "year": student.year,
            "division": student.division,
            "email": student.email,
            "phone": student.phone,
            "status": student.status,
            "approval_status": student.approval_status,
        },
        "attendance_percentage": attendance_percentage,
        "total_lectures": total,
        "attended_lectures": present,
        "attendance_status": "NORMAL" if attendance_percentage >= 75 else "WARNING",
        "oral_answers": activities.filter(oral_answer=True).count(),
        "written_answers": activities.filter(written_answer=True).count(),
        "coding_answers": activities.filter(coding_answer=True).count(),
        "homework_completed": activities.filter(homework_completed=True).count(),
        "average_score": round(average_score, 1),
        "subject_breakdown": subject_breakdown,
    }

@api_view(["GET"])
def my_student_report(request):
    user = request.user
    if not user.is_authenticated:
        return Response({"detail": "Authentication required"}, status=401)

    if user.role != "STUDENT":
        return Response({"detail": "Only students can view their personal report."}, status=403)

    student = None
    if hasattr(user, "student_profile"):
        student = user.student_profile
    else:
        student = Student.objects.filter(email=user.email).first() or Student.objects.filter(roll_no=user.username).first()

    if not student:
        return Response({"detail": "Student profile not found."}, status=404)

    return Response(build_student_report_dict(student))

@api_view(["GET"])
def student_report(request, student_id):
    student = get_object_or_404(
        Student,
        pk=student_id,
    )

    if request.user.is_authenticated and request.user.role == "STUDENT":
        is_owner = (
            (hasattr(request.user, "student_profile") and request.user.student_profile.id == student.id)
            or request.user.email == student.email
            or request.user.username == student.roll_no
        )
        if not is_owner:
            return Response(
                {"detail": "Access denied: You can only view your own report."},
                status=403,
            )

    return Response(build_student_report_dict(student))

@api_view(["GET"])
def faculty_subject_reports(request):
    user = request.user
    if not user.is_authenticated:
        return Response({"detail": "Authentication required"}, status=401)

    from subjects.models import Subject
    from faculty.models import Faculty

    faculty = None
    if hasattr(user, "faculty_profile"):
        faculty = user.faculty_profile
    else:
        faculty = Faculty.objects.filter(user=user).first() or Faculty.objects.filter(email=user.email).first()

    if faculty:
        my_subjects = Subject.objects.filter(faculty=faculty)
    elif user.role == "ADMIN":
        my_subjects = Subject.objects.all()
    else:
        return Response({"detail": "Only faculty and administrators can view subject reports."}, status=403)

    subject_id = request.GET.get("subject_id")
    selected_subject = None
    if subject_id and str(subject_id).strip().lower() not in ("undefined", "null", "all", "", "none"):
        try:
            sub_id_int = int(subject_id)
            selected_subject = my_subjects.filter(id=sub_id_int).first()
        except (ValueError, TypeError):
            selected_subject = my_subjects.filter(
                Q(name__iexact=str(subject_id).strip()) | Q(code__iexact=str(subject_id).strip())
            ).first()
    if not selected_subject and my_subjects.exists():
        selected_subject = my_subjects.first()

    if not selected_subject:
        return Response({
            "assigned_subjects": [],
            "selected_subject": None,
            "students": [],
            "summary": {
                "total_students": 0,
                "avg_attendance": 0,
                "at_risk_count": 0,
                "total_lectures": 0,
            }
        })

    subject_lectures = Lecture.objects.filter(subject=selected_subject)
    total_lectures = subject_lectures.count()

    students = Student.objects.filter(
        department=selected_subject.department,
        status="Active",
    )

    student_reports = []
    total_att_sum = 0
    at_risk_count = 0

    for std in students:
        std_acts = LectureStudentActivity.objects.filter(
            lecture__subject=selected_subject,
            student=std,
        )
        std_lectures_count = std_acts.count()
        present_count = std_acts.filter(attendance="Present").count()
        att_pct = (
            round((present_count / std_lectures_count) * 100, 1)
            if std_lectures_count > 0 else (
                round((present_count / total_lectures) * 100, 1)
                if total_lectures > 0 else 0
            )
        )
        avg_sc = (
            std_acts.aggregate(Avg("participation_score"))["participation_score__avg"] or 0
        )

        is_risk = att_pct < 75
        if is_risk:
            at_risk_count += 1
        total_att_sum += att_pct

        student_reports.append({
            "id": std.id,
            "name": std.name,
            "roll_no": std.roll_no,
            "department": std.department,
            "year": std.year,
            "division": std.division,
            "attended_lectures": present_count,
            "total_lectures": std_lectures_count or total_lectures,
            "attendance_percentage": att_pct,
            "is_at_risk": is_risk,
            "average_score": round(avg_sc, 1),
            "oral_answers": std_acts.filter(oral_answer=True).count(),
            "written_answers": std_acts.filter(written_answer=True).count(),
            "coding_answers": std_acts.filter(coding_answer=True).count(),
            "homework_completed": std_acts.filter(homework_completed=True).count(),
        })

    student_reports.sort(key=lambda s: (not s["is_at_risk"], s["roll_no"]))
    avg_subject_att = (
        round(total_att_sum / len(student_reports), 1)
        if student_reports else 0
    )

    return Response({
        "assigned_subjects": [
            {
                "id": s.id,
                "name": s.name,
                "code": s.code,
                "department": s.department,
                "semester": s.semester,
            }
            for s in my_subjects
        ],
        "selected_subject": {
            "id": selected_subject.id,
            "name": selected_subject.name,
            "code": selected_subject.code,
            "department": selected_subject.department,
            "semester": selected_subject.semester,
        },
        "summary": {
            "total_students": len(student_reports),
            "avg_attendance": avg_subject_att,
            "at_risk_count": at_risk_count,
            "total_lectures": total_lectures,
        },
        "students": student_reports,
    })

@api_view(["GET"])
def student_report_pdf(request, student_id):

    student = get_object_or_404(
        Student,
        pk=student_id,
    )

    activities = LectureStudentActivity.objects.filter(
        student=student
    ).select_related("lecture")

    response = HttpResponse(
        content_type="application/pdf"
    )

    response["Content-Disposition"] = (
        f'attachment; filename="Student_{student.roll_no}.pdf"'
    )

    doc = SimpleDocTemplate(response)

    styles = getSampleStyleSheet()

    elements = []

    elements.append(
        Paragraph(
            "<b><font size=18>Student Performance Report</font></b>",
            styles["Title"],
        )
    )

    elements.append(
        Paragraph(f"<b>Name:</b> {student.name}", styles["Normal"])
    )

    elements.append(
        Paragraph(f"<b>Roll No:</b> {student.roll_no}", styles["Normal"])
    )

    elements.append(
        Paragraph(f"<b>Department:</b> {student.department}", styles["Normal"])
    )

    elements.append(
        Paragraph(f"<b>Year:</b> {student.year}", styles["Normal"])
    )

    elements.append(
        Spacer(1, 20)
    )

    table_data = [[
        "Lecture",
        "Attendance",
        "Score",
    ]]

    for activity in activities:

        table_data.append([
            activity.lecture.topic,
            activity.attendance,
            activity.participation_score,
        ])

    table = Table(table_data)

    table.setStyle(
        TableStyle([
            ("BACKGROUND", (0,0), (-1,0), colors.blue),
            ("TEXTCOLOR", (0,0), (-1,0), colors.white),
            ("GRID", (0,0), (-1,-1), 1, colors.black),
            ("ALIGN", (0,0), (-1,-1), "CENTER"),
            ("FONTNAME", (0,0), (-1,0), "Helvetica-Bold"),
        ])
    )

    elements.append(table)

    doc.build(elements)

    return response

@api_view(["GET"])
def my_performance_dashboard(request):
    user = request.user
    if not user.is_authenticated:
        return Response({"detail": "Authentication required"}, status=401)
    if user.role != "STUDENT":
        return Response({"detail": "Only students can view personal performance."}, status=403)

    student = None
    if hasattr(user, "student_profile"):
        student = user.student_profile
    else:
        student = Student.objects.filter(email=user.email).first() or Student.objects.filter(roll_no=user.username).first()

    if not student:
        return Response({"detail": "Student profile not found."}, status=404)

    activities = LectureStudentActivity.objects.filter(
        student=student
    ).select_related("lecture__subject", "lecture__faculty")

    total_evaluations = activities.count()
    attended_count = activities.filter(attendance="Present").count()
    avg_score = activities.aggregate(Avg("participation_score"))["participation_score__avg"] or 0
    avg_score = round(avg_score, 1)

    oral_count = activities.filter(oral_answer=True).count()
    written_count = activities.filter(written_answer=True).count()
    coding_count = activities.filter(coding_answer=True).count()
    homework_count = activities.filter(homework_completed=True).count()

    highest_score = activities.aggregate(Max("participation_score"))["participation_score__max"] or 0
    lowest_score = activities.aggregate(Min("participation_score"))["participation_score__min"] or 0

    cohort_activities = LectureStudentActivity.objects.filter(
        student__department=student.department,
        student__year=student.year
    )
    cohort_avg = cohort_activities.aggregate(Avg("participation_score"))["participation_score__avg"] or 0
    cohort_avg = round(cohort_avg, 1)

    subj_map = defaultdict(lambda: {
        "id": None,
        "name": "",
        "code": "",
        "total": 0,
        "attended": 0,
        "scores": [],
        "oral": 0,
        "written": 0,
        "coding": 0,
        "homework": 0,
    })

    for act in activities:
        subj = getattr(act.lecture, "subject", None)
        s_id = subj.id if subj else "gen"
        entry = subj_map[s_id]
        if subj:
            entry["id"] = subj.id
            entry["name"] = subj.name
            entry["code"] = subj.code
        else:
            entry["id"] = None
            entry["name"] = act.lecture.topic or "General"
            entry["code"] = "GEN"

        entry["total"] += 1
        if act.attendance == "Present":
            entry["attended"] += 1
        if act.participation_score is not None:
            entry["scores"].append(act.participation_score)
        if act.oral_answer:
            entry["oral"] += 1
        if act.written_answer:
            entry["written"] += 1
        if act.coding_answer:
            entry["coding"] += 1
        if act.homework_completed:
            entry["homework"] += 1

    subject_breakdown = []
    for s_id, s_data in subj_map.items():
        sub_scores = s_data["scores"]
        sub_avg = round(sum(sub_scores) / len(sub_scores), 1) if sub_scores else 0
        
        if s_data["id"]:
            s_cohort_avg = LectureStudentActivity.objects.filter(
                lecture__subject_id=s_data["id"]
            ).aggregate(Avg("participation_score"))["participation_score__avg"] or 0
            s_cohort_avg = round(s_cohort_avg, 1)
        else:
            s_cohort_avg = cohort_avg

        if sub_avg >= 85:
            grade_band = "A+"
        elif sub_avg >= 75:
            grade_band = "A"
        elif sub_avg >= 60:
            grade_band = "B"
        elif sub_avg >= 50:
            grade_band = "C"
        else:
            grade_band = "Needs Work"

        subject_breakdown.append({
            "subject_id": s_data["id"],
            "subject_name": s_data["name"],
            "subject_code": s_data["code"],
            "total_lectures": s_data["total"],
            "attended_lectures": s_data["attended"],
            "average_score": sub_avg,
            "cohort_average": s_cohort_avg,
            "grade_band": grade_band,
            "oral_answers": s_data["oral"],
            "written_answers": s_data["written"],
            "coding_answers": s_data["coding"],
            "homework_completed": s_data["homework"],
        })

    recent_activities = []
    for act in activities.order_by("-lecture__start_time")[:10]:
        recent_activities.append({
            "id": act.id,
            "topic": act.lecture.topic,
            "subject": act.lecture.subject.name if getattr(act.lecture, "subject", None) else "General",
            "date": str(act.lecture.lecture_date),
            "attendance": act.attendance,
            "score": act.participation_score,
            "oral_answer": act.oral_answer,
            "written_answer": act.written_answer,
            "coding_answer": act.coding_answer,
            "homework_completed": act.homework_completed,
            "remarks": act.remarks or "",
        })

    insights = []
    if total_evaluations > 0:
        coding_pct = round((coding_count / total_evaluations) * 100)
        homework_pct = round((homework_count / total_evaluations) * 100)
        oral_pct = round((oral_count / total_evaluations) * 100)
        
        if coding_pct >= 70:
            insights.append({"type": "strength", "title": "Strong Coding Proficiency", "desc": f"Completed coding solutions in {coding_pct}% of evaluated sessions."})
        elif coding_pct < 40:
            insights.append({"type": "improvement", "title": "Increase Coding Lab Submissions", "desc": "Submitting coding exercises during lab sessions will quickly lift your overall grade."})

        if homework_pct >= 80:
            insights.append({"type": "strength", "title": "Consistent Homework Delivery", "desc": f"Completed homework assignments in {homework_pct}% of your lectures."})
        elif homework_pct < 50:
            insights.append({"type": "improvement", "title": "Prioritize Homework Deadlines", "desc": "Timely homework submissions can boost your score by up to 25 points per module."})

        if oral_pct < 40:
            insights.append({"type": "tip", "title": "Engage More in Oral Discussions", "desc": "Active classroom discussion participation provides steady participation credits."})
    else:
        insights.append({"type": "info", "title": "New Academic Journey", "desc": "Participate actively in upcoming lecture sessions to populate your performance metrics."})

    return Response({
        "student": {
            "id": student.id,
            "name": student.name,
            "roll_no": student.roll_no,
            "department": student.department,
            "year": student.year,
            "division": student.division,
        },
        "metrics": {
            "average_score": avg_score,
            "cohort_average": cohort_avg,
            "total_evaluations": total_evaluations,
            "attended_count": attended_count,
            "oral_count": oral_count,
            "written_count": written_count,
            "coding_count": coding_count,
            "homework_count": homework_count,
            "highest_score": highest_score,
            "lowest_score": lowest_score,
            "gpa_estimate": round(avg_score / 10, 2) if avg_score <= 100 else 10.0,
        },
        "subject_breakdown": subject_breakdown,
        "recent_activities": recent_activities,
        "insights": insights,
    })


@api_view(["GET"])
def faculty_performance_dashboard(request):
    user = request.user
    if not user.is_authenticated:
        return Response({"detail": "Authentication required"}, status=401)

    from subjects.models import Subject
    from faculty.models import Faculty

    faculty = None
    if hasattr(user, "faculty_profile"):
        faculty = user.faculty_profile
    else:
        faculty = Faculty.objects.filter(user=user).first() or Faculty.objects.filter(email=user.email).first()

    if faculty:
        my_subjects = Subject.objects.filter(faculty=faculty)
    elif user.role == "ADMIN":
        my_subjects = Subject.objects.all()
    else:
        return Response({"detail": "Only faculty and administrators can view faculty performance."}, status=403)

    subject_id = request.GET.get("subject_id")
    selected_subject = None
    if subject_id and str(subject_id).strip().lower() not in ("undefined", "null", "all", "", "none"):
        try:
            sub_id_int = int(subject_id)
            selected_subject = my_subjects.filter(id=sub_id_int).first()
        except (ValueError, TypeError):
            selected_subject = my_subjects.filter(
                Q(name__iexact=str(subject_id).strip()) | Q(code__iexact=str(subject_id).strip())
            ).first()
    if not selected_subject and my_subjects.exists():
        selected_subject = my_subjects.first()

    if not selected_subject:
        return Response({
            "assigned_subjects": [],
            "selected_subject": None,
            "summary": {
                "enrolled_count": 0,
                "total_lectures": 0,
                "average_score": 0,
                "highest_score": 0,
                "lowest_score": 0,
                "homework_rate": 0,
                "coding_rate": 0,
                "oral_rate": 0,
            },
            "grade_distribution": {"A": 0, "B": 0, "C": 0, "NeedsAttention": 0},
            "top_performers": [],
            "weak_students": [],
            "all_students": [],
        })

    subject_lectures = Lecture.objects.filter(subject=selected_subject)
    total_lectures = subject_lectures.count()

    activities = LectureStudentActivity.objects.filter(
        lecture__subject=selected_subject
    ).select_related("student")

    total_evals = activities.count()
    avg_score = activities.aggregate(Avg("participation_score"))["participation_score__avg"] or 0
    avg_score = round(avg_score, 1)

    highest_score = activities.aggregate(Max("participation_score"))["participation_score__max"] or 0
    lowest_score = activities.aggregate(Min("participation_score"))["participation_score__min"] or 0

    hw_completed = activities.filter(homework_completed=True).count()
    cd_completed = activities.filter(coding_answer=True).count()
    oral_completed = activities.filter(oral_answer=True).count()

    hw_rate = round((hw_completed / total_evals) * 100, 1) if total_evals > 0 else 0
    cd_rate = round((cd_completed / total_evals) * 100, 1) if total_evals > 0 else 0
    oral_rate = round((oral_completed / total_evals) * 100, 1) if total_evals > 0 else 0

    students = Student.objects.filter(
        department=selected_subject.department,
        status="Active",
    )

    student_roster = []
    grade_counts = {"A": 0, "B": 0, "C": 0, "NeedsAttention": 0}

    for std in students:
        std_acts = activities.filter(student=std)
        std_count = std_acts.count()
        present_count = std_acts.filter(attendance="Present").count()
        att_pct = (
            round((present_count / std_count) * 100, 1)
            if std_count > 0 else (
                round((present_count / total_lectures) * 100, 1)
                if total_lectures > 0 else 0
            )
        )
        std_avg = std_acts.aggregate(Avg("participation_score"))["participation_score__avg"] or 0
        std_avg = round(std_avg, 1)

        std_hw = std_acts.filter(homework_completed=True).count()
        std_cd = std_acts.filter(coding_answer=True).count()
        std_oral = std_acts.filter(oral_answer=True).count()
        std_written = std_acts.filter(written_answer=True).count()

        if std_avg >= 85:
            grade = "A"
            grade_counts["A"] += 1
        elif std_avg >= 70:
            grade = "B"
            grade_counts["B"] += 1
        elif std_avg >= 50:
            grade = "C"
            grade_counts["C"] += 1
        else:
            grade = "Needs Attention"
            grade_counts["NeedsAttention"] += 1

        is_weak = std_avg < 50 or (total_lectures > 0 and att_pct < 75)

        student_roster.append({
            "id": std.id,
            "name": std.name,
            "roll_no": std.roll_no,
            "year": std.year,
            "division": std.division,
            "average_score": std_avg,
            "attendance_percentage": att_pct,
            "attended_lectures": present_count,
            "total_evaluated": std_count,
            "homework_completed": std_hw,
            "coding_answers": std_cd,
            "oral_answers": std_oral,
            "written_answers": std_written,
            "grade": grade,
            "is_weak": is_weak,
            "risk_factors": (
                (["Low Score (<50%)"] if std_avg < 50 else []) +
                (["Low Attendance (<75%)"] if att_pct < 75 and total_lectures > 0 else []) +
                (["Incomplete Homework"] if std_count > 0 and std_hw < (std_count // 2) else [])
            ),
        })

    student_roster.sort(key=lambda s: s["average_score"], reverse=True)
    top_performers = [s for s in student_roster if s["total_evaluated"] > 0][:5]
    weak_students = [s for s in student_roster if s["is_weak"]]
    weak_students.sort(key=lambda s: (s["average_score"], s["attendance_percentage"]))

    return Response({
        "assigned_subjects": [
            {
                "id": s.id,
                "name": s.name,
                "code": s.code,
                "department": s.department,
                "semester": s.semester,
            }
            for s in my_subjects
        ],
        "selected_subject": {
            "id": selected_subject.id,
            "name": selected_subject.name,
            "code": selected_subject.code,
            "department": selected_subject.department,
            "semester": selected_subject.semester,
        },
        "summary": {
            "enrolled_count": len(student_roster),
            "total_lectures": total_lectures,
            "average_score": avg_score,
            "highest_score": highest_score,
            "lowest_score": lowest_score,
            "homework_rate": hw_rate,
            "coding_rate": cd_rate,
            "oral_rate": oral_rate,
        },
        "grade_distribution": grade_counts,
        "top_performers": top_performers,
        "weak_students": weak_students,
        "all_students": student_roster,
    })
