from django.urls import include, path
from rest_framework.routers import DefaultRouter
from .views import DivisionViewSet

router = DefaultRouter()
router.register("", DivisionViewSet, basename="division")

urlpatterns = [
    path("", include(router.urls)),
]
