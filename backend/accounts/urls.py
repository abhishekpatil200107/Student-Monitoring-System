from django.urls import path

from rest_framework_simplejwt.views import (
    TokenRefreshView,
)

from .views import (
    LoginAPIView,
    StudentRegistrationAPIView,
    FacultyInvitationAPIView,
    FacultyVerifyEmailAPIView,
    FacultySendPhoneOTPAPIView,
    FacultyCompleteSetupAPIView,
    FacultyVerifyOTPAPIView,
    PasswordResetAPIView,
    StudentInvitationAPIView,
    StudentVerifyEmailAPIView,
    StudentSendPhoneOTPAPIView,
    StudentCompleteSetupAPIView,
)


urlpatterns = [

    path(
        "login/",
        LoginAPIView.as_view(),
        name="login",
    ),

    path(
        "student/register/",
        StudentRegistrationAPIView.as_view(),
        name="student-register",
    ),

    path(
        "password-reset/",
        PasswordResetAPIView.as_view(),
        name="password-reset",
    ),

    path(
        "token/refresh/",
        TokenRefreshView.as_view(),
        name="token-refresh",
    ),

    path(
        "faculty/invite/",
        FacultyInvitationAPIView.as_view(),
        name="faculty-invite",
    ),

    path(
        "faculty/resend-verification/",
        FacultyInvitationAPIView.as_view(),
        name="faculty-resend-verification",
    ),

    path(
        "faculty/verify-email/",
        FacultyVerifyEmailAPIView.as_view(),
        name="faculty-verify-email",
    ),

    path(
        "faculty/send-phone-otp/",
        FacultySendPhoneOTPAPIView.as_view(),
        name="faculty-send-phone-otp",
    ),

    path(
        "faculty/complete-setup/",
        FacultyCompleteSetupAPIView.as_view(),
        name="faculty-complete-setup",
    ),

    path(
        "faculty/verify-otp/",
        FacultyVerifyOTPAPIView.as_view(),
        name="faculty-verify-otp",
    ),

    path(
        "student/invite/",
        StudentInvitationAPIView.as_view(),
        name="student-invite",
    ),

    path(
        "student/resend-verification/",
        StudentInvitationAPIView.as_view(),
        name="student-resend-verification",
    ),

    path(
        "student/verify-email/",
        StudentVerifyEmailAPIView.as_view(),
        name="student-verify-email",
    ),

    path(
        "student/send-phone-otp/",
        StudentSendPhoneOTPAPIView.as_view(),
        name="student-send-phone-otp",
    ),

    path(
        "student/complete-setup/",
        StudentCompleteSetupAPIView.as_view(),
        name="student-complete-setup",
    ),
]
