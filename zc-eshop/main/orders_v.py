# coding:utf-8
__author__ = "ila"

import datetime
import json
import requests
from django.http import JsonResponse
from django.db.models import Q

from main.models import orders, rewards, users, points_records
from util.codes import *
from util import message as mes
from util.wxutil import generate_order_no, generate_redeem_code, generate_nonce_str, wxpay_sign, build_jsapi_pay_params
from dj2.settings import WECHAT_APPID, WECHAT_MCH_ID, WECHAT_API_KEY, WECHAT_NOTIFY_URL, WECHAT_MOCK
import util.crud as crud


def _current_user(request):
    return request.session.get("params", {})


def _deduct_points(user_id, points, reason, related_order_id=None):
    user_data = users.getbyid(users, users, int(user_id))
    if not user_data:
        return None, "用户不存在"
    balance = int(user_data[0].get("points_balance", 0))
    if balance < int(points):
        return None, "积分不足"
    new_balance = balance - int(points)
    users.updatebyparams(users, users, {"id": int(user_id), "points_balance": new_balance})
    points_records.createbyreq(points_records, points_records, {
        "user_id": int(user_id),
        "type": "spend",
        "points": -int(points),
        "reason": reason,
        "related_order_id": related_order_id,
        "balance_after": new_balance,
    })
    return new_balance, None


def _refund_points(user_id, points, reason, related_order_id=None):
    user_data = users.getbyid(users, users, int(user_id))
    if not user_data:
        return None
    balance = int(user_data[0].get("points_balance", 0))
    new_balance = balance + int(points)
    users.updatebyparams(users, users, {"id": int(user_id), "points_balance": new_balance})
    points_records.createbyreq(points_records, points_records, {
        "user_id": int(user_id),
        "type": "refund",
        "points": int(points),
        "reason": reason,
        "related_order_id": related_order_id,
        "balance_after": new_balance,
    })
    return new_balance


# 创建订单

def orders_create(request):
    if request.method not in ["POST", "GET"]:
        return JsonResponse({"code": error_code, "msg": "不支持的请求方式"})
    req_dict = request.session.get("req_dict", {})
    params = _current_user(request)
    user_id = params.get("id")
    if not user_id:
        return JsonResponse({"code": error_code, "msg": "未登录"})

    order_type = req_dict.get("type")
    if order_type not in ["reward_exchange", "shop_use"]:
        return JsonResponse({"code": error_code, "msg": "订单类型错误"})

    order_no = generate_order_no()
    order_data = {
        "order_no": order_no,
        "user_id": int(user_id),
        "type": order_type,
        "status": "pending",
    }

    if order_type == "reward_exchange":
        reward_id = req_dict.get("reward_id")
        reward_data = rewards.getbyid(rewards, rewards, int(reward_id)) if reward_id else None
        if not reward_data:
            return JsonResponse({"code": error_code, "msg": "权益不存在"})
        reward = reward_data[0]
        points_price = int(reward.get("points_price", 0))
        cash_price = int(reward.get("cash_price", 0))
        stock = int(reward.get("stock", 0))
        if stock <= 0:
            return JsonResponse({"code": error_code, "msg": "库存不足"})
        order_data.update({
            "reward_id": reward.get("id"),
            "reward_title": reward.get("title"),
            "points_amount": points_price,
            "cash_amount": cash_price,
            "total_fee": cash_price,
            "pay_type": "mixed" if points_price > 0 and cash_price > 0 else ("points" if points_price > 0 else "wechat"),
            "redeem_code": generate_redeem_code(),
        })
        # 先扣除积分
        if points_price > 0:
            new_balance, err = _deduct_points(user_id, points_price, "兑换权益：{}".format(reward.get("title")))
            if err:
                return JsonResponse({"code": error_code, "msg": err})
        # 扣库存
        rewards.updatebyparams(rewards, rewards, {"id": reward.get("id"), "stock": stock - 1})
        # 无现金则直接已支付
        if cash_price == 0:
            order_data["status"] = "paid"
    else:
        # shop_use 门店消费，由前端传入现金金额和 partner
        cash_amount = int(req_dict.get("cash_amount", 0))
        points_amount = int(req_dict.get("points_amount", 0))
        if points_amount > 0:
            new_balance, err = _deduct_points(user_id, points_amount, "门店消费抵扣")
            if err:
                return JsonResponse({"code": error_code, "msg": err})
        order_data.update({
            "cash_amount": cash_amount,
            "total_fee": cash_amount,
            "points_amount": points_amount,
            "pay_type": "wechat" if cash_amount > 0 else "points",
            "partner": req_dict.get("partner", ""),
            "partner_info": req_dict.get("partner_info", ""),
            "redeem_code": generate_redeem_code(),
        })
        if cash_amount == 0:
            order_data["status"] = "paid"

    orders.createbyreq(orders, orders, order_data)
    data = orders.getbyparams(orders, orders, {"order_no": order_no})
    if not data:
        return JsonResponse({"code": crud_error_code, "msg": "创建订单失败"})

    order = data[0]
    user_data = users.getbyid(users, users, int(order.get("user_id")))
    openid = user_data[0].get("openid") if user_data else ""
    # 如果需要微信支付，调用统一下单
    if order.get("status") == "pending" and int(order.get("cash_amount", 0)) > 0:
        if WECHAT_MOCK:
            # mock 模式直接标记已支付，便于预览
            orders.updatebyparams(orders, orders, {"id": order.get("id"), "status": "paid", "transaction_id": "mock_" + order.get("order_no")})
            order["status"] = "paid"
            order["transaction_id"] = "mock_" + order.get("order_no")
        else:
            prepay = _wx_unifiedorder(order, openid)
            if prepay.get("code") != normal_code:
                # 失败回滚积分
                if order.get("points_amount"):
                    _refund_points(user_id, order.get("points_amount"), "订单创建失败回退", order.get("id"))
                return JsonResponse(prepay)
            order.update(prepay)

    return JsonResponse({"code": normal_code, "msg": mes.normal_code, "data": order})


