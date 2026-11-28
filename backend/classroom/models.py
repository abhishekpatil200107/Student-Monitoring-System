from django.db import models


class Lecture(models.Model):

    STATUS_CHOICES = [
        ("Running", "Running"),
        ("Completed", "Completed"),
        ("Cancelled", "Cancelled"),
    ]

    subject = models.ForeignKey(
        "subjects.Subject",
        on_delete=models.CASCADE,
        related_name="lectures",
    )

    faculty = models.ForeignKey(
        "faculty.Faculty",
        on_delete=models.CASCADE,
        related_name="lectures",
    )

    topic = models.CharField(
        max_length=200,
    )

    department = models.CharField(
        max_length=100,
    )

    year = models.CharField(
        max_length=20,
    )

    division = models.CharField(
        max_length=20,
    )

    lecture_date = models.DateField(
        auto_now_add=True,
    )

    start_time = models.DateTimeField(
        auto_now_add=True,
    )

    end_time = models.DateTimeField(
        null=True,
        blank=True,
    )

    status = models.CharField(
        max_length=20,
        choices=STATUS_CHOICES,
        default="Running",
    )

    criterion_tasks = models.JSONField(
        default=dict,
        blank=True,
    )

    created_at = models.DateTimeField(
        auto_now_add=True,
    )

    class Meta:
        ordering = ["-start_time"]

    def __str__(self):
        return f"{self.subject} - {self.topic}"

class LectureStudentActivity(models.Model):

    ATTENDANCE = [
        ("Present", "Present"),
        ("Absent", "Absent"),
        ("Late", "Late"),
    ]

    lecture = models.ForeignKey(
        Lecture,
        on_delete=models.CASCADE,
        related_name="activities",
    )

    student = models.ForeignKey(
        "students.Student",
        on_delete=models.CASCADE,
        related_name="lecture_activities",
    )

    attendance = models.CharField(
        max_length=20,
        choices=ATTENDANCE,
        default="Present",
    )

    oral_answer = models.BooleanField(
        default=False,
    )

    written_answer = models.BooleanField(
        default=False,
    )

    coding_answer = models.BooleanField(
        default=False,
    )

    homework_completed = models.BooleanField(
        default=False,
    )

    confidence = models.PositiveSmallIntegerField(
        default=0,
    )

    communication = models.PositiveSmallIntegerField(
        default=0,
    )

    understanding = models.PositiveSmallIntegerField(
        default=0,
    )

    behaviour = models.PositiveSmallIntegerField(
        default=0,
    )

    participation_score = models.PositiveIntegerField(
        default=0,
    )

    custom_scores = models.JSONField(
        default=dict,
        blank=True,
    )

    submissions = models.JSONField(
        default=dict,
        blank=True,
    )

    remarks = models.TextField(
        blank=True,
    )

    updated_at = models.DateTimeField(
        auto_now=True,
    )

    def save(self, *args, **kwargs):
        # Calculate default baseline score if participation_score is 0 or None
        if not getattr(self, "_skip_score_calc", False) and (self.participation_score is None or self.participation_score == 0):
            if self.custom_scores and isinstance(self.custom_scores, dict):
                score = 0
                for v in self.custom_scores.values():
                    try:
                        score += int(v)
                    except (ValueError, TypeError):
                        pass
                self.participation_score = score
            else:
                score = 0

                if self.attendance == "Present":
                    score += 10

                if self.oral_answer:
                    score += 20

                if self.written_answer:
                    score += 20

                if self.coding_answer:
                    score += 25

                if self.homework_completed:
                    score += 15

                score += self.confidence
                score += self.communication
                score += self.understanding
                score += self.behaviour

                self.participation_score = score

        super().save(*args, **kwargs)

    class Meta:
        unique_together = ("lecture", "student")

    def __str__(self):
        return f"{self.student.name} - {self.lecture.topic}"


class SubjectRubric(models.Model):
    subject = models.OneToOneField(
        "subjects.Subject",
        on_delete=models.CASCADE,
        related_name="scoring_rubric",
    )
    subject_type = models.CharField(
        max_length=50,
        default="coding",
    )
    attendance_weight = models.PositiveIntegerField(
        default=10,
    )
    oral_weight = models.PositiveIntegerField(
        default=20,
    )
    written_weight = models.PositiveIntegerField(
        default=20,
    )
    coding_weight = models.PositiveIntegerField(
        default=25,
    )
    homework_weight = models.PositiveIntegerField(
        default=15,
    )
    soft_skills_weight = models.PositiveIntegerField(
        default=10,
    )
    show_coding = models.BooleanField(
        default=True,
    )
    show_oral = models.BooleanField(
        default=True,
    )
    show_written = models.BooleanField(
        default=True,
    )
    show_homework = models.BooleanField(
        default=True,
    )
    show_soft_skills = models.BooleanField(
        default=True,
    )
    custom_criteria = models.JSONField(
        default=list,
        blank=True,
    )
    updated_at = models.DateTimeField(
        auto_now=True,
    )

    def __str__(self):
        return f"Rubric - {self.subject.name}"