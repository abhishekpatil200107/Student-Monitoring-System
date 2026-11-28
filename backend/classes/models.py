from django.db import models

from departments.models import Department


class Class(models.Model):
    name = models.CharField(
        max_length=100,
    )

    department = models.ForeignKey(
        Department,
        on_delete=models.CASCADE,
        related_name="classes",
    )

    year = models.CharField(
        max_length=10,
        blank=True,
    )

    division = models.CharField(
        max_length=5,
        blank=True,
    )

    status = models.BooleanField(
        default=True,
    )

    created_at = models.DateTimeField(
        auto_now_add=True,
    )

    updated_at = models.DateTimeField(
        auto_now=True,
    )

    class Meta:
        ordering = ["name"]
        unique_together = [
            "name",
            "department",
        ]

    def __str__(self):
        return f"{self.name} - {self.department.code}"


class Semester(models.Model):
    YEAR_CHOICES = [
        ("FY", "First Year"),
        ("SY", "Second Year"),
        ("TY", "Third Year"),
        ("LY", "Last Year"),
    ]

    department = models.ForeignKey(
        Department,
        on_delete=models.CASCADE,
        related_name="semesters",
        null=True,
        blank=True,
    )

    year = models.CharField(
        max_length=10,
        choices=YEAR_CHOICES,
        default="FY",
    )

    semester_number = models.PositiveSmallIntegerField(
        default=1,
        help_text="Semester 1 to 8",
    )

    name = models.CharField(
        max_length=50,
        blank=True,
        default="",
    )

    academic_year = models.CharField(
        max_length=20,
        blank=True,
        default="2026-2027",
    )

    start_date = models.DateField(
        null=True,
        blank=True,
    )

    end_date = models.DateField(
        null=True,
        blank=True,
    )

    is_active = models.BooleanField(
        default=False,
    )

    created_at = models.DateTimeField(
        auto_now_add=True,
    )

    updated_at = models.DateTimeField(
        auto_now=True,
    )

    class Meta:
        ordering = ["year", "semester_number"]
        unique_together = ["department", "year", "semester_number"]

    def __str__(self):
        dept_code = self.department.code if self.department else "All"
        return f"{dept_code} - {self.year} - Sem {self.semester_number} ({self.start_date} to {self.end_date})"

    @property
    def dynamic_status(self):
        from django.utils import timezone
        today = timezone.now().date()
        if self.start_date and self.end_date:
            if today < self.start_date:
                return "Upcoming"
            elif self.start_date <= today <= self.end_date:
                return "Active"
            else:
                return "Completed"
        return "Active" if self.is_active else "Inactive"


class AcademicYear(models.Model):
    code = models.CharField(
        max_length=20,
        unique=True,
    )
    name = models.CharField(
        max_length=50,
    )
    order = models.IntegerField(
        default=1,
    )
    status = models.BooleanField(
        default=True,
    )
    created_at = models.DateTimeField(
        auto_now_add=True,
    )
    updated_at = models.DateTimeField(
        auto_now=True,
    )

    class Meta:
        ordering = ["order", "code"]

    def __str__(self):
        return f"{self.code} - {self.name}"


class Division(models.Model):
    name = models.CharField(
        max_length=20,
        unique=True,
    )
    description = models.CharField(
        max_length=100,
        blank=True,
        default="",
    )
    status = models.BooleanField(
        default=True,
    )
    created_at = models.DateTimeField(
        auto_now_add=True,
    )
    updated_at = models.DateTimeField(
        auto_now=True,
    )

    class Meta:
        ordering = ["name"]

    def __str__(self):
        return self.name
