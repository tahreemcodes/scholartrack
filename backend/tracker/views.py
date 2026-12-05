import datetime

from django.contrib.auth import authenticate
from django.db.models import Count
from django.shortcuts import get_object_or_404
from rest_framework import generics, permissions, status, viewsets
from rest_framework.authtoken.models import Token
from rest_framework.decorators import api_view, permission_classes
from rest_framework.parsers import FormParser, JSONParser, MultiPartParser
from rest_framework.response import Response

from .models import ChecklistItem, Document, Scholarship
from .serializers import (
    ChecklistItemSerializer,
    DocumentSerializer,
    RegisterSerializer,
    ScholarshipSerializer,
)


# ---------- Auth ----------

@api_view(["POST"])
@permission_classes([permissions.AllowAny])
def register(request):
    serializer = RegisterSerializer(data=request.data)
    serializer.is_valid(raise_exception=True)
    user = serializer.save()
    token, _ = Token.objects.get_or_create(user=user)
    return Response(
        {"token": token.key, "username": user.username}, status=status.HTTP_201_CREATED
    )


@api_view(["POST"])
@permission_classes([permissions.AllowAny])
def login(request):
    username = request.data.get("username", "").strip()
    password = request.data.get("password", "")
    if not username or not password:
        return Response(
            {"detail": "Username and password are required."},
            status=status.HTTP_400_BAD_REQUEST,
        )
    user = authenticate(username=username, password=password)
    if user is None:
        return Response(
            {"detail": "Invalid username or password."},
            status=status.HTTP_401_UNAUTHORIZED,
        )
    token, _ = Token.objects.get_or_create(user=user)
    return Response({"token": token.key, "username": user.username})


@api_view(["POST"])
def logout(request):
    Token.objects.filter(user=request.user).delete()
    return Response(status=status.HTTP_204_NO_CONTENT)


# ---------- Scholarships ----------

class ScholarshipViewSet(viewsets.ModelViewSet):
    serializer_class = ScholarshipSerializer

    def get_queryset(self):
        qs = Scholarship.objects.filter(user=self.request.user)
        status_filter = self.request.query_params.get("status")
        search = self.request.query_params.get("search")
        if status_filter:
            qs = qs.filter(status=status_filter)
        if search:
            qs = qs.filter(name__icontains=search)
        return qs

    def perform_create(self, serializer):
        serializer.save(user=self.request.user)


# ---------- Documents ----------

class DocumentViewSet(viewsets.ModelViewSet):
    serializer_class = DocumentSerializer
    parser_classes = [MultiPartParser, FormParser, JSONParser]

    def get_queryset(self):
        return Document.objects.filter(user=self.request.user)

    def perform_create(self, serializer):
        serializer.save(user=self.request.user)


# ---------- Checklist ----------

class ChecklistListCreate(generics.ListCreateAPIView):
    """GET/POST /api/scholarships/<id>/checklist/"""
    serializer_class = ChecklistItemSerializer

    def get_scholarship(self):
        return get_object_or_404(
            Scholarship, pk=self.kwargs["scholarship_id"], user=self.request.user
        )

    def get_queryset(self):
        return ChecklistItem.objects.filter(scholarship=self.get_scholarship())

    def perform_create(self, serializer):
        serializer.save(scholarship=self.get_scholarship())


class ChecklistDetail(generics.RetrieveUpdateDestroyAPIView):
    """GET/PATCH/DELETE /api/checklist/<id>/"""
    serializer_class = ChecklistItemSerializer

    def get_queryset(self):
        return ChecklistItem.objects.filter(scholarship__user=self.request.user)


# ---------- Dashboard stats ----------

@api_view(["GET"])
def stats(request):
    user = request.user
    today = datetime.date.today()
    scholarships = Scholarship.objects.filter(user=user)

    by_status = {key: 0 for key, _ in Scholarship.STATUS_CHOICES}
    for row in scholarships.values("status").annotate(n=Count("id")):
        by_status[row["status"]] = row["n"]

    docs = Document.objects.filter(user=user)
    docs_by_status = {key: 0 for key, _ in Document.STATUS_CHOICES}
    for row in docs.values("status").annotate(n=Count("id")):
        docs_by_status[row["status"]] = row["n"]

    upcoming = scholarships.filter(
        deadline__gte=today, status__in=["interested", "preparing"]
    ).order_by("deadline")[:5]

    pending_tasks = ChecklistItem.objects.filter(
        scholarship__user=user, done=False
    ).count()

    return Response(
        {
            "total_scholarships": scholarships.count(),
            "by_status": by_status,
            "documents_by_status": docs_by_status,
            "pending_tasks": pending_tasks,
            "upcoming": ScholarshipSerializer(upcoming, many=True).data,
        }
    )


# ---------- AI link reader ----------

@api_view(["POST"])
def read_link(request):
    """POST /api/ai/read-link/  {"url": "...", "text": "..."}  (text is optional)"""
    from urllib.parse import urlparse

    from .ai import AIError, read_scholarship

    url = str(request.data.get("url", "")).strip()
    text = str(request.data.get("text", ""))

    if not url and not text.strip():
        return Response({"detail": "Paste a link or the page text first."}, status=400)
    if url:
        parsed = urlparse(url)
        if parsed.scheme not in ("http", "https") or not parsed.netloc:
            return Response(
                {"detail": "Enter a full link starting with http:// or https://"}, status=400
            )

    try:
        result = read_scholarship(url, text, datetime.date.today().isoformat())
    except AIError as err:
        return Response({"detail": str(err)}, status=err.status)
    return Response(result)


# ---------- Calendar ----------

@api_view(["GET"])
def calendar_events(request):
    """GET /api/calendar/?start=YYYY-MM-DD&end=YYYY-MM-DD
    Returns scholarship deadlines and checklist due dates in that range."""
    try:
        start = datetime.date.fromisoformat(request.query_params.get("start", ""))
        end = datetime.date.fromisoformat(request.query_params.get("end", ""))
    except ValueError:
        return Response({"detail": "start and end must be dates (YYYY-MM-DD)."}, status=400)
    if end < start or (end - start).days > 62:
        return Response({"detail": "Choose a range of up to two months."}, status=400)

    events = []
    for s in Scholarship.objects.filter(user=request.user, deadline__range=(start, end)):
        events.append({
            "id": f"s{s.id}", "kind": "deadline", "date": s.deadline.isoformat(),
            "title": s.name, "status": s.status, "scholarship_id": s.id, "done": False,
        })
    items = ChecklistItem.objects.filter(
        scholarship__user=request.user, due_date__range=(start, end)
    ).select_related("scholarship")
    for c in items:
        events.append({
            "id": f"c{c.id}", "kind": "task", "date": c.due_date.isoformat(),
            "title": c.label, "status": "done" if c.done else "todo",
            "scholarship_id": c.scholarship_id, "scholarship": c.scholarship.name, "done": c.done,
        })
    events.sort(key=lambda e: (e["date"], e["kind"] != "deadline", e["title"]))
    return Response(events)
