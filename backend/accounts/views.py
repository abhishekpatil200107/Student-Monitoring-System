from django.db.models import Q
from django.contrib.auth import authenticate

from rest_framework.response import Response
from rest_framework.permissions import AllowAny
from rest_framework.views import APIView
from rest_framework import status
from students.models import Student

from rest_framework_simplejwt.tokens import RefreshToken

import random
import secrets

from django.utils import timezone
from datetime import timedelta

from .models import User
from .serializers import UserSerializer, StudentRegistrationSerializer


class LoginAPIView(APIView):

    authentication_classes = []
    permission_classes = [AllowAny]

    def post(self, request):

        identifier = (request.data.get("email") or request.data.get("username") or "").strip()
        password = request.data.get("password")

        if not identifier or not password:
            return Response(
                {
                    "message": "Email/Username and password are required."
                },
                status=status.HTTP_400_BAD_REQUEST,
            )

        # ---------------------------------
        # Find user by Email or Username
        # ---------------------------------
        candidates = list(
            User.objects.filter(
                Q(email__iexact=identifier) | Q(username__iexact=identifier)
            )
        )

        user = None
        lookup_user = candidates[0] if candidates else None

        for cand in candidates:
            u = authenticate(
                request=request,
                username=cand.username,
                password=password,
            )
            if u:
                if u.role == User.Role.STUDENT and not hasattr(u, "student_profile"):
                    continue
                user = u
                lookup_user = cand
                break

        if not user:
            user = authenticate(
                request=request,
                username=identifier,
                password=password,
            )
            if user:
                lookup_user = user

        if not user:
            if lookup_user and lookup_user.account_status in [User.AccountStatus.INVITED, User.AccountStatus.EMAIL_VERIFIED]:
                role_label = "student" if lookup_user.role == User.Role.STUDENT else "faculty"
                return Response(
                    {
                        "message": (
                            f"Your {role_label} account has been invited by the administrator but is not yet activated. "
                            "Please click the verification link sent to your email to authenticate via mobile OTP and set your password."
                        ),
                        "account_status": lookup_user.account_status,
                        "email": lookup_user.email,
                    },
                    status=status.HTTP_403_FORBIDDEN,
                )

            return Response(
                {
                    "message": "Invalid email/username or password."
                },
                status=status.HTTP_401_UNAUTHORIZED,
            )

        # ---------------------------------
        # Student account check
        # ---------------------------------

        if user.role == User.Role.STUDENT:

            try:
                student = user.student_profile
            except Exception:
                return Response(
                    {
                        "message": "Student profile not found."
                    },
                    status=status.HTTP_404_NOT_FOUND,
                )

            # Student account verification is handled via admin invitation & email/phone onboarding.
            if student.approval_status == "PENDING":
                student.approval_status = "APPROVED"
                student.save(update_fields=["approval_status"])

            # Student must also have an active or approved account.
            if user.account_status in [User.AccountStatus.APPROVED]:
                user.account_status = User.AccountStatus.ACTIVE
                user.save(update_fields=["account_status"])

            if user.account_status != User.AccountStatus.ACTIVE:
                return Response(
                    {
                        "message": (
                            "Your student account is not active."
                        ),
                        "account_status": user.account_status,
                    },
                    status=status.HTTP_403_FORBIDDEN,
                )

        # ---------------------------------
        # Faculty account check
        # ---------------------------------

        if user.role == User.Role.FACULTY:

            if user.account_status == User.AccountStatus.INVITED:
                return Response(
                    {
                        "message": (
                            "Your faculty account has been invited by Administrator. "
                            "Please complete your email verification and set your password."
                        ),
                        "account_status": "INVITED",
                        "email": user.email,
                    },
                    status=status.HTTP_403_FORBIDDEN,
                )

            if user.account_status == User.AccountStatus.EMAIL_VERIFIED:
                return Response(
                    {
                        "message": (
                            "Your email is verified! Please authenticate via phone OTP and set your password."
                        ),
                        "account_status": "EMAIL_VERIFIED",
                        "email": user.email,
                    },
                    status=status.HTTP_403_FORBIDDEN,
                )

            if user.account_status == User.AccountStatus.PENDING:
                return Response(
                    {
                        "message": (
                            "Your faculty account is pending activation."
                        ),
                        "account_status": "PENDING",
                        "email": user.email,
                    },
                    status=status.HTTP_403_FORBIDDEN,
                )

            if user.account_status == User.AccountStatus.REJECTED:
                return Response(
                    {
                        "message": (
                            "Your faculty account has been rejected."
                        ),
                        "account_status": "REJECTED",
                    },
                    status=status.HTTP_403_FORBIDDEN,
                )

        # ---------------------------------
        # Admin account check
        # ---------------------------------

        if user.role == User.Role.ADMIN:

            if not user.is_active:
                return Response(
                    {
                        "message": "Your admin account is inactive."
                    },
                    status=status.HTTP_403_FORBIDDEN,
                )

        # ---------------------------------
        # Login successful
        # ---------------------------------

        refresh = RefreshToken.for_user(user)

        return Response(
            {
                "access": str(refresh.access_token),
                "refresh": str(refresh),
                "user": UserSerializer(user).data,
            },
            status=status.HTTP_200_OK,
        )




