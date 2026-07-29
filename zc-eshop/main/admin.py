from django.contrib import admin

from django.apps import apps, AppConfig

from dj2.settings import SCHEMA_NAME as schemaName
from main.admin_user_model import admin_user
from main.config_model import config

try:
    from main.models import *
except:
    pass

admin.site.site_title = schemaName
admin.site.site_header = schemaName
admin.site.index_title = schemaName

allModels = apps.get_app_config('main').get_models()

for ind, model in enumerate(allModels):

    class modelsite(admin.ModelAdmin):
        list_display = []
        for col in model._meta.fields:
            list_display.append(col.name)

        search_fields = list_display


    admin.site.register(model, modelsite)
