# Agent 工作说明

## 项目背景
本项目原名为“基于微信小程序的校园二手图书交易系统”，现已改造为“转厝商城”，并且后端已从 Django 2.0 升级到 Django 5.2 LTS 以适配 Python 3.13。核心改动：
- `tushuxinxi` / `tushufenlei` → `shangpinxinxi` / `shangpinfenlei`
- `discusstushuxinxi` → `discussshangpinxinxi`
- 删除资源分享模块：`ziyuanfenxiang` / `ziyuanfenlei`
- 保留并通用化求购模块 `qiugouxinxi`
- 商品信息表新增 `shangpinleixing`（实物/电子资料）和 `ziyuanwendang` 字段

## 关键约定
- 后端动态路由：`main/urls.py` 自动扫描 `main/*_v.py` 注册接口，新增/重命名视图文件后 Django 重启即可生效。
- 认证：`xmiddleware/xauth.py`（新风格中间件 `XauthMiddleware`）校验 `HTTP_TOKEN`，token 为 base64 编码的 Python dict。
- 参数：`xmiddleware/xparam.py`（新风格中间件 `XparamMiddleware`）将 GET/POST/JSON body 合并为 `request.session["req_dict"]`。
- 线程本地请求：`xmiddleware/threadlocal.py` + `xmiddleware/threadlocal_middleware.py` 替代了老旧的 `django-threadlocals`，兼容 Django 5.x / Python 3.13。

## 当前状态
- 后端模型、视图、SQL、小程序源码、后台管理源码已完成主要替换。
- 后端已升级到 **Django 5.2 LTS**，`requirements.txt` 已同步，移除了 `django-threadlocals`，新增兼容 Django 5.x / Python 3.13 的线程本地请求中间件。
- `mp-weixin/` 已清理旧表名/旧菜单/旧标题；首页 `pages/index/index` 的编译产物是旧版源码生成，已临时 patch，建议后续在 HBuilderX 中重新编译。
- `ershoutushu/templates/front/admin/dist/` 已重新编译并清理旧名称；为兼容当前 Node 22，admin 改用 `sass@1.32.13` 并将 `/deep/` 替换为 `::v-deep`。
- `ershoutushu/templates/front/h5/static/js/` 仍是旧编译产物，需在有 HBuilderX/uni-app CLI 的环境中重新编译。
- 数据库尚未初始化，用户需自行 Docker 启动 MySQL 后按 `README.md` 顺序执行。

## 修改后必做
1. 若修改了 `ershoutushu/templates/front/` 下的 uni-app 源码，需重新编译生成 `mp-weixin/` 和 `h5/`。
2. 若修改了 `ershoutushu/templates/front/admin/src/`，需在 `admin/` 目录执行 `npm install && npm run build` 生成 `dist/`。
3. 若修改了 `main/models.py` 或数据库结构，需同步更新 `db/ershoutushu.sql` 并重新执行迁移。
