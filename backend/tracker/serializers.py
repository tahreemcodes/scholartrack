import datetime

from django.contrib.auth.models import User
from django.contrib.auth.password_validation import validate_password
from rest_framework import serializers

from .models import ChecklistItem, Document, Scholarship

MAX_UPLOAD_MB = 5
ALLOWED_EXTENSIONS = {".pdf", ".doc", ".docx", ".jpg", ".jpeg", ".png"}


class RegisterSerializer(serializers.ModelSerializer):
    password = serializers.CharField(write_only=True)

    class Meta:
        model = User
        fields = ["id", "username", "email", "password"]

    def validate_email(self, value):
        if not value:
            raise serializers.ValidationError("Email is required.")
        if User.objects.filter(email__iexact=value).exists():
            raise serializers.ValidationError("An account with this email already exists.")
        return value

    def validate_password(self, value):
        validate_password(value)
        return value

    def create(self, validated_data):
        return User.objects.create_user(**validated_data)


class ChecklistItemSerializer(serializers.ModelSerializer):
    document_title = serializers.CharField(source="document.title", read_only=True)

    class Meta:
        model = ChecklistItem
        fields = ["id", "scholarship", "document", "document_title", "label", "done", "due_date"]
        read_only_fields = ["scholarship"]

    def validate_document(self, value):
        user = self.context["request"].user
        if value and value.user != user:
            raise serializers.ValidationError("Document not found.")
        return value


class ScholarshipSerializer(serializers.ModelSerializer):
    checklist_total = serializers.SerializerMethodField()
    checklist_done = serializers.SerializerMethodField()
    days_left = serializers.SerializerMethodField()

    class Meta:
        model = Scholarship
        fields = [
            "id", "name", "provider", "country", "link", "deadline", "status",
            "notes", "created_at", "checklist_total", "checklist_done", "days_left",
        ]

    def get_checklist_total(self, obj):
        return obj.checklist.count()

    def get_checklist_done(self, obj):
        return obj.checklist.filter(done=True).count()

    def get_days_left(self, obj):
        return (obj.deadline - datetime.date.today()).days

    def validate_name(self, value):
        if len(value.strip()) < 3:
            raise serializers.ValidationError("Name must be at least 3 characters.")
        return value.strip()

    def validate_deadline(self, value):
        # Only block past deadlines when creating; old entries can still be edited.
        if self.instance is None and value < datetime.date.today():
            raise serializers.ValidationError("Deadline cannot be in the past.")
        return value


class DocumentSerializer(serializers.ModelSerializer):
    class Meta:
        model = Document
        fields = ["id", "title", "doc_type", "status", "file", "uploaded_at"]

    def validate_file(self, value):
        if value:
            name = value.name.lower()
            if not any(name.endswith(ext) for ext in ALLOWED_EXTENSIONS):
                raise serializers.ValidationError(
                    "Allowed file types: PDF, DOC, DOCX, JPG, PNG."
                )
            if value.size > MAX_UPLOAD_MB * 1024 * 1024:
                raise serializers.ValidationError(f"File must be under {MAX_UPLOAD_MB} MB.")
        return value
