"""
Facade and Adapter Pattern Implementations for Live Classroom Subsystems
Provides a simplified structural interface and adapts heterogeneous activity logs.
"""

from typing import Dict, Any, List
from django.db import transaction
from .strategies import EvaluationCriteriaFactory, IEvaluationStrategy
from .events import lecture_event_publisher, LectureEvent


class StudentActivityAdapter:
    """
    Adapter Pattern: Adapts heterogeneous student submissions and legacy score
    payloads into unified, standardized dossier formats.
    """

    def adapt_scores(self, activity_instance) -> Dict[str, Any]:
        """Convert a LectureStudentActivity record into a standardized performance dossier."""
        student = activity_instance.student
        custom_scores = activity_instance.custom_scores or {}

        # Normalize score representations
        normalized_scores = {}
        for crit, val in custom_scores.items():
            try:
                normalized_scores[crit] = int(val)
            except (ValueError, TypeError):
                normalized_scores[crit] = 0

        total_pts = sum(normalized_scores.values()) + (activity_instance.participation_score or 0)

        return {
            "student_id": student.id,
            "roll_no": student.roll_no,
            "student_name": student.name,
            "attendance": activity_instance.attendance,
            "participation_score": activity_instance.participation_score,
            "criteria_scores": normalized_scores,
            "total_score": total_pts,
        }


class ClassroomFacade:
    """
    Facade Pattern: Provides a clean, unified high-level interface over
    the complex subsystems of lecture management, evaluation, and event notification.
    """

    def __init__(self):
        self.criteria_factory = EvaluationCriteriaFactory
        self.publisher = lecture_event_publisher
        self.adapter = StudentActivityAdapter()

    @transaction.atomic
    def start_lecture_session(
        self,
        faculty_profile,
        subject_id: int,
        topic: str,
        department: str,
        year: str,
        division: str,
    ):
        """
        Coordinates running-lecture closure, new lecture initialization,
        student cohort enrollment, and event dispatch through one call.
        """
        from classroom.models import Lecture, LectureStudentActivity
        from students.models import Student

        # 1. Close previously active lectures for this faculty
        Lecture.objects.filter(
            faculty=faculty_profile,
            status="Running",
        ).update(status="Completed")

        # 2. Instantiate new lecture
        lecture = Lecture.objects.create(
            subject_id=subject_id,
            faculty=faculty_profile,
            topic=topic,
            department=department,
            year=year,
            division=division,
            status="Running",
        )

        # 3. Populate enrolled students
        students = Student.objects.filter(
            department=department,
            year=year,
            division=division,
            status="Active",
        )
        activities = [
            LectureStudentActivity(lecture=lecture, student=s)
            for s in students
        ]
        LectureStudentActivity.objects.bulk_create(activities)

        # 4. Publish Lecture STARTED event (Observer Pattern)
        self.publisher.publish(LectureEvent(
            lecture_id=lecture.id,
            event_type="STARTED",
            payload={"student_count": len(activities)},
        ))

        return lecture, len(activities)

    def evaluate_criterion(self, criterion_type: str, student_id: int, payload: Dict[str, Any]) -> int:
        """
        Delegates scoring to the appropriate Strategy retrieved from the Factory.
        """
        strategy: IEvaluationStrategy = self.criteria_factory.create(criterion_type)
        return strategy.evaluate(student_id, payload)


# Singleton Facade instance
classroom_facade = ClassroomFacade()
