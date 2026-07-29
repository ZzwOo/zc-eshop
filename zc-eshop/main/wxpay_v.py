# coding:utf-8
__author__ = "ila"

from django.http import JsonResponse
from main import orders_v
from util.codes import *
from util import message as mes


def wxpay_prepay(request):
    """获取微信支付参数，复用 orders_create 逻辑"""
    return orders_v.orders_create(request)


def wxpay_notify(request):
    """微信支付异步通知"""
    return orders_v.orders_pay_notify(request)


def wxpay_refund(request):
    """订单退款"""
    return orders_v.orders_refund(request)


# 标准 CRUD 占位

def wxpay_page(request):
    return JsonResponse({"code": normal_code, "msg": mes.normal_code, "data": {"currPage": 1, "totalPage": 1, "total": 0, "pageSize": 10, "list": []}})


def wxpay_list(request):
    return wxpay_page(request)


def wxpay_lists(request):
    return wxpay_page(request)


def wxpay_info(request, id_):
    return JsonResponse({"code": normal_code, "msg": mes.normal_code, "data": {}})


def wxpay_detail(request, id_):
    return wxpay_info(request, id_)


def wxpay_save(request):
    return JsonResponse({"code": normal_code, "msg": mes.normal_code})


def wxpay_add(request):
    return wxpay_save(request)


def wxpay_update(request):
    return JsonResponse({"code": normal_code, "msg": mes.normal_code})


def wxpay_delete(request):
    return JsonResponse({"code": normal_code, "msg": mes.normal_code})


def wxpay_session(request):
    return JsonResponse({"code": error_code, "msg": "未登录"})


def wxpay_register(request):
    return JsonResponse({"code": error_code, "msg": "不支持"})


def wxpay_login(request):
    return JsonResponse({"code": error_code, "msg": "不支持"})


def wxpay_logout(request):
    return JsonResponse({"code": normal_code, "msg": "退出成功"})


def wxpay_resetPass(request):
    return JsonResponse({"code": error_code, "msg": "不支持"})


def wxpay_default(request):
    return JsonResponse({"code": normal_code, "msg": mes.normal_code, "data": []})


def wxpay_autoSort(request):
    return wxpay_page(request)


def wxpay_autoSort2(request):
    return wxpay_page(request)


def wxpay_thumbsup(request, id_):
    return JsonResponse({"code": error_code, "msg": "不支持"})


def wxpay_vote(request, id_):
    return JsonResponse({"code": error_code, "msg": "不支持"})


def wxpay_importExcel(request):
    return JsonResponse({"code": error_code, "msg": "不支持"})


def wxpay_sendemail(request):
    return JsonResponse({"code": error_code, "msg": "不支持"})


def wxpay_value(request, xColumnName, yColumnName, timeStatType=None):
    return JsonResponse({"code": normal_code, "msg": mes.normal_code, "data": []})


def wxpay_o_value(request, xColumnName, yColumnName):
    return JsonResponse({"code": normal_code, "msg": mes.normal_code, "data": []})


def wxpay_group(request, columnName):
    return JsonResponse({"code": normal_code, "msg": mes.normal_code, "data": []})


def wxpay_valueMul(request, xColumnName, timeStatType=None):
    return JsonResponse({"code": normal_code, "msg": mes.normal_code, "data": []})


def wxpay_o_valueMul(request, xColumnName):
    return JsonResponse({"code": normal_code, "msg": mes.normal_code, "data": []})
