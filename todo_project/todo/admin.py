from django.contrib import admin
from .models import Task


@admin.register(Task)
class TaskAdmin(admin.ModelAdmin):
    list_display = ("title", "done", "rating", "owner", "created_at")
    list_filter = ("done", "rating", "owner")
    search_fields = ("title", "description")
