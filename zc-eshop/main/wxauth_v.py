# coding:utf-8
__author__ = "ila"

import base64
import requests
from django.http import JsonResponse

from main.models import users
from util.auth import Auth
from util.codes import *
from util import message as mes
from dj2.settings import WECHAT_APPID, WECHAT_APPSECRET, WECHAT_MOCK


def _build_token(user_dict):
    encode_dict = {"tablename": "users", "params": user_dict}
    encode_str = base64.b64encode(str(encode_dict).encode("utf-8"))
    return encode_str.decode('utf-8')


def _get_or_create_user(openid, phone=None, nickname=None, avatar=None):
    data = users.getbyparams(users, users, {"openid": openid})
    if data:
        user = data[0]
        updates = {}
        if phone and user.get('phone') != phone:
            updates['phone'] = phone
        if nickname and user.get('nickname') != nickname:
            updates['nickname'] = nickname
        if avatar and user.get('avatar') != avatar:
            updates['avatar'] = avatar
        if updates:
            updates['id'] = user['id']
            users.updatebyparams(users, users, updates)
            user.update(updates)
        return user
    params = {
        "openid": openid,
        "phone": phone or "",
        "nickname": nickname or "",
        "avatar": avatar or "",
        "points_balance": 0,
        "is_admin": 0,
        "status": 1,
    }
    users.createbyreq(users, users, params)
    data = users.getbyparams(users, users, {"openid": openid})
    return data[0] if data else None


def wxauth_login(request):
    if request.method not in ["POST", "GET"]:
        return JsonResponse({"code": error_code, "msg": "不支持的请求方式"})

    req_dict = request.session.get("req_dict", {})
    code = req_dict.get("code")
    phone = req_dict.get("phone", "")
    nickname = req_dict.get("nickname", "")
    avatar = req_dict.get("avatar", "")

    # mock 模式：前端无 appsecret 或本地测试时使用
    if WECHAT_MOCK or not WECHAT_APPSECRET or WECHAT_APPSECRET == 'placeholder_replace_me':
        openid = "mock_" + (code or "openid")
    else:
        if not code:
            return JsonResponse({"code": error_code, "msg": "缺少 code"})
        url = "https://api.weixin.qq.com/sns/jscode2session"
        params = {
            "appid": WECHAT_APPID,
            "secret": WECHAT_APPSECRET,
            "js_code": code,
            "grant_type": "authorization_code",
        }
        try:
            resp = requests.get(url, params=params, timeout=10)
            wx_data = resp.json()
        except Exception as e:
            return JsonResponse({"code": error_code, "msg": "微信接口调用失败: {}".format(e)})
        if wx_data.get("errcode"):
            return JsonResponse({"code": error_code, "msg": "微信登录失败: {}".format(wx_data.get("errmsg"))})
        openid = wx_data.get("openid")
        if not openid:
            return JsonResponse({"code": error_code, "msg": "无法获取 openid"})

    user = _get_or_create_user(openid, phone, nickname, avatar)
    if not user:
        return JsonResponse({"code": crud_error_code, "msg": "创建用户失败"})

    token = _build_token({"id": user.get("id"), "openid": user.get("openid")})
    return JsonResponse({
        "code": normal_code,
        "msg": mes.normal_code,
        "token": token,
        "id": user.get("id"),
        "data": user,
    })


def wxauth_me(request):
    """获取当前登录用户信息"""
    if request.method not in ["POST", "GET"]:
        return JsonResponse({"code": error_code, "msg": "不支持的请求方式"})
    params = request.session.get("params", {})
    user_id = params.get("id")
    if not user_id:
        return JsonResponse({"code": error_code, "msg": "未登录"})
    data = users.getbyid(users, users, int(user_id))
    if not data:
        return JsonResponse({"code": error_code, "msg": "用户不存在"})
    return JsonResponse({"code": normal_code, "msg": mes.normal_code, "data": data[0]})


# 标准 CRUD 占位函数，用于 admin 后台

