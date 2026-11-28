from django.urls import include, path
from rest_framework.routers import DefaultRouter

from .views import ClassViewSet, SemesterViewSet, AcademicYearViewSet, DivisionViewSet


router = DefaultRouter()

router.register(
    "years",
    AcademicYearViewSet,
    basename="class-year",
)

router.register(
    "divisions",
    DivisionViewSet,
    basename="class-division",
)

router.register(
    "semesters",
    SemesterViewSet,
    basename="class-semester",
)

router.register(
    "",
    ClassViewSet,
    basename="class",
)


urlpatterns = [
    path("", include(router.urls)),
]