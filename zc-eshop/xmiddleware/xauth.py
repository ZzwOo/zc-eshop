#coding:utf-8
__author__ = "ila"

from django.http import JsonResponse
from django.apps import apps

from util.auth import Auth
from util.codes import *
from dj2.settings import SCHEMA_NAME as schemaName


class XauthMiddleware:
    def __init__(self, get_response):
        self.get_response = get_response

    def __call__(self, request):
        fullPath = request.get_full_path()
        print("fullPath===============>", fullPath)

        if request.method == 'GET':
            filterList = [
                "/index",
                "/favicon.ico",
                "/login",
                "/register",
                '.js',
                ".css",
                ".jpg",
                ".jpeg",
                ".png",
                ".gif",
                ".mp4",
                'mp3',
                ".ttf",
                ".wotf",
                ".woff",
                ".woff2",
                ".otf",
                ".eot",
                ".svg",
                ".csv",
                ".xls",
                ".xlsx",
                ".doc",
                ".docx",
                ".ppt",
                ".pptx",
                ".html",
                ".htm",
                "detail",
                "/forum/flist",
                "/forum/list",
                "/admin",
                "/xadmin",
                "/file/download",
                "/{}/remind/".format(schemaName),
                "/{}/option/".format(schemaName),
                "/{}/rewards/list".format(schemaName),
                "/{}/banners/list".format(schemaName),
                "/{}/rewards/lists".format(schemaName),
                "/{}/banners/lists".format(schemaName),
                "/{}/rewards/info/".format(schemaName),
                "/{}/banners/info/".format(schemaName),
                "resetPass",
                "updateBrowseDuration",
            ]

            allModels = apps.get_app_config('main').get_models()
            for m in allModels:
                try:
                    foreEndList = m.__foreEndList__
                except Exception:
                    foreEndList = None
                if foreEndList is not None and foreEndList != "前要登":
                    filterList.append("/{}/sendemail".format(m.__tablename__))
                    filterList.append("/{}/list".format(m.__tablename__))

            auth = True

            if fullPath == '/':
                pass
            else:
                for i in filterList:
                    if i in fullPath:
                        auth = False
                if auth is True:
                    result = Auth.identify(Auth, request)
                    if result.get('code') != normal_code:
                        pass

        elif request.method == 'POST':
            post_list = [
                '/{}/defaultuser/register'.format(schemaName),
                '/{}/defaultuser/login'.format(schemaName),
                '/{}/admin_user/register'.format(schemaName),
                '/{}/admin_user/login'.format(schemaName),
                '/{}/users/login'.format(schemaName),
                '/{}/wxauth/login'.format(schemaName),
                '/{}/wxauth/mock_login'.format(schemaName),
                '/{}/rewards/list'.format(schemaName),
                '/{}/banners/list'.format(schemaName),
                '/{}/rewards/lists'.format(schemaName),
                '/{}/banners/lists'.format(schemaName),
                '/{}/file/upload'.format(schemaName),
                '/{}/wxpay/notify'.format(schemaName),
                "/{}/file/upload".format(schemaName),
                "/update"
            ]
            if fullPath not in post_list and "register" not in fullPath and "login" not in fullPath and "faceLogin" not in fullPath and "update" not in fullPath and "upload" not in fullPath and "notify" not in fullPath:
                result = Auth.identify(Auth, request)
                if result.get('code') != normal_code:
                    print('jwt auth fail')
                    return JsonResponse(result)

        response = self.get_response(request)
        return response
