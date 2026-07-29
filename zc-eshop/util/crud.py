# coding:utf-8
__author__ = "ila"

from django.http import JsonResponse
from util.codes import *
from util import message as mes


def page(model, request):
    req_dict = request.session.get("req_dict", {})
    msg = {"code": normal_code, "msg": mes.normal_code,
           "data": {"currPage": 1, "totalPage": 1, "total": 0, "pageSize": 10, "list": []}}
    msg['data']['list'], msg['data']['currPage'], msg['data']['totalPage'], msg['data']['total'], \
    msg['data']['pageSize'] = model.page(model, model, req_dict)
    return JsonResponse(msg)


def lists(model, request):
    return page(model, request)


def list_(model, request):
    return page(model, request)


def info(model, request, id_):
    data = model.getbyid(model, model, int(id_))
    if not data:
        return JsonResponse({"code": error_code, "msg": "记录不存在"})
    return JsonResponse({"code": normal_code, "msg": mes.normal_code, "data": data[0]})


def detail(model, request, id_):
    return info(model, request, id_)


def save(model, request):
    req_dict = request.session.get("req_dict", {})
    ret = model.createbyreq(model, model, req_dict)
    if ret:
        return JsonResponse({"code": crud_error_code, "msg": ret})
    return JsonResponse({"code": normal_code, "msg": mes.normal_code})


def add(model, request):
    return save(model, request)


def update(model, request):
    req_dict = request.session.get("req_dict", {})
    ret = model.updatebyparams(model, model, req_dict)
    if ret:
        return JsonResponse({"code": crud_error_code, "msg": ret})
    return JsonResponse({"code": normal_code, "msg": mes.normal_code})


def delete(model, request):
    req_dict = request.session.get("req_dict", {})
    ret = model.deletes(model, model, req_dict.get("ids"))
    if ret:
        return JsonResponse({"code": crud_error_code, "msg": ret})
    return JsonResponse({"code": normal_code, "msg": mes.normal_code})


def session(model, request):
    params = request.session.get("params", {})
    pk = params.get("id")
    if not pk:
        return JsonResponse({"code": error_code, "msg": "未登录"})
    return info(model, request, pk)


def default_response():
    return JsonResponse({"code": normal_code, "msg": mes.normal_code, "data": []})


def unsupported_response():
    return JsonResponse({"code": error_code, "msg": "不支持"})
