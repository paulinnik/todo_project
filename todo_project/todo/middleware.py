from django.http import JsonResponse
from rest_framework.authtoken.models import Token


class TokenAuthMiddleware:
    def __init__(self, get_response):
        self.get_response = get_response

    def __call__(self, request):
        # Пропускаем проверку для статических файлов и API
        if not request.path.startswith("/tasks/") or request.path.startswith("/api/"):
            return self.get_response(request)

        # Проверяем токен из localStorage (передается в заголовке)
        token_key = request.headers.get("Authorization", "").replace("Token ", "")
        if not token_key:
            # Если нет токена в заголовках, проверяем session auth
            if not request.user.is_authenticated:
                from django.shortcuts import redirect

                return redirect("/login/")
            return self.get_response(request)

        try:
            token = Token.objects.get(key=token_key)
            request.user = token.user
        except Token.DoesNotExist:
            from django.shortcuts import redirect

            return redirect("/login/")

        return self.get_response(request)
