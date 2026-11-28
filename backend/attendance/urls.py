from django.urls import include, path
from rest_framework.routers import DefaultRouter

from .views import AttendanceViewSet, CollegeHolidayViewSet, OffLectureViewSet


router = DefaultRouter()

router.register(
    "holidays",
    CollegeHolidayViewSet,
    basename="college-holiday",
)

router.register(
    "off-lectures",
    OffLectureViewSet,
    basename="off-lecture",
)

router.register(
    "",
    AttendanceViewSet,
    basename="attendance",
)

urlpatterns = [
    path("", include(router.urls)),
]