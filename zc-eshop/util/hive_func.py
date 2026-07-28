# coding: utf-8
__author__ = 'ila'

try:
    from impala.dbapi import connect
except ImportError:
    connect = None

try:
    from dj2.settings import dbName
except ImportError:
    dbName = None

try:
    from util.convert_mysql_to_hive import ConvertMySQLToHive
except ImportError:
    ConvertMySQLToHive = None


def hive_func(sql_list: list):
    if ConvertMySQLToHive is None or connect is None:
        print("hive_func error : impala 或 convert_mysql_to_hive 依赖未安装")
        return
    cv = ConvertMySQLToHive(dbName)
    for sql_str in sql_list:
        hive_list = cv.convert_mysql_to_hive(sql_str)
        if len(hive_list) > 0:
            hive_execute(hive_list)


def hive_execute(hive_list: list):
    if connect is None:
        print("hive_execute error : impala 依赖未安装")
        return
    try:
        conn = connect(host='127.0.0.1', port=10086, user="", password="")
    except Exception as e:
        print(f"{hive_execute} error : {e}")
        return
    
    cur = conn.cursor()

    for hive_sql in hive_list:
        try:
            cur.execute(hive_sql)
        except Exception as e:
            print("Exception======>", e)
            print("hive_sql=====>", hive_sql)

    conn.close()
