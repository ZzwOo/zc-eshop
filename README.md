# 转厝商城 - 基于微信小程序的二手交易平台

## 技术栈
- **后端**: Django 5.2 LTS + MySQL 5.7, Python 3.13

> 注意：后端已从 Django 2.0 升级到 Django 5.2 LTS，以适配 Python 3.13。若使用 Python 3.10~3.12 也能正常运行。
- **前端**: 微信小程序 (`mp-weixin/`), 后台管理: Vue 2 + Element UI (`ershoutushu/templates/front/admin/`)
- **可选**: PySpark/Hive/HDFS 大数据组件

## 目录结构
```
.
├── ershoutushu/              # Django 后端主项目
│   ├── dj2/                  # Django 项目配置 (settings, urls, wsgi)
│   ├── main/                 # 主应用 (所有业务逻辑)
│   │   ├── model.py          # BaseModel 基类 (CRUD 抽象、分页、统计)
│   │   ├── models.py         # 所有业务表 Model 定义
│   │   ├── users_model.py    # 管理员用户表
│   │   ├── config_model.py   # 配置表
│   │   ├── *_v.py            # 每个表对应的视图文件 (API 接口实现)
│   │   ├── schema_v.py       # 通用接口 (上传/下载/统计/审核)
│   │   ├── users_v.py        # 管理员用户接口
│   │   ├── config_v.py       # 配置接口
│   │   └── urls.py           # 动态 URL 路由 (自动扫描 *_v.py 生成)
│   ├── templates/front/      # 前端源码与编译产物
│   │   ├── admin/            # Vue 后台管理源码
│   │   ├── h5/               # uni-app 编译出的 H5 产物（需重新编译）
│   │   └── pages/...         # uni-app 小程序源码
│   ├── util/                 # 工具模块 (auth、codes、baidu API、Hive 等)
│   ├── xmiddleware/          # 自定义中间件 (xauth 认证、xparam 参数解析)
│   ├── db/ershoutushu.sql    # 数据库初始化 SQL
│   └── manage.py             # Django 入口
├── mp-weixin/                # 微信小程序编译产物
└── AGENTS.md                 # Agent 工作说明
```

## 核心架构：低代码动态路由框架

这是一个**代码自动生成框架**，通过表名命名约定的方式自动生成 CRUD 接口和路由。

### 动态路由生成 (`main/urls.py`)
- 排除 `schema_v.py`, `users_v.py`, `config_v.py` 三个特殊文件
- 自动扫描 `main/` 目录下所有 `*_v.py` 文件
- 对每个 `{TableName}_v.py`，自动注册以下标准路径（以 `${tablename}` 为前缀）:
  - `register`, `login`, `logout`, `resetPass` — 注册/登录/登出/重置密码
  - `session` — 获取当前登录用户信息
  - `page` — 分页列表 (后台)
  - `list`, `lists` — 前台分页/无分页列表
  - `save`, `add` — 后台/前台新增
  - `info/<id_>`, `detail/<id_>` — 单条详情
  - `update` — 更新
  - `delete` — 批量删除 (传 ids 数组)
  - `thumbsup/<id_>` — 点赞/踩
  - `vote/<id_>` — 投票
  - `importExcel`, `sendemail` — Excel 导入/邮件发送
  - `autoSort`, `autoSort2` — 智能推荐/购买推荐
  - `value/<x>/<y>`, `value/<x>/<y>/<type>` — 按值统计
  - `valueMul/<x>`, `valueMul/<x>/<type>` — 多列值统计
  - `group/<column>` — 分组统计
- 另外注册通用接口: `cal/`, `file/download`, `file/upload`, `follow/`, `sh/`, `remind/`, `upload/`, `option/`, `group/`, `value/`, `spider/`

### 视图函数 (`*_v.py`) 模式
每个 `*_v.py` 中的函数命名规则: `{tablename}_{action}(request, ...)`
- 所有请求参数从 `request.session.get("req_dict")` 获取（由 xparam 中间件注入）
- 调用 `BaseModel` 方法完成数据库操作
- 返回 `JsonResponse`，统一格式: `{"code": 0, "msg": "...", "data": {...}}`