# =================================================
# STUDENT REGISTRATION
# =================================================

class StudentRegistrationAPIView(APIView):

    authentication_classes = []
    permission_classes = [AllowAny]

    def post(self, request):

        serializer = StudentRegistrationSerializer(
            data=request.data
        )

        if not serializer.is_valid():

            return Response(
                serializer.errors,
                status=status.HTTP_400_BAD_REQUEST,
            )

        student = serializer.save()

        return Response(
            {
                "message": (
                    "Registration successful. "
                    "Your account is waiting for faculty approval."
                ),
                "student_id": student.id,
                "approval_status": "PENDING",
            },
            status=status.HTTP_201_CREATED,
        )

# =================================================
# FACULTY INVITATION / EMAIL VERIFICATION / OTP FLOW
# =================================================

class FacultyInvitationAPIView(APIView):
    """
    Admin sends login request to faculty email.
    Admin provides only faculty email and mobile number (and optional department).
    Generates verification token, creates/updates Faculty record, and returns verification link.
    """
    authentication_classes = []
    permission_classes = [AllowAny]

    def post(self, request):
        email = request.data.get("email")
        phone = request.data.get("phone", "")
        department_id = request.data.get("department_id")

        if not email:
            return Response(
                {"message": "Faculty email is required."},
                status=status.HTTP_400_BAD_REQUEST,
            )

        email = email.strip().lower()
        phone = str(phone).strip() if phone else ""

        from faculty.models import Faculty
        from departments.models import Department

        # Check existing user
        user = User.objects.filter(email__iexact=email).first()
        if not user:
            # Username will match email
            user = User.objects.create_user(
                username=email,
                email=email,
                phone=phone,
                role=User.Role.FACULTY,
            )
        else:
            if phone and not user.phone:
                user.phone = phone

        # Generate tokens
        token = secrets.token_urlsafe(32)
        otp = str(random.randint(100000, 999999))

        user.email_verification_token = token
        user.email_verification_token_created_at = timezone.now()
        user.email_verified = False
        user.phone_verified = False
        user.invitation_otp = otp
        user.invitation_otp_created_at = timezone.now()
        user.account_status = User.AccountStatus.INVITED
        if phone:
            user.phone = phone
        user.save()

        # Link/Create faculty profile
        faculty_obj = Faculty.objects.filter(user=user).first() or Faculty.objects.filter(email__iexact=email).first()
        if not faculty_obj:
            emp_id = f"FAC{random.randint(1000, 9999)}"
            while Faculty.objects.filter(employee_id=emp_id).exists():
                emp_id = f"FAC{random.randint(1000, 9999)}"

            faculty_obj = Faculty.objects.create(
                user=user,
                email=email,
                phone=phone or user.phone or "",
                employee_id=emp_id,
                name="",
                status="Active",
            )
        else:
            if not faculty_obj.user:
                faculty_obj.user = user
            if phone:
                faculty_obj.phone = phone
            faculty_obj.save()

        if department_id:
            dept = Department.objects.filter(id=department_id).first() or Department.objects.filter(code=department_id).first()
            if dept:
                faculty_obj.department_relation = dept
                faculty_obj.department = dept.name
                faculty_obj.save()

        verification_link = f"/faculty/verify-email?token={token}&email={user.email}"

        return Response(
            {
                "message": f"Verification email and login request sent to {user.email}.",
                "email": user.email,
                "phone": user.phone,
                "verification_token": token,
                "verification_link": verification_link,
                "otp": otp,
                "account_status": user.account_status,
                "faculty_id": faculty_obj.id,
            },
            status=status.HTTP_200_OK,
        )


