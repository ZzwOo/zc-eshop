# coding:utf-8
__author__ = "ila"

from django.http import JsonResponse
from main.models import rewards
from util.codes import *
from util import message as mes
import util.crud as crud


def rewards_page(request):
    return crud.page(rewards, request)


def rewards_list(request):
    return crud.page(rewards, request)


def rewards_lists(request):
    return crud.page(rewards, request)


def rewards_info(request, id_):
    return crud.info(rewards, request, id_)


def rewards_detail(request, id_):
    return crud.detail(rewards, request, id_)


def rewards_save(request):
    return crud.save(rewards, request)


def rewards_add(request):
    return crud.add(rewards, request)


def rewards_update(request):
    return crud.update(rewards, request)


def rewards_delete(request):
    return crud.delete(rewards, request)


def rewards_session(request):
    return crud.session(rewards, request)


def rewards_register(request):
    return crud.unsupported_response()


def rewards_login(request):
    return crud.unsupported_response()


def rewards_logout(request):
    return JsonResponse({"code": normal_code, "msg": "退出成功"})


def rewards_resetPass(request):
    return crud.unsupported_response()


def rewards_default(request):
    return crud.default_response()


def rewards_autoSort(request):
    return rewards_page(request)


def rewards_autoSort2(request):
    return rewards_page(request)


def rewards_thumbsup(request, id_):
    return crud.unsupported_response()


def rewards_vote(request, id_):
    return crud.unsupported_response()


def rewards_importExcel(request):
    return crud.unsupported_response()


def rewards_sendemail(request):
    return crud.unsupported_response()


def rewards_value(request, xColumnName, yColumnName, timeStatType=None):
    return crud.default_response()


def rewards_o_value(request, xColumnName, yColumnName):
    return crud.default_response()


def rewards_group(request, columnName):
    return crud.default_response()


def rewards_valueMul(request, xColumnName, timeStatType=None):
    return crud.default_response()


def rewards_o_valueMul(request, xColumnName):
    return crud.default_response()
