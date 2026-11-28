from django.utils import timezone
from rest_framework import viewsets, status
from rest_framework.decorators import action
from rest_framework.permissions import AllowAny, IsAuthenticated
from rest_framework.response import Response

from .models import Class, Semester, AcademicYear, Division
from .serializers import ClassSerializer, SemesterSerializer, AcademicYearSerializer, DivisionSerializer
from departments.models import Department


class ClassViewSet(viewsets.ModelViewSet):

    queryset = Class.objects.all().select_related("department").order_by("department__name", "year", "division")
    serializer_class = ClassSerializer

    def get_permissions(self):
        if self.action in ["list", "retrieve"]:
            return [AllowAny()]
        return [IsAuthenticated()]


class SemesterViewSet(viewsets.ModelViewSet):
    """
    CRUD ViewSet for Academic Semesters with Start Date, End Date, and Active progression status.
    """
    queryset = Semester.objects.all().select_related("department").order_by("department__name", "year", "semester_number")
    serializer_class = SemesterSerializer

    def get_permissions(self):
        if self.action in ["list", "retrieve", "active_schedule"]:
            return [AllowAny()]
        return [IsAuthenticated()]

    @action(detail=False, methods=["get"], url_path="active-schedule")
    def active_schedule(self, request):
        """
        Returns active semester, dates, and progression state for every year and department.
        """
        today = timezone.now().date()
        dept_id = request.query_params.get("department_id") or request.query_params.get("department")

        qs = Semester.objects.all().select_related("department")
        if dept_id:
            if str(dept_id).isdigit():
                qs = qs.filter(department_id=int(dept_id))
            else:
                qs = qs.filter(department__code__iexact=str(dept_id))

        semesters = list(qs)
        schedule = []

        for sem in semesters:
            schedule.append({
                "id": sem.id,
                "department_id": sem.department_id,
                "department_code": sem.department.code if sem.department else "All",
                "department_name": sem.department.name if sem.department else "All Departments",
                "year": sem.year,
                "semester_number": sem.semester_number,
                "name": sem.name or f"Semester {sem.semester_number}",
                "academic_year": sem.academic_year,
                "start_date": sem.start_date,
                "end_date": sem.end_date,
                "is_active": sem.is_active,
                "dynamic_status": sem.dynamic_status,
                "is_running": sem.dynamic_status == "Active",
                "has_ended": sem.dynamic_status == "Completed",
            })

        return Response({
            "today": today,
            "schedule": schedule,
        }, status=status.HTTP_200_OK)

    @action(detail=False, methods=["post"], url_path="seed-defaults")
    def seed_defaults(self, request):
        """
        Seed standard semesters (FY: 1,2; SY: 3,4; TY: 5,6; LY: 7,8) for all departments if empty.
        """
        depts = Department.objects.all()
        if not depts.exists():
            Department.objects.get_or_create(code="MCA", defaults={"name": "Master of Computer Applications"})
            Department.objects.get_or_create(code="MBA", defaults={"name": "Master of Business Administration"})
            Department.objects.get_or_create(code="BBA", defaults={"name": "Bachelor of Business Administration"})
            Department.objects.get_or_create(code="BCA", defaults={"name": "Bachelor of Computer Applications"})
            depts = Department.objects.all()

        current_year = timezone.now().year
        # Semester schedules:
        # Odd sems (1, 3, 5, 7): July 1 to Dec 15
        # Even sems (2, 4, 6, 8): Jan 5 to May 30
        sem_specs = [
            ("FY", 1, f"Semester 1", f"{current_year}-07-01", f"{current_year}-12-15", False),
            ("FY", 2, f"Semester 2", f"{current_year + 1}-01-05", f"{current_year + 1}-05-30", True),
            ("SY", 3, f"Semester 3", f"{current_year}-07-01", f"{current_year}-12-15", False),
            ("SY", 4, f"Semester 4", f"{current_year + 1}-01-05", f"{current_year + 1}-05-30", True),
            ("TY", 5, f"Semester 5", f"{current_year}-07-01", f"{current_year}-12-15", False),
            ("TY", 6, f"Semester 6", f"{current_year + 1}-01-05", f"{current_year + 1}-05-30", True),
            ("LY", 7, f"Semester 7", f"{current_year}-07-01", f"{current_year}-12-15", False),
            ("LY", 8, f"Semester 8", f"{current_year + 1}-01-05", f"{current_year + 1}-05-30", True),
        ]

        created_count = 0
        for dept in depts:
            for yr, s_num, s_name, s_start, s_end, active in sem_specs:
                _, created = Semester.objects.get_or_create(
                    department=dept,
                    year=yr,
                    semester_number=s_num,
                    defaults={
                        "name": s_name,
                        "academic_year": f"{current_year}-{current_year+1}",
                        "start_date": s_start,
                        "end_date": s_end,
                        "is_active": active,
                    }
                )
                if created:
                    created_count += 1

        return Response({
            "message": f"Successfully initialized semester schedules ({created_count} new entries created).",
            "total_semesters": Semester.objects.count(),
        }, status=status.HTTP_200_OK)


class AcademicYearViewSet(viewsets.ModelViewSet):
    """
    CRUD ViewSet for Academic Years (FY, SY, TY, LY, etc.) with Add, Update, and Delete options.
    """
    queryset = AcademicYear.objects.all().order_by("order", "code")
    serializer_class = AcademicYearSerializer

    def get_permissions(self):
        if self.action in ["list", "retrieve"]:
            return [AllowAny()]
        return [IsAuthenticated()]

    def list(self, request, *args, **kwargs):
        # Auto-seed defaults if empty
        if not AcademicYear.objects.exists():
            defaults = [
                ("FY", "First Year", 1),
                ("SY", "Second Year", 2),
                ("TY", "Third Year", 3),
                ("LY", "Last Year", 4),
            ]
            for code, name, order in defaults:
                AcademicYear.objects.get_or_create(code=code, defaults={"name": name, "order": order})
        return super().list(request, *args, **kwargs)


class DivisionViewSet(viewsets.ModelViewSet):
    """
    CRUD ViewSet for Divisions (A, B, C, D, etc.) with Add, Update, and Delete options.
    """
    queryset = Division.objects.all().order_by("name")
    serializer_class = DivisionSerializer

    def get_permissions(self):
        if self.action in ["list", "retrieve"]:
            return [AllowAny()]
        return [IsAuthenticated()]

    def list(self, request, *args, **kwargs):
        # Auto-seed defaults if empty
        if not Division.objects.exists():
            defaults = [
                ("A", "Division A"),
                ("B", "Division B"),
                ("C", "Division C"),
                ("D", "Division D"),
            ]
            for name, desc in defaults:
                Division.objects.get_or_create(name=name, defaults={"description": desc})
        return super().list(request, *args, **kwargs)