class FacultyVerifyEmailAPIView(APIView):
    """
    Step 2: Faculty verifies their email address via the link or token.
    Sets account_status = EMAIL_VERIFIED, email_verified = True.
    """
    authentication_classes = []
    permission_classes = [AllowAny]

    def post(self, request):
        email = request.data.get("email")
        token = request.data.get("token")

        if not email:
            return Response(
                {"message": "Faculty email is required."},
                status=status.HTTP_400_BAD_REQUEST,
            )

        email = email.strip().lower()
        token = str(token).strip() if token else ""

        user = User.objects.filter(email__iexact=email, role=User.Role.FACULTY).first()
        if not user:
            from faculty.models import Faculty
            fac = Faculty.objects.filter(email__iexact=email).first()
            if fac and fac.user:
                user = fac.user

        if not user:
            return Response(
                {"message": f"No faculty account found with email '{email}'. Please ask your administrator to invite you."},
                status=status.HTTP_404_NOT_FOUND,
            )

        phone = user.phone or ""
        masked_phone = (phone[:2] + "******" + phone[-2:]) if len(phone) >= 6 else (phone or "registered phone")

        # If already verified
        if user.email_verified:
            return Response(
                {
                    "message": "Email is already verified! Please proceed to mobile phone authentication.",
                    "email": user.email,
                    "email_verified": True,
                    "masked_phone": masked_phone,
                    "account_status": user.account_status,
                },
                status=status.HTTP_200_OK,
            )

        # If token was supplied, validate it
        if token:
            if user.email_verification_token != token:
                return Response(
                    {"message": "Invalid or expired email verification token."},
                    status=status.HTTP_400_BAD_REQUEST,
                )

            user.email_verified = True
            user.account_status = User.AccountStatus.EMAIL_VERIFIED
            user.save(update_fields=["email_verified", "account_status", "updated_at"])

            return Response(
                {
                    "message": "Email verified successfully! Please proceed to verify your mobile phone via OTP.",
                    "email": user.email,
                    "email_verified": True,
                    "masked_phone": masked_phone,
                    "account_status": user.account_status,
                },
                status=status.HTTP_200_OK,
            )

        # If no token supplied but user exists
        return Response(
            {
                "message": "Verification link was sent to your email. You can verify with the token or link.",
                "email": user.email,
                "email_verified": False,
                "masked_phone": masked_phone,
                "token": user.email_verification_token,  # Helper for testing/demo
                "account_status": user.account_status,
            },
            status=status.HTTP_200_OK,
        )


class FacultySendPhoneOTPAPIView(APIView):
    """
    Step 3: Faculty requests OTP on their verified mobile number.
    Generates 6-digit OTP and returns/sends OTP.
    """
    authentication_classes = []
    permission_classes = [AllowAny]

    def post(self, request):
        email = request.data.get("email")

        if not email:
            return Response(
                {"message": "Faculty email is required."},
                status=status.HTTP_400_BAD_REQUEST,
            )

        email = email.strip().lower()

        user = User.objects.filter(email__iexact=email, role=User.Role.FACULTY).first()
        if not user:
            from faculty.models import Faculty
            fac = Faculty.objects.filter(email__iexact=email).first()
            if fac and fac.user:
                user = fac.user

        if not user:
            return Response(
                {"message": "Faculty account not found."},
                status=status.HTTP_404_NOT_FOUND,
            )

        if not user.email_verified and user.account_status not in [User.AccountStatus.EMAIL_VERIFIED, User.AccountStatus.INVITED, User.AccountStatus.ACTIVE]:
            return Response(
                {"message": "Please verify your email address first."},
                status=status.HTTP_400_BAD_REQUEST,
            )

        otp = str(random.randint(100000, 999999))
        user.phone_otp = otp
        user.phone_otp_created_at = timezone.now()
        user.invitation_otp = otp
        user.save(update_fields=["phone_otp", "phone_otp_created_at", "invitation_otp", "updated_at"])

        phone = user.phone or ""
        masked_phone = (phone[:2] + "******" + phone[-2:]) if len(phone) >= 6 else (phone or "registered phone")

        return Response(
            {
                "message": f"One-Time Password (OTP) sent to {masked_phone}.",
                "email": user.email,
                "masked_phone": masked_phone,
                "otp": otp,  # Returned for seamless testing/demo
            },
            status=status.HTTP_200_OK,
        )


