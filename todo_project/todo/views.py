from django.shortcuts import render, redirect
from rest_framework.viewsets import ModelViewSet
from rest_framework.decorators import action
from rest_framework.response import Response
from .models import Task
from .serializers import TaskSerializer
from rest_framework.permissions import IsAuthenticated
from .forms import RegisterForm
from django.contrib.auth import authenticate, login
from django.contrib import messages
from rest_framework.authtoken.models import Token
from django.http import JsonResponse


class TaskViewSet(ModelViewSet):
    serializer_class = TaskSerializer
    permission_classes = [IsAuthenticated]

    def get_queryset(self):
        rating = self.request.query_params.get("rating", None)
        queryset = Task.objects.filter(owner=self.request.user)
        if rating is not None:
            queryset = queryset.filter(rating=rating)
        return queryset

    def perform_create(self, serializer):
        serializer.save(owner=self.request.user)

    def perform_update(self, serializer):
        serializer.save(owner=self.request.user)

    @action(detail=False, methods=["delete"])
    def delete_all(self, request):
        Task.objects.filter(owner=self.request.user).delete()
        return Response(status=204)


def login_view(request):
    if request.method == "POST":
        username = request.POST.get("username")
        password = request.POST.get("password")
        user = authenticate(request, username=username, password=password)
        if user is not None:
            login(request, user)
            token, created = Token.objects.get_or_create(user=user)
            return JsonResponse({"status": "success", "token": token.key})
        else:
            return JsonResponse(
                {"status": "error", "message": "Invalid username or password"},
                status=400,
            )
    return render(request, "login.html")


def register_view(request):
    if request.method == "POST":
        form = RegisterForm(request.POST)
        if form.is_valid():
            form.save()
            return JsonResponse(
                {
                    "status": "success",
                    "message": "Registration successful. Please log in.",
                }
            )
        else:
            return JsonResponse(
                {
                    "status": "error",
                    "message": "Registration failed. Check your input.",
                },
                status=400,
            )
    else:
        form = RegisterForm()
    return render(request, "register.html", {"form": form})


def task_list_view(request):
    return render(request, "task_list.html")


def task_detail_view(request, pk):
    return render(request, "task_detail.html", {"task_id": pk})


def task_create_view(request):
    return render(request, "task_create.html")
