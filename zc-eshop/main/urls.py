# coding:utf-8
__author__ = "ila"

import os
from django.urls import path
from main import admin_user_v, config_v, schema_v
from main import wxauth_v, rewards_v, points_records_v as points_v, orders_v, banners_v, wxpay_v, upload_v

# 手动注册：admin 后台、系统配置、通用 schema 接口
urlpatterns = [
    path(r'admin_user/register', admin_user_v.admin_user_register),
    path(r'admin_user/login', admin_user_v.admin_user_login),
    path(r'admin_user/logout', admin_user_v.admin_user_logout),
    path(r'admin_user/session', admin_user_v.admin_user_session),
    path(r'admin_user/page', admin_user_v.admin_user_page),
    path(r'admin_user/save', admin_user_v.admin_user_save),
    path(r'admin_user/info/<id_>', admin_user_v.admin_user_info),
    path(r'admin_user/update', admin_user_v.admin_user_update),
    path(r'admin_user/delete', admin_user_v.admin_user_delete),

    path(r'config/page', config_v.config_page),
    path(r'config/list', config_v.config_list),
    path(r'config/save', config_v.config_save),
    path(r'config/add', config_v.config_add),
    path(r'config/info/<id_>', config_v.config_info),
    path(r'config/detail/<id_>', config_v.config_detail),
    path(r'config/update', config_v.config_update),
    path(r'config/delete', config_v.config_delete),

    # 小程序自定义接口
    path(r'wxauth/me', wxauth_v.wxauth_me),
    path(r'wxauth/login', wxauth_v.wxauth_login),
    path(r'orders/create', orders_v.orders_create),
    path(r'orders/my_list', orders_v.orders_my_list),
    path(r'orders/detail_by_no', orders_v.orders_detail_by_no),
    path(r'orders/verify', orders_v.orders_verify),
    path(r'orders/refund', orders_v.orders_refund),
    path(r'orders/pay_notify', orders_v.orders_pay_notify),
    path(r'points_records/my_list', points_v.points_records_my_list),
    path(r'points_records/grant', points_v.points_records_grant),
    path(r'wxpay/prepay', wxpay_v.wxpay_prepay),
    path(r'wxpay/notify', wxpay_v.wxpay_notify),
    path(r'wxpay/refund', wxpay_v.wxpay_refund),
    path(r'upload/image', upload_v.upload_image),
]

# main app 目录
mainDir = os.path.join(os.getcwd(), "main")

# 不参与自动扫描的视图
excludeList = [
    "schema_v.py",
    "admin_user_v.py",
    "config_v.py",
]

# 动态扫描 main 下其他 *_v.py 并注册通用 CRUD 接口（page/list/save/add/update/delete/info/session）
view_tuple = set()
for i in os.listdir(mainDir):
    if i not in excludeList and i[-5:] == "_v.py":
        viewName = i[:-3]
        view_tuple.add("from main import {}".format(viewName))

import_str = '\n'.join(view_tuple)
exec(import_str)

for i in os.listdir(mainDir):
    if i not in excludeList and i[-5:] == "_v.py":
        tableName = i[:-5]
        tableName = tableName.replace(" ", "").strip()
        print("tableName============>", tableName, len(tableName))

        urlpatterns.extend([
            path(r'{}/page'.format(tableName.lower()),
                 eval("{}_v.{}_page".format(tableName.lower(), tableName.lower()))),
            path(r'{}/list'.format(tableName.lower()),
                 eval("{}_v.{}_list".format(tableName.lower(), tableName.lower()))),
            path(r'{}/lists'.format(tableName.lower()),
                 eval("{}_v.{}_lists".format(tableName.lower(), tableName.lower()))),
            path(r'{}/save'.format(tableName.lower()),
                 eval("{}_v.{}_save".format(tableName.lower(), tableName.lower()))),
            path(r'{}/add'.format(tableName.lower()),
                 eval("{}_v.{}_add".format(tableName.lower(), tableName.lower()))),
            path(r'{}/info/<id_>'.format(tableName.lower()),
                 eval("{}_v.{}_info".format(tableName.lower(), tableName.lower()))),
            path(r'{}/detail/<id_>'.format(tableName.lower()),
                 eval("{}_v.{}_detail".format(tableName.lower(), tableName.lower()))),
            path(r'{}/update'.format(tableName.lower()),
                 eval("{}_v.{}_update".format(tableName.lower(), tableName.lower()))),
            path(r'{}/delete'.format(tableName.lower()),
                 eval("{}_v.{}_delete".format(tableName.lower(), tableName.lower()))),
            path(r'{}/session'.format(tableName.lower()),
                 eval("{}_v.{}_session".format(tableName.lower(), tableName.lower()))),
        ])

# 通用 schema 工具接口
urlpatterns.extend([
    path(r'cal/<str:tableName>/<str:columnName>', schema_v.schemaName_cal),
    path(r'file/download', schema_v.schemaName_file_download),
    path(r'follow/<tableName>/<columnName>/<level>/<parent>', schema_v.schemaName_follow_level),
    path(r'follow/<tableName>/<columnName>', schema_v.schemaName_follow),
    path(r'location', schema_v.schemaName_location),
    path(r'matchFace', schema_v.schemaName_matchface),
    path(r'option/<tableName>/<columnName>', schema_v.schemaName_option),
    path(r'remind/<tableName>/<columnName>/<type>', schema_v.schemaName_remind_tablename_columnname_type),
    path(r'<tableName>/remind/<columnName>/<type>', schema_v.schemaName_tablename_remind_columnname_type),
    path(r'sh/<tableName>', schema_v.schemaName_sh),
    path(r'upload/<fileName>', schema_v.schemaName_upload),
    path(r'group/<tableName>/<columnName>', schema_v.schemaName_group_quyu),
    path(r'value/<tableName>/<xColumnName>/<yColumnName>', schema_v.schemaName_value_quyu),
    path(r'value/<tableName>/<xColumnName>/<yColumnName>/<timeStatType>', schema_v.schemaName_value_riqitj),
    path(r'spider/<tableName>', schema_v.schemaName_spider),
])
