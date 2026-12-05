from django.conf import settings
from django.db import models


class Scholarship(models.Model):
    STATUS_CHOICES = [
        ("interested", "Interested"),
        ("preparing", "Preparing"),
        ("submitted", "Submitted"),
        ("accepted", "Accepted"),
        ("rejected", "Rejected"),
    ]

    user = models.ForeignKey(
        settings.AUTH_USER_MODEL, on_delete=models.CASCADE, related_name="scholarships"
    )
    name = models.CharField(max_length=200)
    provider = models.CharField(max_length=200, blank=True)
    country = models.CharField(max_length=100, blank=True)
    link = models.URLField(blank=True)
    deadline = models.DateField()
    status = models.CharField(max_length=20, choices=STATUS_CHOICES, default="interested")
    notes = models.TextField(blank=True)
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        ordering = ["deadline"]

    def __str__(self):
        return self.name


class Document(models.Model):
    TYPE_CHOICES = [
        ("cv", "CV / Resume"),
        ("transcript", "Transcript"),
        ("degree", "Degree"),
        ("lor", "Recommendation Letter"),
        ("sop", "Statement of Purpose"),
        ("test", "Test Score (IELTS/GRE)"),
        ("passport", "Passport"),
        ("other", "Other"),
    ]
    STATUS_CHOICES = [
        ("need", "Need"),
        ("in_progress", "In Progress"),
        ("have", "Have"),
    ]

    user = models.ForeignKey(
        settings.AUTH_USER_MODEL, on_delete=models.CASCADE, related_name="documents"
    )
    title = models.CharField(max_length=200)
    doc_type = models.CharField(max_length=20, choices=TYPE_CHOICES, default="other")
    status = models.CharField(max_length=20, choices=STATUS_CHOICES, default="need")
    file = models.FileField(upload_to="documents/", blank=True, null=True)
    uploaded_at = models.DateTimeField(auto_now=True)

    class Meta:
        ordering = ["title"]

    def __str__(self):
        return self.title


class ChecklistItem(models.Model):
    scholarship = models.ForeignKey(
        Scholarship, on_delete=models.CASCADE, related_name="checklist"
    )
    document = models.ForeignKey(
        Document, on_delete=models.SET_NULL, null=True, blank=True, related_name="checklist_items"
    )
    label = models.CharField(max_length=200)
    done = models.BooleanField(default=False)
    due_date = models.DateField(null=True, blank=True)

    class Meta:
        ordering = ["done", "due_date", "id"]

    def __str__(self):
        return self.label
