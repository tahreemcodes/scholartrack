from django.urls import include, path
from rest_framework.routers import DefaultRouter

from . import views

router = DefaultRouter()
router.register("scholarships", views.ScholarshipViewSet, basename="scholarship")
router.register("documents", views.DocumentViewSet, basename="document")

urlpatterns = [
    path("auth/register/", views.register),
    path("auth/login/", views.login),
    path("auth/logout/", views.logout),
    path("stats/", views.stats),
    path("calendar/", views.calendar_events),
    path("ai/read-link/", views.read_link),
    path(
        "scholarships/<int:scholarship_id>/checklist/",
        views.ChecklistListCreate.as_view(),
    ),
    path("checklist/<int:pk>/", views.ChecklistDetail.as_view()),
    path("", include(router.urls)),
]