### BaseModel (`main/model.py`) 提供的 CRUD 方法
| 方法 | 说明 |
|------|------|
| `page(model, params)` | 分页查询 (支持 sort/order/page/limit, % 模糊搜索, 日期范围) |
| `getbyparams(model, params)` | 精确条件查询 |
| `getbyid(model, id)` | 按 ID 查询 |
| `createbyreq(model, params)` | 创建记录, 自动生成 ID=`time.time()*1000` |
| `updatebyparams(model, params)` | 按 ID 更新, 自动类型转换 |
| `deletes(model, ids)` | 批量按 ID 删除 |
| `deletebyparams(model, params)` | 按条件批量删除 |
| `getbyColumn(model, col, params)` | 获取某列去重值列表 |
| `getcomputedbycolumn(model, col)` | 聚合计算 (sum/max/min/avg) |
| `groupbycolumnname(model, col, where)` | 分组统计 COUNT |
| `getvaluebyxycolumnname(model, x, y, where)` | 按 x 分组, 对 y 求和 |
| `getbetweenparams(model, col, params)` | 数值/日期范围查询 |

### Model 属性系统 (`models.py`)
每个表定义通过类属性声明行为:
- `__tablename__` — 数据库表名
- `__authPeople__` — '是'表示此表为用户表，需密码登录
- `__loginUserColumn__` — 登录用户名字段名
- `__loginUser__` — 登录字段名（用于 getbyparams 时映射 username 到实际字段）
- `__authTables__` — `{关联字段: 关联用户表}` 多租户数据隔离
- `__authSeparate__` — '是'时按 userid 隔离数据
- `__sfsh__` — '是'时需要审核
- `__isAdmin__` — '是'时该表用户可查看所有记录
- `__foreEndList__` — '是'/否/'前要登' 控制前台列表访问
- `__foreEndListAuth__` — '是'时前台 list 仅能查看自己的记录
- `__intelRecom__` — '是'时启用智能推荐
- `__browseClick__` — '是'时点击自动 +1
- `__thumbsUp__` — '是'时有点赞/踩功能

## API 接口规范
- **URL 前缀**: `/{数据库名}/` (默认: `/ershoutushu/`)
- **请求方式**: 同时接受 GET 和 POST
- **参数**: 通过 request body 传递 JSON, xparam 中间件解析后存入 `request.session["req_dict"]`
- **响应格式**: `{"code": 0, "msg": "成功", "data": {...}}`
- **分页响应**: `{"code": 0, "data": {"currPage": 1, "totalPage": 1, "total": 100, "pageSize": 10, "list": [...]}}`
- **认证**: 通过 xauth 中间件, session 中存储登录用户 params(含 id、tablename 等)

## 数据表

| 表名 | 中文名 | 说明 |
|------|--------|------|
| `users` | 管理员表 | username/password/role |
| `config` | 配置表 | name/value 键值对 |
| `yonghu` | 用户 | 用户账号/密码/姓名/性别/头像/手机/余额 |
| `shangjia` | 商家 | 商家账号/密码/姓名/联系电话/头像/余额 |
| `shangpinfenlei` | 商品分类 | 商品分类名称 |
| `shangpinxinxi` | 商品信息 | 商品编号/名称/分类/封面/类型/资源文档/详情/价格/库存/点击量/收藏数/商家关联 |
| `qiugouxinxi` | 求购信息 | 求购编号/商品名称/分类/图片/求购价格/数量/时间/用户关联 |
| `tousuxinxi` | 投诉信息 | 标题/封面/投诉内容/审核状态/审核回复 |
| `gonggaoxinxi` | 公告信息 | 标题/封面/内容/发布时间/赞/踩/收藏 |
| `cart` | 购物车 | userid/goodid/商品信息/数量/价格/商家 |
| `orders` | 订单 | 订单编号/商品信息/数量/总价/支付类型/状态/地址/收货人/物流/审核 |
| `address` | 地址 | userid/地址/收货人/电话/是否默认 |
| `storeup` | 收藏表 | userid/refid/表名/名称/图片/类型(收藏/赞/踩/关注) |
| `aboutus` | 关于我们 | 标题/副标题/内容/图片 |
| `systemintro` | 系统介绍 | 同上结构 |
| `smsregistercode` | 短信验证码 | mobile/role/code |
| `discussshangpinxinxi` | 商品评论 | refid/userid/头像/用户名/内容/评分/回复 |
| `discussqiugouxinxi` | 求购评论 | refid/userid/头像/用户名/内容/回复 |