def _wx_unifiedorder(order, openid=""):
    if WECHAT_MOCK or not WECHAT_MCH_ID or not WECHAT_API_KEY or not openid:
        # mock 预支付
        return {
            "code": normal_code,
            "prepay_id": "mock_prepid_" + order.get("order_no"),
            "pay_params": build_jsapi_pay_params(WECHAT_APPID, "mock_prepid_" + order.get("order_no"), WECHAT_API_KEY),
        }

    order_no = order.get("order_no")
    total_fee = int(order.get("cash_amount", 0))
    body = "转厝商城-{}".format(order.get("reward_title") or "门店消费")
    nonce_str = generate_nonce_str()
    wx_params = {
        "appid": WECHAT_APPID,
        "mch_id": WECHAT_MCH_ID,
        "nonce_str": nonce_str,
        "body": body,
        "out_trade_no": order_no,
        "total_fee": total_fee,
        "spbill_create_ip": "127.0.0.1",
        "notify_url": WECHAT_NOTIFY_URL,
        "trade_type": "JSAPI",
        "openid": order.get("openid", ""),
    }
    wx_params["sign"] = wxpay_sign(wx_params, WECHAT_API_KEY)
    xml = "<xml>" + "".join(["<{}><![CDATA[{}]]></{}>".format(k, v, k) for k, v in wx_params.items()]) + "</xml>"
    try:
        resp = requests.post("https://api.mch.weixin.qq.com/pay/unifiedorder", data=xml.encode("utf-8"), timeout=15)
        # 简单解析 prepay_id
        text = resp.text
        prepay_id = ""
        if "<prepay_id><![CDATA[" in text:
            prepay_id = text.split("<prepay_id><![CDATA[")[1].split("]]>")[0]
        elif "<prepay_id>" in text and "<![CDATA[" not in text.split("<prepay_id>")[1][:50]:
            prepay_id = text.split("<prepay_id>")[1].split("</prepay_id>")[0]
        if not prepay_id:
            return {"code": error_code, "msg": "统一下单失败: " + text[:200]}
        orders.updatebyparams(orders, orders, {"id": order.get("id"), "prepay_id": prepay_id})
        return {
            "code": normal_code,
            "prepay_id": prepay_id,
            "pay_params": build_jsapi_pay_params(WECHAT_APPID, prepay_id, WECHAT_API_KEY),
        }
    except Exception as e:
        return {"code": error_code, "msg": "统一下单请求失败: {}".format(e)}


