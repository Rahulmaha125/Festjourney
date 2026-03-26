from django.contrib import admin
from django.urls import path

from .import views




urlpatterns = [
     path('', views.home, name='home'),
    path('register/', views.register, name='register'),
    path('login/', views.login_page, name='login'),
    path('logout/', views.logout_user, name='logout'),

    path('dashboard/', views.dashboard, name='dashboard'),

 path("budget/", views.budget_trip, name="budget_trip"),
     
     
      
      path('about/', views.about, name='about'),
     path('help/', views.help, name='help'),
      
    path('explorer/', views.explorer, name='explorer'),
    path('india_destinations/', views.india_destinations, name='india_destinations'),

     path('api/top_destinations/<int:destination_id>/', views.top_destinations_api, name='top_destinations_api'),
       path("api/save_trip/", views.save_trip, name="save_trip"),
]   


