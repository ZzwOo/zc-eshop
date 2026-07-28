# coding:utf-8
"""
基于 threading.local 的简单请求线程本地存储。
替代老旧的 django-threadlocals，兼容 Django 5.x / Python 3.13。
"""
import threading

_thread_locals = threading.local()


def get_current_request():
    """获取当前线程的请求对象，如果没有则返回 None。"""
    return getattr(_thread_locals, "request", None)


def set_current_request(request):
    """设置当前线程的请求对象。"""
    _thread_locals.request = request


def clear_current_request():
    """清理当前线程的请求对象。"""
    if hasattr(_thread_locals, "request"):
        del _thread_locals.request
