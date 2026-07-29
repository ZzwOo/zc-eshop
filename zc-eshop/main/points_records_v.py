# coding:utf-8
__author__ = "ila"

from django.http import JsonResponse
from main.models import points_records, users
from util.codes import *
from util import message as mes
import util.crud as crud


def _change_points(user_id, points_delta, reason, related_order_id=None):
    user_data = users.getbyid(users, users, int(user_id))
    if not user_data:
        return None, "用户不存在"
    balance = int(user_data[0].get("points_balance", 0))
    new_balance = balance + int(points_delta)
    if new_balance < 0:
        return None, "积分不足"
    users.updatebyparams(users, users, {"id": int(user_id), "points_balance": new_balance})
    record_params = {
        "user_id": int(user_id),
        "type": "earn" if int(points_delta) >= 0 else "spend",
        "points": int(points_delta),
        "reason": reason,
        "related_order_id": related_order_id,
        "balance_after": new_balance,
    }
    points_records.createbyreq(points_records, points_records, record_params)
    return new_balance, None


# 小程序：查看我的积分记录

def points_records_my_list(request):
    if request.method not in ["POST", "GET"]:
        return JsonResponse({"code": error_code, "msg": "不支持的请求方式"})
    params = request.session.get("params", {})
    user_id = params.get("id")
    if not user_id:
        return JsonResponse({"code": error_code, "msg": "未登录"})
    req_dict = request.session.get("req_dict", {})
    req_dict["user_id"] = user_id
    msg = {"code": normal_code, "msg": mes.normal_code,
           "data": {"currPage": 1, "totalPage": 1, "total": 0, "pageSize": 10, "list": []}}
    msg['data']['list'], msg['data']['currPage'], msg['data']['totalPage'], msg['data']['total'], \
    msg['data']['pageSize'] = points_records.page(points_records, points_records, req_dict)
    return JsonResponse(msg)


# 后台发放积分

def points_records_grant(request):
    if request.method not in ["POST", "GET"]:
        return JsonResponse({"code": error_code, "msg": "不支持的请求方式"})
    req_dict = request.session.get("req_dict", {})
    user_id = req_dict.get("user_id")
    points = req_dict.get("points")
    reason = req_dict.get("reason", "管理员发放")
    if not user_id or points is None:
        return JsonResponse({"code": error_code, "msg": "缺少 user_id 或 points"})
    new_balance, err = _change_points(user_id, points, reason)
    if err:
        return JsonResponse({"code": error_code, "msg": err})
    return JsonResponse({"code": normal_code, "msg": mes.normal_code, "data": {"balance": new_balance}})


# 标准 CRUD

def points_records_page(request):
    return crud.page(points_records, request)


def points_records_list(request):
    return crud.page(points_records, request)


def points_records_lists(request):
    return crud.page(points_records, request)


def points_records_info(request, id_):
    return crud.info(points_records, request, id_)


def points_records_detail(request, id_):
    return crud.detail(points_records, request, id_)


def points_records_save(request):
    return crud.save(points_records, request)


def points_records_add(request):
    return crud.add(points_records, request)


def points_records_update(request):
    return crud.update(points_records, request)


def points_records_delete(request):
    return crud.delete(points_records, request)


def points_records_session(request):
    return crud.session(points_records, request)


def points_records_register(request):
    return crud.unsupported_response()


def points_records_login(request):
    return crud.unsupported_response()


def points_records_logout(request):
    return JsonResponse({"code": normal_code, "msg": "退出成功"})


def points_records_resetPass(request):
    return crud.unsupported_response()


def points_records_default(request):
    return crud.default_response()


def points_records_autoSort(request):
    return points_records_page(request)


def points_records_autoSort2(request):
    return points_records_page(request)


def points_records_thumbsup(request, id_):
    return crud.unsupported_response()


def points_records_vote(request, id_):
    return crud.unsupported_response()


def points_records_importExcel(request):
    return crud.unsupported_response()


def points_records_sendemail(request):
    return crud.unsupported_response()


def points_records_value(request, xColumnName, yColumnName, timeStatType=None):
    return crud.default_response()


def points_records_o_value(request, xColumnName, yColumnName):
    return crud.default_response()


def points_records_group(request, columnName):
    return crud.default_response()


def points_records_valueMul(request, xColumnName, timeStatType=None):
    return crud.default_response()


def points_records_o_valueMul(request, xColumnName):
    return crud.default_response()