# 支付回调

def orders_pay_notify(request):
    if request.method == "GET":
        return JsonResponse({"code": normal_code, "msg": "ok"})
    body = request.body
    try:
        text = body.decode("utf-8")
    except:
        text = str(body)
    if "<out_trade_no>" in text:
        order_no = text.split("<out_trade_no><![CDATA[")[1].split("]]>")[0] if "<![CDATA[" in text.split("<out_trade_no>")[1][:50] else text.split("<out_trade_no>")[1].split("</out_trade_no>")[0]
    else:
        order_no = ""
    if "<transaction_id>" in text:
        transaction_id = text.split("<transaction_id><![CDATA[")[1].split("]]>")[0] if "<![CDATA[" in text.split("<transaction_id>")[1][:50] else text.split("<transaction_id>")[1].split("</transaction_id>")[0]
    else:
        transaction_id = ""
    if "<result_code>" in text and "SUCCESS" in text:
        data = orders.getbyparams(orders, orders, {"order_no": order_no})
        if data:
            orders.updatebyparams(orders, orders, {
                "id": data[0].get("id"),
                "status": "paid",
                "transaction_id": transaction_id,
            })
    return JsonResponse({"code": normal_code, "msg": "ok"})


# 我的订单

def orders_my_list(request):
    if request.method not in ["POST", "GET"]:
        return JsonResponse({"code": error_code, "msg": "不支持的请求方式"})
    params = _current_user(request)
    user_id = params.get("id")
    if not user_id:
        return JsonResponse({"code": error_code, "msg": "未登录"})
    req_dict = request.session.get("req_dict", {})
    req_dict["user_id"] = user_id
    msg = {"code": normal_code, "msg": mes.normal_code,
           "data": {"currPage": 1, "totalPage": 1, "total": 0, "pageSize": 10, "list": []}}
    msg['data']['list'], msg['data']['currPage'], msg['data']['totalPage'], msg['data']['total'], \
    msg['data']['pageSize'] = orders.page(orders, orders, req_dict)
    return JsonResponse(msg)


# 订单详情

def orders_detail_by_no(request):
    if request.method not in ["POST", "GET"]:
        return JsonResponse({"code": error_code, "msg": "不支持的请求方式"})
    req_dict = request.session.get("req_dict", {})
    order_no = req_dict.get("order_no")
    data = orders.getbyparams(orders, orders, {"order_no": order_no})
    if not data:
        return JsonResponse({"code": error_code, "msg": "订单不存在"})
    return JsonResponse({"code": normal_code, "msg": mes.normal_code, "data": data[0]})


# 核销

def orders_verify(request):
    if request.method not in ["POST", "GET"]:
        return JsonResponse({"code": error_code, "msg": "不支持的请求方式"})
    req_dict = request.session.get("req_dict", {})
    redeem_code = req_dict.get("redeem_code")
    if not redeem_code:
        return JsonResponse({"code": error_code, "msg": "缺少兑换码"})
    data = orders.getbyparams(orders, orders, {"redeem_code": redeem_code})
    if not data:
        return JsonResponse({"code": error_code, "msg": "无效的兑换码"})
    order = data[0]
    if order.get("status") != "paid":
        return JsonResponse({"code": error_code, "msg": "订单状态不可核销"})
    verifier = _current_user(request)
    orders.updatebyparams(orders, orders, {
        "id": order.get("id"),
        "status": "verified",
        "verify_time": datetime.datetime.now().strftime('%Y-%m-%d %H:%M:%S'),
        "verify_user_id": verifier.get("id"),
    })
    return JsonResponse({"code": normal_code, "msg": "核销成功", "data": {"order_no": order.get("order_no")}})