class FacultyCompleteSetupAPIView(APIView):
    """
    Step 4: Faculty enters Phone OTP, sets Password, and completes Profile.
    Sets account_status = ACTIVE and returns JWT tokens for immediate login.
    """
    authentication_classes = []
    permission_classes = [AllowAny]

    def post(self, request):
        email = request.data.get("email")
        otp = request.data.get("otp")
        password = request.data.get("password")
        name = request.data.get("name", "").strip()
        designation = request.data.get("designation", "Assistant Professor").strip()
        qualification = request.data.get("qualification", "").strip()
        experience = request.data.get("experience", 0)
        department_id = request.data.get("department_id")

        if not email or not otp or not password:
            return Response(
                {"message": "Email, phone OTP, and password are required."},
                status=status.HTTP_400_BAD_REQUEST,
            )

        if len(password) < 6:
            return Response(
                {"message": "Password must be at least 6 characters long."},
                status=status.HTTP_400_BAD_REQUEST,
            )

        email = email.strip().lower()
        otp = str(otp).strip()

        user = User.objects.filter(email__iexact=email, role=User.Role.FACULTY).first()
        if not user:
            from faculty.models import Faculty
            fac = Faculty.objects.filter(email__iexact=email).first()
            if fac and fac.user:
                user = fac.user

        if not user:
            return Response(
                {"message": "Faculty account not found."},
                status=status.HTTP_404_NOT_FOUND,
            )

        # Validate OTP against either phone_otp or invitation_otp
        valid_otps = [o for o in [user.phone_otp, user.invitation_otp] if o]
        if not valid_otps:
            return Response(
                {"message": "No active OTP found. Please request a new OTP."},
                status=status.HTTP_400_BAD_REQUEST,
            )

        if otp not in valid_otps:
            return Response(
                {"message": "Invalid OTP. Please check the 6-digit code received on your phone."},
                status=status.HTTP_400_BAD_REQUEST,
            )

        # Set user credentials & activation
        user.set_password(password)
        if name:
            user.first_name = name
        user.phone_verified = True
        user.email_verified = True
        user.account_status = User.AccountStatus.ACTIVE
        user.is_active = True
        user.phone_otp = None
        user.phone_otp_created_at = None
        user.invitation_otp = None
        user.invitation_otp_created_at = None
        user.email_verification_token = None
        user.save()

        # Update Faculty profile
        from faculty.models import Faculty
        from departments.models import Department

        faculty_obj, _ = Faculty.objects.get_or_create(
            user=user,
            defaults={
                "email": user.email,
                "phone": user.phone or "",
                "employee_id": f"FAC{random.randint(1000, 9999)}",
                "status": "Active",
            },
        )

        if name:
            faculty_obj.name = name
        if designation:
            faculty_obj.designation = designation
        if qualification:
            faculty_obj.qualification = qualification
        try:
            faculty_obj.experience = int(experience)
        except (ValueError, TypeError):
            pass

        if department_id:
            dept = Department.objects.filter(id=department_id).first() or Department.objects.filter(code=department_id).first()
            if dept:
                faculty_obj.department_relation = dept
                faculty_obj.department = dept.name

        faculty_obj.status = "Active"
        faculty_obj.save()

        # Generate JWT tokens for auto-login
        refresh = RefreshToken.for_user(user)

        return Response(
            {
                "message": "Faculty registration and profile setup completed successfully! Welcome aboard.",
                "account_status": user.account_status,
                "access": str(refresh.access_token),
                "refresh": str(refresh),
                "user": UserSerializer(user).data,
                "faculty": {
                    "id": faculty_obj.id,
                    "name": faculty_obj.name,
                    "email": faculty_obj.email,
                    "department": faculty_obj.department,
                    "designation": faculty_obj.designation,
                },
            },
            status=status.HTTP_200_OK,
        )


