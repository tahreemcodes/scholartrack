from django.contrib import admin

from .models import ChecklistItem, Document, Scholarship


@admin.register(Scholarship)
class ScholarshipAdmin(admin.ModelAdmin):
    list_display = ["name", "user", "deadline", "status"]
    list_filter = ["status"]


@admin.register(Document)
class DocumentAdmin(admin.ModelAdmin):
    list_display = ["title", "user", "doc_type", "status"]


@admin.register(ChecklistItem)
class ChecklistItemAdmin(admin.ModelAdmin):
    list_display = ["label", "scholarship", "done", "due_date"]