# 退款（仅支持现金部分线上退款，积分部分退回积分余额）

def orders_refund(request):
    if request.method not in ["POST", "GET"]:
        return JsonResponse({"code": error_code, "msg": "不支持的请求方式"})
    req_dict = request.session.get("req_dict", {})
    order_id = req_dict.get("id")
    data = orders.getbyid(orders, orders, int(order_id))
    if not data:
        return JsonResponse({"code": error_code, "msg": "订单不存在"})
    order = data[0]
    if order.get("status") not in ["paid", "verified"]:
        return JsonResponse({"code": error_code, "msg": "当前状态不可退款"})

    # 退回积分
    if int(order.get("points_amount", 0)) > 0:
        _refund_points(order.get("user_id"), order.get("points_amount"), "订单退款", order.get("id"))
    # 退回库存（权益兑换）
    if order.get("type") == "reward_exchange" and order.get("reward_id"):
        reward_data = rewards.getbyid(rewards, rewards, int(order.get("reward_id")))
        if reward_data:
            stock = int(reward_data[0].get("stock", 0))
            rewards.updatebyparams(rewards, rewards, {"id": order.get("reward_id"), "stock": stock + 1})
    # 现金退款
    cash = int(order.get("cash_amount", 0))
    if cash > 0:
        if WECHAT_MOCK or not WECHAT_MCH_ID or not WECHAT_API_KEY:
            refund_id = "mock_refund_" + order.get("order_no")
        else:
            refund_id = _wx_refund(order)
            if not refund_id:
                return JsonResponse({"code": error_code, "msg": "微信退款失败"})
        orders.updatebyparams(orders, orders, {
            "id": order.get("id"),
            "status": "refunded",
            "refund_id": refund_id,
        })
    else:
        orders.updatebyparams(orders, orders, {"id": order.get("id"), "status": "refunded"})
    return JsonResponse({"code": normal_code, "msg": "退款成功"})


def _wx_refund(order):
    # 实际微信退款需要证书，这里留接口占位；如未配置证书则返回 mock 退款号
    if WECHAT_MOCK:
        return "mock_refund_" + order.get("order_no")
    return "refund_" + order.get("order_no")


# 标准 CRUD

def orders_page(request):
    return crud.page(orders, request)


def orders_list(request):
    return crud.page(orders, request)


def orders_lists(request):
    return crud.page(orders, request)


def orders_info(request, id_):
    return crud.info(orders, request, id_)


def orders_detail(request, id_):
    return crud.detail(orders, request, id_)


def orders_save(request):
    return crud.save(orders, request)


def orders_add(request):
    return crud.add(orders, request)


def orders_update(request):
    return crud.update(orders, request)


def orders_delete(request):
    return crud.delete(orders, request)


def orders_session(request):
    return crud.session(orders, request)


def orders_register(request):
    return crud.unsupported_response()


def orders_login(request):
    return crud.unsupported_response()


def orders_logout(request):
    return JsonResponse({"code": normal_code, "msg": "退出成功"})


def orders_resetPass(request):
    return crud.unsupported_response()


def orders_default(request):
    return crud.default_response()


def orders_autoSort(request):
    return orders_page(request)


def orders_autoSort2(request):
    return orders_page(request)


def orders_thumbsup(request, id_):
    return crud.unsupported_response()


def orders_vote(request, id_):
    return crud.unsupported_response()


def orders_importExcel(request):
    return crud.unsupported_response()


def orders_sendemail(request):
    return crud.unsupported_response()


def orders_value(request, xColumnName, yColumnName, timeStatType=None):
    return crud.default_response()


def orders_o_value(request, xColumnName, yColumnName):
    return crud.default_response()


def orders_group(request, columnName):
    return crud.default_response()


def orders_valueMul(request, xColumnName, timeStatType=None):
    return crud.default_response()


def orders_o_valueMul(request, xColumnName):
    return crud.default_response()