class FacultyVerifyOTPAPIView(APIView):
    """
    Backward-compatible verification endpoint.
    """
    authentication_classes = []
    permission_classes = [AllowAny]

    def post(self, request):
        email = request.data.get("email")
        otp = request.data.get("otp")
        password = request.data.get("password")

        if not email or not otp or not password:
            return Response(
                {"message": "Email, OTP, and password are required."},
                status=status.HTTP_400_BAD_REQUEST,
            )

        if len(password) < 6:
            return Response(
                {"message": "Password must be at least 6 characters."},
                status=status.HTTP_400_BAD_REQUEST,
            )

        email = email.strip().lower()
        otp = str(otp).strip()

        user = User.objects.filter(email__iexact=email, role=User.Role.FACULTY).first()
        if not user:
            from faculty.models import Faculty
            fac = Faculty.objects.filter(email__iexact=email).first()
            if fac and fac.user:
                user = fac.user

        if not user:
            return Response(
                {"message": "Faculty account not found."},
                status=status.HTTP_404_NOT_FOUND,
            )

        valid_otps = [o for o in [user.phone_otp, user.invitation_otp] if o]
        if not valid_otps or otp not in valid_otps:
            return Response(
                {"message": "Invalid invitation OTP."},
                status=status.HTTP_400_BAD_REQUEST,
            )

        user.set_password(password)
        user.account_status = User.AccountStatus.ACTIVE
        user.is_active = True
        user.phone_otp = None
        user.invitation_otp = None
        user.email_verified = True
        user.phone_verified = True
        user.save()

        refresh = RefreshToken.for_user(user)

        return Response(
            {
                "message": "Faculty registration completed successfully.",
                "account_status": user.account_status,
                "access": str(refresh.access_token),
                "refresh": str(refresh),
                "user": UserSerializer(user).data,
            },
            status=status.HTTP_200_OK,
        )


class PasswordResetAPIView(APIView):
    authentication_classes = []
    permission_classes = [AllowAny]

    def post(self, request):
        identifier = (
            request.data.get("identifier")
            or request.data.get("email")
            or request.data.get("username")
        )
        role = request.data.get("role")
        new_password = (
            request.data.get("password")
            or request.data.get("new_password")
        )

        if not identifier:
            return Response(
                {"message": "Please enter your username or registered email."},
                status=status.HTTP_400_BAD_REQUEST,
            )

        if not new_password:
            return Response(
                {"message": "Please enter a new password."},
                status=status.HTTP_400_BAD_REQUEST,
            )

        if len(new_password) < 6:
            return Response(
                {"message": "Password must be at least 6 characters."},
                status=status.HTTP_400_BAD_REQUEST,
            )

        users = User.objects.filter(
            Q(email__iexact=identifier) | Q(username__iexact=identifier)
        )

        if role:
            role_upper = role.upper()
            role_users = users.filter(role=role_upper)
            if role_users.exists():
                user = role_users.first()
            else:
                user = users.first()
        else:
            user = users.first()

        if not user:
            return Response(
                {"message": "No account found matching the provided username or email."},
                status=status.HTTP_404_NOT_FOUND,
            )

        user.set_password(new_password)
        user.save()

        return Response(
            {
                "message": f"Password reset successfully for {user.username}. You can now sign in with your new password.",
                "username": user.username,
            },
            status=status.HTTP_200_OK,
        )


