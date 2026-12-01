from django.conf import settings
from django.conf.urls.static import static
from django.contrib import admin
from django.urls import include, path, re_path
from django.views.static import serve

from store.views import storefront_view

urlpatterns = [
    path("", storefront_view, name="storefront"),
    path("admin/", admin.site.urls),
    path("api/", include("store.urls")),
    re_path(
        r"^src/assets/images/(?P<path>.*)$",
        serve,
        {"document_root": settings.BASE_DIR.parent / "src" / "assets" / "images"},
    ),
]

if settings.DEBUG:
    urlpatterns += static(settings.MEDIA_URL, document_root=settings.MEDIA_ROOT)