def wxauth_page(request):
    if request.method not in ["POST", "GET"]:
        return JsonResponse({"code": error_code, "msg": "不支持的请求方式"})
    req_dict = request.session.get("req_dict", {})
    msg = {"code": normal_code, "msg": mes.normal_code,
           "data": {"currPage": 1, "totalPage": 1, "total": 0, "pageSize": 10, "list": []}}
    msg['data']['list'], msg['data']['currPage'], msg['data']['totalPage'], msg['data']['total'], \
    msg['data']['pageSize'] = users.page(users, users, req_dict)
    return JsonResponse(msg)


def wxauth_list(request):
    return wxauth_page(request)


def wxauth_lists(request):
    return wxauth_page(request)


def wxauth_save(request):
    return wxauth_login(request)


def wxauth_add(request):
    return wxauth_login(request)


def wxauth_info(request, id_):
    if request.method not in ["POST", "GET"]:
        return JsonResponse({"code": error_code, "msg": "不支持的请求方式"})
    data = users.getbyid(users, users, int(id_))
    if not data:
        return JsonResponse({"code": error_code, "msg": "用户不存在"})
    return JsonResponse({"code": normal_code, "msg": mes.normal_code, "data": data[0]})


def wxauth_detail(request, id_):
    return wxauth_info(request, id_)


def wxauth_update(request):
    if request.method not in ["POST", "GET"]:
        return JsonResponse({"code": error_code, "msg": "不支持的请求方式"})
    req_dict = request.session.get("req_dict", {})
    params = request.session.get("params", {})
    user_id = req_dict.get("id") or params.get("id")
    if not user_id:
        return JsonResponse({"code": error_code, "msg": "未登录"})
    allowed = {"nickname", "avatar", "phone"}
    updates = {k: v for k, v in req_dict.items() if k in allowed}
    updates['id'] = int(user_id)
    ret = users.updatebyparams(users, users, updates)
    if ret:
        return JsonResponse({"code": crud_error_code, "msg": ret})
    return JsonResponse({"code": normal_code, "msg": mes.normal_code})


def wxauth_delete(request):
    if request.method not in ["POST", "GET"]:
        return JsonResponse({"code": error_code, "msg": "不支持的请求方式"})
    req_dict = request.session.get("req_dict", {})
    ret = users.deletes(users, users, req_dict.get("ids"))
    if ret:
        return JsonResponse({"code": crud_error_code, "msg": ret})
    return JsonResponse({"code": normal_code, "msg": mes.normal_code})


def wxauth_session(request):
    return wxauth_me(request)


def wxauth_register(request):
    return wxauth_login(request)


def wxauth_logout(request):
    return JsonResponse({"code": normal_code, "msg": "退出成功"})


def wxauth_resetPass(request):
    return JsonResponse({"code": error_code, "msg": "小程序用户不支持重置密码"})


def wxauth_default(request):
    return JsonResponse({"code": normal_code, "msg": mes.normal_code, "data": []})


def wxauth_autoSort(request):
    return wxauth_page(request)


def wxauth_autoSort2(request):
    return wxauth_page(request)


def wxauth_thumbsup(request, id_):
    return JsonResponse({"code": error_code, "msg": "不支持"})


def wxauth_vote(request, id_):
    return JsonResponse({"code": error_code, "msg": "不支持"})


def wxauth_importExcel(request):
    return JsonResponse({"code": error_code, "msg": "不支持"})


def wxauth_sendemail(request):
    return JsonResponse({"code": error_code, "msg": "不支持"})


def wxauth_value(request, xColumnName, yColumnName, timeStatType=None):
    return JsonResponse({"code": normal_code, "msg": mes.normal_code, "data": []})


def wxauth_o_value(request, xColumnName, yColumnName):
    return JsonResponse({"code": normal_code, "msg": mes.normal_code, "data": []})


def wxauth_group(request, columnName):
    return JsonResponse({"code": normal_code, "msg": mes.normal_code, "data": []})


def wxauth_valueMul(request, xColumnName, timeStatType=None):
    return JsonResponse({"code": normal_code, "msg": mes.normal_code, "data": []})


def wxauth_o_valueMul(request, xColumnName):
    return JsonResponse({"code": normal_code, "msg": mes.normal_code, "data": []})