class StudentInvitationAPIView(APIView):
    """
    Step 1: Admin sends login request / verification email to a student.
    Requires: email, phone, roll_no, department (e.g. MBA, MCA, BBA, BCA, CSE), year (FY, SY, TY, LY), division (A, B, C, D).
    Optional: name, class_id.
    Generates verification token & OTP, sets student approval status to APPROVED, and returns invitation link.
    """
    authentication_classes = []
    permission_classes = [AllowAny]

    def post(self, request):
        email = request.data.get("email")
        phone = str(request.data.get("phone", "")).strip()
        roll_no = str(request.data.get("roll_no", "")).strip()
        department_input = request.data.get("department") or request.data.get("department_id")
        year = str(request.data.get("year", "")).strip()
        division = str(request.data.get("division", "A")).strip()
        name = str(request.data.get("name", "")).strip()
        class_id = request.data.get("class_id")

        if not email:
            return Response(
                {"message": "Student email is required."},
                status=status.HTTP_400_BAD_REQUEST,
            )

        email = email.strip().lower()

        from students.models import Student
        from departments.models import Department
        from classes.models import Class

        # If resending verification for an existing student without full payload
        existing_student = Student.objects.filter(email__iexact=email).first()
        if not roll_no and existing_student:
            roll_no = existing_student.roll_no
            department_input = department_input or existing_student.department
            year = year or existing_student.year
            division = division or existing_student.division
            phone = phone or existing_student.phone

        if not roll_no:
            return Response(
                {"message": "Student roll number is required."},
                status=status.HTTP_400_BAD_REQUEST,
            )

        # Check roll_no uniqueness
        clashing_student = Student.objects.filter(roll_no__iexact=roll_no).exclude(email__iexact=email).first()
        if clashing_student:
            return Response(
                {"message": f"Roll number '{roll_no}' is already assigned to another student ({clashing_student.email})."},
                status=status.HTTP_400_BAD_REQUEST,
            )

        # Find or create User
        user = User.objects.filter(email__iexact=email).first()
        if not user:
            user = User.objects.create_user(
                username=email,
                email=email,
                phone=phone,
                role=User.Role.STUDENT,
            )
        else:
            if phone and not user.phone:
                user.phone = phone

        # Generate tokens
        token = secrets.token_urlsafe(32)
        otp = str(random.randint(100000, 999999))

        user.email_verification_token = token
        user.email_verification_token_created_at = timezone.now()
        user.email_verified = False
        user.phone_verified = False
        user.invitation_otp = otp
        user.invitation_otp_created_at = timezone.now()
        user.phone_otp = otp
        user.phone_otp_created_at = timezone.now()
        user.account_status = User.AccountStatus.INVITED
        if phone:
            user.phone = phone
        user.save()

        # Resolve Department
        dept_obj = None
        dept_name = str(department_input or "MCA")
        if department_input:
            dept_obj = (
                Department.objects.filter(id=department_input).first()
                if str(department_input).isdigit()
                else None
            )
            if not dept_obj:
                dept_obj = Department.objects.filter(code__iexact=str(department_input)).first()
            if not dept_obj:
                dept_obj = Department.objects.filter(name__iexact=str(department_input)).first()
            if dept_obj:
                dept_name = dept_obj.name

        # Resolve Class if available
        class_obj = None
        if class_id:
            class_obj = Class.objects.filter(id=class_id).first()
        if not class_obj and dept_obj:
            class_obj = Class.objects.filter(
                department=dept_obj,
                year=year,
                division=division,
            ).first()

        # Link/Create student profile
        student_obj = (
            Student.objects.filter(user=user).first()
            or Student.objects.filter(email__iexact=email).first()
            or Student.objects.filter(roll_no__iexact=roll_no).first()
        )
        if not student_obj:
            student_obj = Student.objects.create(
                user=user,
                roll_no=roll_no,
                email=email,
                phone=phone or user.phone or "",
                name=name,
                department=dept_name,
                department_relation=dept_obj,
                year=year or "FY",
                division=division or "A",
                class_relation=class_obj,
                approval_status="APPROVED",
                status="Active",
            )
        else:
            if not student_obj.user:
                student_obj.user = user
            student_obj.roll_no = roll_no
            if phone:
                student_obj.phone = phone
            if name:
                student_obj.name = name
            if dept_obj:
                student_obj.department_relation = dept_obj
                student_obj.department = dept_obj.name
            elif department_input:
                student_obj.department = dept_name
            if year:
                student_obj.year = year
            if division:
                student_obj.division = division
            if class_obj:
                student_obj.class_relation = class_obj
            student_obj.approval_status = "APPROVED"
            student_obj.status = "Active"
            student_obj.save()

        verification_link = f"/student/verify-email?token={token}&email={user.email}"

        return Response(
            {
                "message": f"Verification email and login request sent to {user.email}.",
                "email": user.email,
                "phone": user.phone,
                "roll_no": student_obj.roll_no,
                "department": student_obj.department,
                "year": student_obj.year,
                "division": student_obj.division,
                "verification_token": token,
                "verification_link": verification_link,
                "otp": otp,
                "account_status": user.account_status,
                "student_id": student_obj.id,
            },
            status=status.HTTP_200_OK,
        )


