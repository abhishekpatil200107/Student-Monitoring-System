from django.utils import timezone
from .models import Semester, Class
from departments.models import Department


YEAR_TO_SEMESTERS = {
    "FY": [1, 2],
    "SY": [3, 4],
    "TY": [5, 6],
    "LY": [7, 8],
}

SEMESTER_TO_YEAR = {
    1: "FY",
    2: "FY",
    3: "SY",
    4: "SY",
    5: "TY",
    6: "TY",
    7: "LY",
    8: "LY",
}


def resolve_student_academic_state(student):
    """
    Computes current semester, effective year, and progression status
    based on semester start/end dates configured by administrator.
    """
    today = timezone.now().date()
    enrolled_year = student.year or "FY"
    dept = student.department_relation
    if not dept and student.department:
        dept = (
            Department.objects.filter(name__iexact=student.department).first()
            or Department.objects.filter(code__iexact=student.department).first()
        )

    # Fetch semesters for this department (or any department if none set)
    sem_qs = Semester.objects.filter(department=dept) if dept else Semester.objects.none()
    if not sem_qs.exists():
        sem_qs = Semester.objects.all()

    # Look up FY, SY, TY, LY semesters in order
    sems_by_num = {s.semester_number: s for s in sem_qs}

    current_year = enrolled_year
    current_semester = YEAR_TO_SEMESTERS.get(enrolled_year, [1, 2])[0]
    is_progressed = False

    # Check semesters for enrolled year: e.g. sem1 and sem2 for FY
    enrolled_sem_nums = YEAR_TO_SEMESTERS.get(enrolled_year, [1, 2])
    sem_first = sems_by_num.get(enrolled_sem_nums[0])
    sem_second = sems_by_num.get(enrolled_sem_nums[1])

    # Check explicit is_active first if admin explicitly toggled it
    active_sem = sem_qs.filter(year=enrolled_year, is_active=True).first()
    if active_sem:
        current_semester = active_sem.semester_number
        current_year = active_sem.year
        if current_semester > enrolled_sem_nums[0]:
            is_progressed = True
    elif sem_first and sem_first.end_date and today > sem_first.end_date:
        # Sem 1 has ended -> student automatically progresses to Sem 2!
        current_semester = enrolled_sem_nums[1]
        is_progressed = True

        # Check if Sem 2 has also ended -> student progresses to Next Academic Year (e.g. FY -> SY)!
        if sem_second and sem_second.end_date and today > sem_second.end_date:
            next_sem_num = enrolled_sem_nums[1] + 1
            if next_sem_num <= 8:
                current_semester = next_sem_num
                current_year = SEMESTER_TO_YEAR.get(next_sem_num, enrolled_year)
                is_progressed = True
    elif sem_first and sem_first.start_date and today >= sem_first.start_date:
        current_semester = enrolled_sem_nums[0]

    # Get active semester object
    active_sem_obj = sems_by_num.get(current_semester)

    return {
        "enrolled_year": enrolled_year,
        "effective_year": current_year,
        "current_semester": current_semester,
        "semester_name": f"Semester {current_semester}",
        "is_progressed": is_progressed,
        "completed_semesters": [s for s in range(1, current_semester)],
        "active_semester_id": active_sem_obj.id if active_sem_obj else None,
        "start_date": active_sem_obj.start_date if active_sem_obj else None,
        "end_date": active_sem_obj.end_date if active_sem_obj else None,
        "status": active_sem_obj.dynamic_status if active_sem_obj else "Active",
    }


def resolve_faculty_academic_state(faculty):
    """
    Computes current active semester for a faculty member
    based on semester schedules across their assigned departments.
    """
    today = timezone.now().date()
    depts = list(faculty.departments.all())
    if not depts and faculty.department_relation:
        depts = [faculty.department_relation]

    sem_qs = Semester.objects.filter(department__in=depts) if depts else Semester.objects.all()

    # Find running/active semester
    active_sem = None
    for sem in sem_qs:
        if sem.start_date and sem.end_date and sem.start_date <= today <= sem.end_date:
            active_sem = sem
            break
        if sem.is_active:
            active_sem = sem

    # Fallback to Sem 2 (even semester) if today is in spring, or Sem 1 in fall
    default_sem_num = 2 if (1 <= today.month <= 6) else 1
    active_sem_num = active_sem.semester_number if active_sem else default_sem_num

    return {
        "active_semester": active_sem_num,
        "active_semester_name": f"Semester {active_sem_num}",
        "academic_year": active_sem.academic_year if active_sem else "2026-2027",
        "start_date": active_sem.start_date if active_sem else None,
        "end_date": active_sem.end_date if active_sem else None,
    }