> 说明：已从“二手图书交易系统”改造为“转厝商城”。
> - 原 `tushufenlei` / `tushuxinxi` / `discusstushuxinxi` 已统一改为 `shangpinfenlei` / `shangpinxinxi` / `discussshangpinxinxi`。
> - 已删除原资源分享模块 `ziyuanfenlei` / `ziyuanfenxiang`。
> - 求购模块 `qiugouxinxi` 已通用化（字段从“图书名称/图书分类”改为“商品名称/商品分类”）。
> - 商品信息新增 `shangpinleixing`（实物/电子资料）和 `ziyuanwendang` 字段，用于后续扩展电子资料交易。

## 数据库配置
- 数据库名: `ershoutushu`
- 配置来源: `config.ini` (host/port/user/passwd/db/charset)
- 支持 Spark+Hive 读取 (通过 `hasHadoop` 配置)

## 首次启动与初始化

```bash
cd ershoutushu

# 1. 启动 MySQL 5.7（可用 Docker）
# docker run -d --name mysql57 -p 3306:3306 -e MYSQL_ROOT_PASSWORD=root mysql:5.7

# 2. 建库并导入初始 SQL
mysql -u root -p -e "CREATE DATABASE ershoutushu CHARACTER SET utf8mb4;"
mysql -u root -p ershoutushu < db/ershoutushu.sql

# 3. 安装 Python 依赖（请使用 Python 3.10 ~ 3.13 环境）
pip install -r requirements.txt

# 4. 同步 Django 模型
python manage.py makemigrations
python manage.py migrate --fake-initial

# 5. 初始化系统数据
python init.py initsql

# 6. 创建超级管理员
python manage.py shell -c "from main.users_model import users; users.objects.create(username='admin', password='admin', role='管理员')"

# 7. 启动后端服务
python manage.py runserver 0.0.0.0:8080
```

## 前端编译说明

### 微信小程序
- 源码目录：`ershoutushu/templates/front/`
- 编译产物：`mp-weixin/`
- `mp-weixin/` 已清理旧表名、旧菜单和旧标题残留；由于当前环境没有 HBuilderX，首页 `pages/index/index` 的编译产物是按旧版源码生成的，已手动 patch 为新的商品字段/标题。
- **建议**：在 HBuilderX 中重新编译一次，以彻底同步 `pages/index/index.vue` 的最新首页布局。
- 开发者工具直接导入 `mp-weixin/` 即可。

### H5
- 源码目录：`ershoutushu/templates/front/`
- 当前产物目录：`ershoutushu/templates/front/h5/`
- **注意**：`h5/static/js/` 下的编译产物仍是旧名称（`tushuxinxi`、`tushufenlei`、`ziyuanfenxiang` 等），是**当前唯一尚未重新编译的前端产物**。需要在 HBuilderX 或 uni-app CLI 中重新编译 H5。

### 后台管理
- 源码目录：`ershoutushu/templates/front/admin/`
- 产物目录：`ershoutushu/templates/front/admin/dist/`
- 已重新编译，产物中已无旧表名残留。
- 由于原项目依赖的 `node-sass` 无法在当前 Node 22 环境编译，`package.json` 已改用 `sass@1.32.13`，并将源码中的 `/deep/` 深度选择器替换为 `::v-deep` 以兼容 Dart Sass。
- 后续如需再次构建：
  ```bash
  cd ershoutushu/templates/front/admin
  npm install
  npm run build
  ```
- 构建成功后访问：`http://localhost:8080/ershoutushu/admin/dist/index.html`

## 微信小程序
- 项目名: 转厝商城
- TabBar: 首页 / 商品信息 / 购物车 / 我的
- 页面按表名组织: `pages/{表名}/list`, `pages/{表名}/add-or-update`, `pages/{表名}/detail`
- 额外页面: login, register, forget, center, user-info, shop-* 系列
- 组件: mescroll-uni, uni-popup, zebra-swiper
