# coding:utf-8
"""
Django 新风格中间件：把当前请求保存到线程本地存储。
兼容 Django 5.x / Python 3.13，不再依赖 MiddlewareMixin。
"""
from .threadlocal import set_current_request, clear_current_request


class ThreadLocalMiddleware:
    def __init__(self, get_response):
        self.get_response = get_response

    def __call__(self, request):
        set_current_request(request)
        try:
            response = self.get_response(request)
        finally:
            clear_current_request()
        return response
