from django.urls import path
from . import views

urlpatterns = [
    path('', views.index, name='index'),
    path('api/config/', views.config_api, name='config_api'),
    path('api/config/update/', views.config_api, name='config_update'),
]