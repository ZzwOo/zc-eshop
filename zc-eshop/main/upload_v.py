# coding:utf-8
__author__ = "ila"

import os
import time
import random
from django.http import JsonResponse
from django.conf import settings

from util.codes import *
from util import message as mes


def _save_file(f, sub_dir):
    ext = os.path.splitext(f.name)[1].lower()
    if ext not in ['.jpg', '.jpeg', '.png', '.gif', '.webp', '.mp4', '.pdf']:
        return None, "不支持的文件类型"
    filename = "{}_{}{}".format(int(time.time() * 1000), random.randint(1000, 9999), ext)
    save_dir = os.path.join(settings.MEDIA_ROOT, sub_dir)
    if not os.path.exists(save_dir):
        os.makedirs(save_dir)
    save_path = os.path.join(save_dir, filename)
    with open(save_path, 'wb+') as dest:
        for chunk in f.chunks():
            dest.write(chunk)
    url = "{}/media/{}/{}".format(settings.MEDIA_URL.rstrip('/'), sub_dir, filename)
    return url, None


def upload_image(request):
    if request.method not in ["POST", "GET"]:
        return JsonResponse({"code": error_code, "msg": "不支持的请求方式"})
    if not request.FILES:
        return JsonResponse({"code": error_code, "msg": "未上传文件"})
    f = list(request.FILES.values())[0]
    url, err = _save_file(f, "upload")
    if err:
        return JsonResponse({"code": error_code, "msg": err})
    return JsonResponse({"code": normal_code, "msg": mes.normal_code, "file": url, "url": url})


# 标准 CRUD 占位

def upload_page(request):
    return JsonResponse({"code": normal_code, "msg": mes.normal_code, "data": {"currPage": 1, "totalPage": 1, "total": 0, "pageSize": 10, "list": []}})


def upload_list(request):
    return upload_page(request)


def upload_lists(request):
    return upload_page(request)


def upload_info(request, id_):
    return JsonResponse({"code": normal_code, "msg": mes.normal_code, "data": {}})


def upload_detail(request, id_):
    return upload_info(request, id_)


def upload_save(request):
    return upload_image(request)


def upload_add(request):
    return upload_image(request)


def upload_update(request):
    return JsonResponse({"code": error_code, "msg": "不支持"})


def upload_delete(request):
    return JsonResponse({"code": error_code, "msg": "不支持"})


def upload_session(request):
    return JsonResponse({"code": error_code, "msg": "未登录"})


def upload_register(request):
    return JsonResponse({"code": error_code, "msg": "不支持"})


def upload_login(request):
    return JsonResponse({"code": error_code, "msg": "不支持"})


def upload_logout(request):
    return JsonResponse({"code": normal_code, "msg": "退出成功"})


def upload_resetPass(request):
    return JsonResponse({"code": error_code, "msg": "不支持"})


def upload_default(request):
    return JsonResponse({"code": normal_code, "msg": mes.normal_code, "data": []})


def upload_autoSort(request):
    return upload_page(request)


def upload_autoSort2(request):
    return upload_page(request)


def upload_thumbsup(request, id_):
    return JsonResponse({"code": error_code, "msg": "不支持"})


def upload_vote(request, id_):
    return JsonResponse({"code": error_code, "msg": "不支持"})


def upload_importExcel(request):
    return JsonResponse({"code": error_code, "msg": "不支持"})


def upload_sendemail(request):
    return JsonResponse({"code": error_code, "msg": "不支持"})


def upload_value(request, xColumnName, yColumnName, timeStatType=None):
    return JsonResponse({"code": normal_code, "msg": mes.normal_code, "data": []})


def upload_o_value(request, xColumnName, yColumnName):
    return JsonResponse({"code": normal_code, "msg": mes.normal_code, "data": []})


def upload_group(request, columnName):
    return JsonResponse({"code": normal_code, "msg": mes.normal_code, "data": []})


def upload_valueMul(request, xColumnName, timeStatType=None):
    return JsonResponse({"code": normal_code, "msg": mes.normal_code, "data": []})


def upload_o_valueMul(request, xColumnName):
    return JsonResponse({"code": normal_code, "msg": mes.normal_code, "data": []})
