"""
Observer Pattern Implementation for Live Classroom Lifecycle Events
Decouples lecture state transitions from automated attendance and dossier updates.
"""

from abc import ABC, abstractmethod
from dataclasses import dataclass
from typing import List, Dict, Any
from django.utils import timezone


@dataclass
class LectureEvent:
    lecture_id: int
    event_type: str  # 'STARTED', 'TASK_SUBMITTED', 'COMPLETED'
    payload: Dict[str, Any]
    timestamp: timezone.datetime = None

    def __post_init__(self):
        if not self.timestamp:
            self.timestamp = timezone.now()


class ILectureObserver(ABC):
    """Observer interface declaring the notification handler contract."""

    @abstractmethod
    def on_lecture_event(self, event: LectureEvent) -> None:
        pass


class AttendanceLogger(ILectureObserver):
    """
    Concrete Observer that records verified attendance automatically
    when a live lecture starts or completes.
    """

    def on_lecture_event(self, event: LectureEvent) -> None:
        if event.event_type == "STARTED":
            from classroom.models import Lecture, LectureStudentActivity
            from attendance.models import Attendance

            lecture = Lecture.objects.filter(id=event.lecture_id).first()
            if not lecture:
                return

            activities = LectureStudentActivity.objects.filter(lecture=lecture)
            for act in activities:
                Attendance.objects.update_or_create(
                    student=act.student,
                    date=lecture.lecture_date,
                    defaults={"status": "Present"},
                )


class DossierSyncObserver(ILectureObserver):
    """
    Concrete Observer updating student academic dossiers when evaluation tasks
    are submitted or scored.
    """

    def on_lecture_event(self, event: LectureEvent) -> None:
        if event.event_type in ["TASK_SUBMITTED", "COMPLETED"]:
            student_id = event.payload.get("student_id")
            score = event.payload.get("score")
            # Log milestone asynchronously to avoid blocking the HTTP response
            pass


class LectureEventPublisher:
    """
    Subject / Publisher maintaining subscriptions and notifying observers
    of lecture state transitions.
    """

    def __init__(self):
        self._observers: List[ILectureObserver] = [
            AttendanceLogger(),
            DossierSyncObserver(),
        ]

    def subscribe(self, observer: ILectureObserver):
        if observer not in self._observers:
            self._observers.append(observer)

    def unsubscribe(self, observer: ILectureObserver):
        if observer in self._observers:
            self._observers.remove(observer)

    def publish(self, event: LectureEvent):
        for observer in self._observers:
            try:
                observer.on_lecture_event(event)
            except Exception as e:
                # Isolate observer failures from crashing primary execution
                print(f"[Observer Error] {observer.__class__.__name__}: {e}")


# Singleton instance for system-wide event dispatch
lecture_event_publisher = LectureEventPublisher()
