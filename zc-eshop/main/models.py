# coding:utf-8
__author__ = "ila"
from django.db import models
from .model import BaseModel
from datetime import datetime


class users(BaseModel):
    __doc__ = u'''小程序用户'''
    __tablename__ = 'users'

    addtime = models.DateTimeField(auto_now_add=True, verbose_name=u'创建时间')
    openid = models.CharField(max_length=255, null=False, unique=True, verbose_name='openid')
    phone = models.CharField(max_length=255, null=True, unique=False, verbose_name='手机号')
    nickname = models.CharField(max_length=255, null=True, unique=False, verbose_name='昵称')
    avatar = models.TextField(null=True, unique=False, verbose_name='头像')
    points_balance = models.IntegerField(null=True, unique=False, default=0, verbose_name='积分余额')
    is_admin = models.IntegerField(null=True, unique=False, default=0, verbose_name='是否管理员')
    status = models.IntegerField(null=True, unique=False, default=1, verbose_name='状态')

    class Meta:
        db_table = 'users'
        verbose_name = verbose_name_plural = '小程序用户'


class points_records(BaseModel):
    __doc__ = u'''积分记录'''
    __tablename__ = 'points_records'

    TYPE_CHOICES = [
        ('earn', '获得'),
        ('spend', '消耗'),
        ('refund', '退回'),
    ]

    addtime = models.DateTimeField(auto_now_add=True, verbose_name=u'创建时间')
    user_id = models.BigIntegerField(null=False, verbose_name='用户id')
    type = models.CharField(max_length=32, null=False, choices=TYPE_CHOICES, verbose_name='类型')
    points = models.IntegerField(null=False, default=0, verbose_name='积分变动')
    reason = models.CharField(max_length=255, null=True, verbose_name='原因')
    related_order_id = models.BigIntegerField(null=True, verbose_name='关联订单id')
    balance_after = models.IntegerField(null=True, default=0, verbose_name='变动后余额')

    class Meta:
        db_table = 'points_records'
        verbose_name = verbose_name_plural = '积分记录'


class rewards(BaseModel):
    __doc__ = u'''权益商品'''
    __tablename__ = 'rewards'

    addtime = models.DateTimeField(auto_now_add=True, verbose_name=u'创建时间')
    title = models.CharField(max_length=255, null=False, verbose_name='标题')
    description = models.TextField(null=True, verbose_name='详情描述')
    image = models.TextField(null=True, verbose_name='封面图片')
    points_price = models.IntegerField(null=True, default=0, verbose_name='积分价格')
    cash_price = models.IntegerField(null=True, default=0, verbose_name='现金价格（分）')
    stock = models.IntegerField(null=True, default=0, verbose_name='库存')
    status = models.IntegerField(null=True, default=1, verbose_name='状态')
    sort_order = models.IntegerField(null=True, default=0, verbose_name='排序')

    class Meta:
        db_table = 'rewards'
        verbose_name = verbose_name_plural = '权益商品'


class orders(BaseModel):
    __doc__ = u'''订单'''
    __tablename__ = 'orders'

    STATUS_CHOICES = [
        ('pending', '待支付'),
        ('paid', '已支付'),
        ('verified', '已核销'),
        ('cancelled', '已取消'),
        ('refunded', '已退款'),
    ]
    TYPE_CHOICES = [
        ('reward_exchange', '权益兑换'),
        ('shop_use', '门店消费'),
    ]
    PAY_TYPE_CHOICES = [
        ('wechat', '微信支付'),
        ('points', '纯积分'),
        ('mixed', '积分+现金'),
    ]

    addtime = models.DateTimeField(auto_now_add=True, verbose_name=u'创建时间')
    order_no = models.CharField(max_length=64, null=False, unique=True, verbose_name='订单号')
    user_id = models.BigIntegerField(null=False, verbose_name='用户id')
    type = models.CharField(max_length=32, null=False, choices=TYPE_CHOICES, verbose_name='订单类型')
    reward_id = models.BigIntegerField(null=True, verbose_name='权益id')
    reward_title = models.CharField(max_length=255, null=True, verbose_name='权益标题')
    points_amount = models.IntegerField(null=True, default=0, verbose_name='积分金额')
    cash_amount = models.IntegerField(null=True, default=0, verbose_name='现金金额（分）')
    total_fee = models.IntegerField(null=True, default=0, verbose_name='微信支付总额（分）')
    redeem_code = models.CharField(max_length=32, null=True, unique=True, verbose_name='兑换码')
    status = models.CharField(max_length=32, null=False, choices=STATUS_CHOICES, default='pending', verbose_name='状态')
    pay_type = models.CharField(max_length=32, null=False, choices=PAY_TYPE_CHOICES, default='wechat', verbose_name='支付方式')
    partner = models.CharField(max_length=255, null=True, verbose_name='门店/合作伙伴')
    partner_info = models.TextField(null=True, verbose_name='门店/合作伙伴信息')
    verify_time = models.DateTimeField(null=True, verbose_name='核销时间')
    verify_user_id = models.BigIntegerField(null=True, verbose_name='核销人id')
    transaction_id = models.CharField(max_length=128, null=True, verbose_name='微信支付流水号')
    prepay_id = models.CharField(max_length=128, null=True, verbose_name='微信预支付id')
    refund_id = models.CharField(max_length=128, null=True, verbose_name='微信退款id')

    class Meta:
        db_table = 'orders'
        verbose_name = verbose_name_plural = '订单'


class banners(BaseModel):
    __doc__ = u'''轮播图'''
    __tablename__ = 'banners'

    addtime = models.DateTimeField(auto_now_add=True, verbose_name=u'创建时间')
    image = models.TextField(null=False, verbose_name='图片')
    link = models.CharField(max_length=255, null=True, verbose_name='跳转链接')
    sort_order = models.IntegerField(null=True, default=0, verbose_name='排序')
    status = models.IntegerField(null=True, default=1, verbose_name='状态')

    class Meta:
        db_table = 'banners'
        verbose_name = verbose_name_plural = '轮播图'
