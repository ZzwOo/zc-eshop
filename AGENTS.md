<!-- From: /Users/zwclnt/Projects/zc-eshop/AGENTS.md -->
# Agent 工作说明

## 项目背景
本项目已完全改造为「转厝商城」——基于微信小程序的积分/权益商城，而非旧版二手交易平台。
- 后端：Django 5.2 LTS + MySQL 8.0 + Python 3.13。
- 前端：uni-app 源码（编译后生成 `mp-weixin/` 与 `h5/`），后台使用 Vue 2 + Element UI admin。
- 旧业务表（`yonghu` / `shangjia` / `shangpinxinxi` / `qiugouxinxi` / `tousuxinxi` 等）已全部删除。
- 新核心业务表：
  - `admin_user`：后台管理员登录表（独立于小程序用户）。
  - `users`：小程序用户（openid 唯一）。
  - `rewards`：积分/权益商品。
  - `orders`：权益兑换订单 + 门店消费订单。
  - `points_records`：积分流水。
  - `banners`：首页轮播图。

## 关键约定
- 后端动态路由：`main/urls.py` 对 `main/*_v.py` 自动扫描标准 CRUD 接口；自定义接口（如 `wxauth/login`、`orders/create`）在 `main/urls.py` 中手动注册。
- 认证：`xmiddleware/xauth.py` 校验 `HTTP_TOKEN`。token 为 base64 编码的 Python dict，包含 `{"tablename": "users", "params": {"id": ...}}`。
- 参数：`xmiddleware/xparam.py` 将 GET/POST/JSON body 合并为 `request.session["req_dict"]`。
- 线程本地请求：`xmiddleware/threadlocal.py` + `xmiddleware/threadlocal_middleware.py` 替代 `django-threadlocals`，兼容 Django 5.x / Python 3.13。
- 微信支付：v2 MD5 签名。配置在 `config.ini` / `config.ini.example` 的 `[wechat]` 段，也支持环境变量覆盖。`WECHAT_MOCK=true` 可在无 AppSecret 时做本地/mock 登录与支付预览。
- 文件上传：`upload/image` 接口保存到 `media/upload/`，返回 URL 由前端拼接 `http://localhost:8080/media/...` 或直接用返回的 `url` 字段。
- 现金金额统一按「分」整数存储，微信支付 `total_fee` 直接使用。

## 当前状态
- 后端模型、视图、SQL 已重写为新商城业务。
- `config.ini` 已含微信占位配置；`docker-compose.yml` 已增加对应环境变量。
- `main/migrations/0001_initial.py` 已生成，`db/zc_eshop.sql` 已导出（含初始管理员 `admin` / `123456`）。
- `mp-weixin/` 与 `h5/` 是旧编译产物，需在 HBuilderX 中重新编译。

## 修改后必做
1. 若修改了 `zc-eshop/templates/front/` 下的 uni-app 源码，需重新编译生成 `mp-weixin/` 和 `h5/`。
2. 若修改了 `zc-eshop/templates/front/admin/src/`，需在 `admin/` 目录执行 `npm install && npm run build` 生成 `dist/`。
3. 若修改了 `zc-eshop/main/models.py` 或数据库结构，需同步更新 `db/zc_eshop.sql` 并重新执行迁移。
4. 部署前务必将 `config.ini` 中 `[wechat]` 段替换为真实值，并删除 `WECHAT_MOCK=true`。
