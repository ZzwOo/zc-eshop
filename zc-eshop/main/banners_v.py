# coding:utf-8
__author__ = "ila"

from django.http import JsonResponse
from main.models import banners
from util.codes import *
from util import message as mes
import util.crud as crud


def banners_page(request):
    return crud.page(banners, request)


def banners_list(request):
    return crud.page(banners, request)


def banners_lists(request):
    return crud.page(banners, request)


def banners_info(request, id_):
    return crud.info(banners, request, id_)


def banners_detail(request, id_):
    return crud.detail(banners, request, id_)


def banners_save(request):
    return crud.save(banners, request)


def banners_add(request):
    return crud.add(banners, request)


def banners_update(request):
    return crud.update(banners, request)


def banners_delete(request):
    return crud.delete(banners, request)


def banners_session(request):
    return crud.session(banners, request)


def banners_register(request):
    return crud.unsupported_response()


def banners_login(request):
    return crud.unsupported_response()


def banners_logout(request):
    return JsonResponse({"code": normal_code, "msg": "退出成功"})


def banners_resetPass(request):
    return crud.unsupported_response()


def banners_default(request):
    return crud.default_response()


def banners_autoSort(request):
    return banners_page(request)


def banners_autoSort2(request):
    return banners_page(request)


def banners_thumbsup(request, id_):
    return crud.unsupported_response()


def banners_vote(request, id_):
    return crud.unsupported_response()


def banners_importExcel(request):
    return crud.unsupported_response()


def banners_sendemail(request):
    return crud.unsupported_response()


def banners_value(request, xColumnName, yColumnName, timeStatType=None):
    return crud.default_response()


def banners_o_value(request, xColumnName, yColumnName):
    return crud.default_response()


def banners_group(request, columnName):
    return crud.default_response()


def banners_valueMul(request, xColumnName, timeStatType=None):
    return crud.default_response()


def banners_o_valueMul(request, xColumnName):
    return crud.default_response()
