from django.urls import include, path
from rest_framework.routers import DefaultRouter

from .views import SemesterViewSet

router = DefaultRouter()
router.register("", SemesterViewSet, basename="semester")

urlpatterns = [
    path("", include(router.urls)),
]