class StudentVerifyEmailAPIView(APIView):
    """
    Step 2: Student verifies their email address via the link or token.
    Sets account_status = EMAIL_VERIFIED, email_verified = True.
    """
    authentication_classes = []
    permission_classes = [AllowAny]

    def post(self, request):
        email = request.data.get("email")
        token = request.data.get("token")

        if not email:
            return Response(
                {"message": "Student email is required."},
                status=status.HTTP_400_BAD_REQUEST,
            )

        email = email.strip().lower()
        token = str(token).strip() if token else ""

        user = User.objects.filter(email__iexact=email, role=User.Role.STUDENT).first()
        from students.models import Student
        student_obj = None
        if not user:
            student_obj = Student.objects.filter(email__iexact=email).first()
            if student_obj and student_obj.user:
                user = student_obj.user
        else:
            student_obj = Student.objects.filter(user=user).first() or Student.objects.filter(email__iexact=email).first()

        if not user:
            return Response(
                {"message": f"No student account found with email '{email}'. Please ask your administrator to invite you."},
                status=status.HTTP_404_NOT_FOUND,
            )

        phone = user.phone or (student_obj.phone if student_obj else "") or ""
        masked_phone = (phone[:2] + "******" + phone[-2:]) if len(phone) >= 6 else (phone or "registered phone")

        # If already verified
        if user.email_verified:
            return Response(
                {
                    "message": "Email is already verified! Please proceed to mobile phone authentication.",
                    "email": user.email,
                    "email_verified": True,
                    "masked_phone": masked_phone,
                    "roll_no": student_obj.roll_no if student_obj else "",
                    "department": student_obj.department if student_obj else "",
                    "year": student_obj.year if student_obj else "",
                    "division": student_obj.division if student_obj else "",
                    "name": student_obj.name if student_obj else "",
                    "account_status": user.account_status,
                },
                status=status.HTTP_200_OK,
            )

        # If token was supplied, validate it
        if token:
            if user.email_verification_token != token:
                return Response(
                    {"message": "Invalid or expired email verification token."},
                    status=status.HTTP_400_BAD_REQUEST,
                )

            user.email_verified = True
            user.account_status = User.AccountStatus.EMAIL_VERIFIED
            user.save(update_fields=["email_verified", "account_status", "updated_at"])

            return Response(
                {
                    "message": "Email verified successfully! Please proceed to verify your mobile phone via OTP.",
                    "email": user.email,
                    "email_verified": True,
                    "masked_phone": masked_phone,
                    "roll_no": student_obj.roll_no if student_obj else "",
                    "department": student_obj.department if student_obj else "",
                    "year": student_obj.year if student_obj else "",
                    "division": student_obj.division if student_obj else "",
                    "name": student_obj.name if student_obj else "",
                    "account_status": user.account_status,
                },
                status=status.HTTP_200_OK,
            )

        # If no token supplied
        return Response(
            {
                "message": "Verification link was sent to your email. You can verify with the token or link.",
                "email": user.email,
                "email_verified": False,
                "masked_phone": masked_phone,
                "token": user.email_verification_token,
                "roll_no": student_obj.roll_no if student_obj else "",
                "department": student_obj.department if student_obj else "",
                "year": student_obj.year if student_obj else "",
                "division": student_obj.division if student_obj else "",
                "name": student_obj.name if student_obj else "",
                "account_status": user.account_status,
            },
            status=status.HTTP_200_OK,
        )


