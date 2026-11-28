from django.db import transaction
from django.utils import timezone

from rest_framework import serializers

from accounts.models import User
from classes.models import Class
from departments.models import Department

from .models import Faculty


class FacultySerializer(serializers.ModelSerializer):

    department_id = serializers.IntegerField(
        write_only=True,
        required=False,
        allow_null=True,
    )

    department_ids = serializers.ListField(
        child=serializers.IntegerField(),
        write_only=True,
        required=False,
    )

    assigned_classes = serializers.PrimaryKeyRelatedField(
        many=True,
        queryset=Class.objects.filter(status=True),
        required=False,
    )

    username = serializers.CharField(
        write_only=True,
        required=False,
        allow_blank=True,
    )

    password = serializers.CharField(
        write_only=True,
        required=False,
        allow_blank=True,
        min_length=6,
    )

    account_status = serializers.CharField(
        source="user.account_status",
        read_only=True,
    )

    email_verified = serializers.BooleanField(
        source="user.email_verified",
        read_only=True,
    )

    phone_verified = serializers.BooleanField(
        source="user.phone_verified",
        read_only=True,
    )

    subjects_count = serializers.SerializerMethodField()
    assigned_classes_details = serializers.SerializerMethodField()
    departments_details = serializers.SerializerMethodField()

    class Meta:
        model = Faculty

        fields = [
            "id",
            "user",
            "employee_id",
            "name",
            "email",
            "phone",
            "department",
            "department_id",
            "department_ids",
            "departments_details",
            "designation",
            "qualification",
            "experience",
            "joining_date",
            "status",
            "profile",
            "assigned_classes",
            "assigned_classes_details",
            "subjects_count",
            "account_status",
            "email_verified",
            "phone_verified",
            "username",
            "password",
            "created_at",
            "updated_at",
        ]

        read_only_fields = [
            "user",
            "department",
            "created_at",
            "updated_at",
        ]

    def get_subjects_count(self, obj):
        return obj.subjects.count()

    def get_assigned_classes_details(self, obj):
        return [
            {
                "id": c.id,
                "name": c.name,
                "year": c.year,
                "division": c.division,
                "department": c.department.code if c.department else "",
            }
            for c in obj.assigned_classes.all()
        ]

    def get_departments_details(self, obj):
        depts = list(obj.departments.all())
        if not depts and obj.department_relation:
            depts = [obj.department_relation]
        return [
            {
                "id": d.id,
                "name": d.name,
                "code": d.code,
            }
            for d in depts
        ]

    # -----------------------------------------
    # Department
    # -----------------------------------------

    def validate_department_id(self, value):

        if not Department.objects.filter(
            id=value,
            status=True,
        ).exists():
            raise serializers.ValidationError(
                "Invalid department."
            )

        return value

    # -----------------------------------------
    # Assigned Classes
    # -----------------------------------------

    def validate_assigned_classes(self, classes):

        department_id = self.initial_data.get("department_id")

        if department_id:

            try:
                department_id = int(department_id)
            except (TypeError, ValueError):
                raise serializers.ValidationError(
                    "Invalid department."
                )

            invalid_classes = [
                class_obj.id
                for class_obj in classes
                if class_obj.department_id != department_id
            ]

            if invalid_classes:
                raise serializers.ValidationError(
                    "All assigned classes must belong to the selected department."
                )

        return classes

    # -----------------------------------------
    # General validation
    # -----------------------------------------

    def validate(self, attrs):
        import random
        # CREATE
        if self.instance is None:
            email = attrs.get("email")
            if not email:
                raise serializers.ValidationError({"email": "Email is required."})

            if User.objects.filter(email=email).exists():
                raise serializers.ValidationError({"email": "Email is already registered."})

            username = attrs.get("username") or email
            attrs["username"] = username

            if User.objects.filter(username=username).exists():
                raise serializers.ValidationError({"username": "Username already exists."})

            if not attrs.get("employee_id"):
                emp_id = f"FAC{random.randint(1000, 9999)}"
                while Faculty.objects.filter(employee_id=emp_id).exists():
                    emp_id = f"FAC{random.randint(1000, 9999)}"
                attrs["employee_id"] = emp_id

        return attrs

    # -----------------------------------------
    # CREATE
    # -----------------------------------------

    @transaction.atomic
    def create(self, validated_data):
        import secrets
        import random

        department_id = validated_data.pop("department_id", None)
        assigned_classes = validated_data.pop("assigned_classes", [])
        username = validated_data.pop("username", None) or validated_data["email"]
        password = validated_data.pop("password", None)

        department = None
        if department_id:
            department = Department.objects.filter(id=department_id).first()

        user = User.objects.create_user(
            username=username,
            email=validated_data["email"],
            password=password or secrets.token_urlsafe(16),
            role=User.Role.FACULTY,
            phone=validated_data.get("phone", ""),
        )

        token = secrets.token_urlsafe(32)
        otp = str(random.randint(100000, 999999))
        user.email_verification_token = token
        user.email_verification_token_created_at = timezone.now()
        user.invitation_otp = otp
        user.invitation_otp_created_at = timezone.now()
        user.account_status = User.AccountStatus.INVITED if not password else User.AccountStatus.ACTIVE
        user.save()

        faculty = Faculty.objects.create(
            user=user,
            department_relation=department,
            department=department.name if department else "",
            **validated_data,
        )

        if assigned_classes:
            faculty.assigned_classes.set(assigned_classes)

        return faculty

    # -----------------------------------------
    # UPDATE
    # -----------------------------------------

    @transaction.atomic
    def update(self, instance, validated_data):

        department_id = validated_data.pop(
            "department_id",
            None,
        )

        department_ids = validated_data.pop(
            "department_ids",
            None,
        )

        assigned_classes = validated_data.pop(
            "assigned_classes",
            None,
        )

        # Never change username/password
        # from the edit form.
        validated_data.pop("username", None)
        validated_data.pop("password", None)

        # Update department
        if department_id is not None:

            department = Department.objects.get(
                id=department_id
            )

            instance.department_relation = department
            instance.department = department.name

        # Update normal fields
        for attr, value in validated_data.items():

            setattr(
                instance,
                attr,
                value,
            )

        instance.save()

        # Update assigned classes
        if assigned_classes is not None:

            instance.assigned_classes.set(
                assigned_classes
            )

        # Update assigned departments (multiple departments support)
        if department_ids is not None:
            instance.departments.set(department_ids)
            dept_objs = list(Department.objects.filter(id__in=department_ids))
            if dept_objs:
                instance.department = ", ".join(d.code for d in dept_objs)
                if not instance.department_relation or instance.department_relation.id not in department_ids:
                    instance.department_relation = dept_objs[0]
                instance.save(update_fields=["department", "department_relation"])

        # Update linked User
        if instance.user:

            user = instance.user

            user.email = instance.email
            user.phone = instance.phone

            user.save()

        return instance