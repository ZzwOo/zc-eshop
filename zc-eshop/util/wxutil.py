# coding:utf-8
__author__ = "ila"

import hashlib
import random
import string
import time


def md5(text):
    return hashlib.md5(text.encode('utf-8')).hexdigest().upper()


def generate_nonce_str(length=32):
    return ''.join(random.choices(string.ascii_letters + string.digits, k=length))


def generate_redeem_code(length=16):
    """生成不含 0/O/I/l 的兑换码"""
    chars = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789'
    return ''.join(random.choices(chars, k=length))


def generate_order_no(prefix='Z'):
    return prefix + time.strftime('%Y%m%d%H%M%S') + ''.join(random.choices(string.digits, k=6))


def wxpay_sign(params, api_key):
    """微信支付 v2 MD5 签名（不 URL 编码值，与微信官方示例一致）"""
    filtered = {k: v for k, v in params.items() if v not in (None, '')}
    sorted_params = sorted(filtered.items(), key=lambda x: x[0])
    sign_str = '&'.join(["{}={}".format(k, v) for k, v in sorted_params]) + '&key=' + api_key
    return md5(sign_str)


def build_jsapi_pay_params(appid, prepay_id, api_key):
    package = 'prepay_id=' + prepay_id
    nonce_str = generate_nonce_str()
    timestamp = str(int(time.time()))
    pay_params = {
        'appId': appid,
        'timeStamp': timestamp,
        'nonceStr': nonce_str,
        'package': package,
        'signType': 'MD5',
    }
    pay_params['paySign'] = wxpay_sign(pay_params, api_key)
    return pay_params