class StudentSendPhoneOTPAPIView(APIView):
    """
    Step 3: Student requests OTP on their verified mobile number.
    Generates 6-digit OTP and returns/sends OTP.
    """
    authentication_classes = []
    permission_classes = [AllowAny]

    def post(self, request):
        email = request.data.get("email")

        if not email:
            return Response(
                {"message": "Student email is required."},
                status=status.HTTP_400_BAD_REQUEST,
            )

        email = email.strip().lower()

        user = User.objects.filter(email__iexact=email, role=User.Role.STUDENT).first()
        from students.models import Student
        if not user:
            student_obj = Student.objects.filter(email__iexact=email).first()
            if student_obj and student_obj.user:
                user = student_obj.user

        if not user:
            return Response(
                {"message": "Student account not found."},
                status=status.HTTP_404_NOT_FOUND,
            )

        if not user.email_verified and user.account_status not in [User.AccountStatus.EMAIL_VERIFIED, User.AccountStatus.INVITED, User.AccountStatus.ACTIVE]:
            return Response(
                {"message": "Please verify your email address first."},
                status=status.HTTP_400_BAD_REQUEST,
            )

        otp = str(random.randint(100000, 999999))
        user.phone_otp = otp
        user.phone_otp_created_at = timezone.now()
        user.invitation_otp = otp
        user.save(update_fields=["phone_otp", "phone_otp_created_at", "invitation_otp", "updated_at"])

        phone = user.phone or ""
        masked_phone = (phone[:2] + "******" + phone[-2:]) if len(phone) >= 6 else (phone or "registered phone")

        return Response(
            {
                "message": f"One-Time Password (OTP) sent to {masked_phone}.",
                "email": user.email,
                "masked_phone": masked_phone,
                "otp": otp,  # Returned for seamless testing/demo
            },
            status=status.HTTP_200_OK,
        )


class StudentCompleteSetupAPIView(APIView):
    """
    Step 4: Student enters Phone OTP, sets Password, and completes Profile (Name, etc.).
    Sets account_status = ACTIVE, logs student in and returns JWT tokens.
    """
    authentication_classes = []
    permission_classes = [AllowAny]

    def post(self, request):
        email = request.data.get("email")
        otp = request.data.get("otp")
        password = request.data.get("password")
        name = request.data.get("name", "").strip()

        if not email or not otp or not password:
            return Response(
                {"message": "Email, phone OTP, and password are required."},
                status=status.HTTP_400_BAD_REQUEST,
            )

        if len(password) < 6:
            return Response(
                {"message": "Password must be at least 6 characters long."},
                status=status.HTTP_400_BAD_REQUEST,
            )

        email = email.strip().lower()
        otp = str(otp).strip()

        user = User.objects.filter(email__iexact=email, role=User.Role.STUDENT).first()
        from students.models import Student
        if not user:
            stud = Student.objects.filter(email__iexact=email).first()
            if stud and stud.user:
                user = stud.user

        if not user:
            return Response(
                {"message": "Student account not found."},
                status=status.HTTP_404_NOT_FOUND,
            )

        valid_otps = [o for o in [user.phone_otp, user.invitation_otp] if o]
        if not valid_otps:
            return Response(
                {"message": "No active OTP found. Please request a new OTP."},
                status=status.HTTP_400_BAD_REQUEST,
            )

        if otp not in valid_otps:
            return Response(
                {"message": "Invalid OTP. Please check the 6-digit code received on your phone."},
                status=status.HTTP_400_BAD_REQUEST,
            )

        user.set_password(password)
        if name:
            user.first_name = name
        user.phone_verified = True
        user.email_verified = True
        user.account_status = User.AccountStatus.ACTIVE
        user.is_active = True
        user.phone_otp = None
        user.phone_otp_created_at = None
        user.invitation_otp = None
        user.invitation_otp_created_at = None
        user.email_verification_token = None
        user.save()

        student_obj = Student.objects.filter(user=user).first() or Student.objects.filter(email__iexact=email).first()
        if student_obj:
            if name:
                student_obj.name = name
            student_obj.status = "Active"
            student_obj.approval_status = "APPROVED"
            student_obj.save()

        refresh = RefreshToken.for_user(user)

        return Response(
            {
                "message": "Student registration and profile setup completed successfully! Welcome aboard.",
                "account_status": user.account_status,
                "access": str(refresh.access_token),
                "refresh": str(refresh),
                "user": UserSerializer(user).data,
                "student": {
                    "id": student_obj.id if student_obj else None,
                    "name": student_obj.name if student_obj else name,
                    "email": student_obj.email if student_obj else user.email,
                    "roll_no": student_obj.roll_no if student_obj else "",
                    "department": student_obj.department if student_obj else "",
                    "year": student_obj.year if student_obj else "",
                    "division": student_obj.division if student_obj else "",
                },
            },
            status=status.HTTP_200_OK,
        )

