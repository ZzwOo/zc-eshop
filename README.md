# 转厝商城

基于微信小程序的积分/权益商城。

## 技术栈
- **后端**: Django 5.2 LTS + MySQL 8.0 + Python 3.13
- **前端**: uni-app（编译到微信小程序、H5）
- **后台管理**: Vue 2 + Element UI
- **容器化**: Docker + Docker Compose

## 目录结构

```
.
├── zc-eshop/                      # Django 后端主项目
│   ├── dj2/                       # 项目配置 (settings, urls, wsgi)
│   ├── main/                      # 主应用
│   │   ├── models.py              # 业务模型：users, rewards, orders, points_records, banners
│   │   ├── admin_user_model.py    # 后台管理员表
│   │   ├── *_v.py                 # 视图接口文件
│   │   ├── urls.py                # 动态路由 + 手动注册自定义接口
│   │   └── migrations/            # Django 迁移文件
│   ├── templates/front/           # uni-app 源码与 admin 源码
│   │   ├── admin/                 # Vue 后台管理源码
│   │   ├── pages/                 # 小程序页面源码
│   │   └── api/                   # 前端请求封装
│   ├── db/zc_eshop.sql            # 数据库初始化 SQL
│   ├── config.ini                 # 本地配置文件（已加入 gitignore）
│   ├── config.ini.example         # 配置示例
│   └── manage.py                  # Django 入口
├── mp-weixin/                     # 微信小程序编译产物（需重新编译）
├── docker-compose.yml             # Docker 编排
└── AGENTS.md                      # 项目约定说明
```

## 快速启动（Docker）

```bash
# 1. 复制配置示例并修改真实值
cp zc-eshop/config.ini.example zc-eshop/config.ini
# 编辑 zc-eshop/config.ini，填入 MySQL 密码和微信参数

# 2. 启动 MySQL + 后端
docker-compose up -d

# 3. 初始化数据库（首次）
cd zc-eshop
docker exec -i zc-eshop-mysql mysql -uroot -proot zc_eshop < db/zc_eshop.sql
```

默认访问：
- 后台管理：`http://localhost:8080/zc-eshop/admin/`
- 管理账号：`admin` / `123456`
- API 前缀：`http://localhost:8080/zc-eshop/`

## 开发环境（非 Docker）

```bash
python3 -m venv .venv
source .venv/bin/activate
pip install -r zc-eshop/requirements.txt

cd zc-eshop
python manage.py migrate
python manage.py runserver 0.0.0.0:8080
```

## 微信小程序前端

1. 使用 HBuilderX 打开 `zc-eshop/templates/front/`。
2. 修改 `api/base.js` 中的 `baseUrl` 为实际后端地址。
3. 点击「运行」->「运行到小程序模拟器」->「微信开发者工具」。
4. 真机调试前，在 `pages/login/login.vue` 中确保能正常获取 `wx.login` 的 code。

> 注意：当前 `mp-weixin/` 目录是旧版编译产物，**必须重新编译**。

## 后台管理前端

```bash
cd zc-eshop/templates/front/admin
npm install
npm run build
```

构建产物输出到 `zc-eshop/templates/front/admin/dist/`。

## 微信配置

编辑 `zc-eshop/config.ini` 或对应环境变量：

```ini
[wechat]
appid = wxa989bca726373bd0
mch_id = 1114248753
api_key = Zhuancuo2026miniprogrampaykey866
appsecret = your_appsecret_here
notify_url = http://your-domain/zc-eshop/wxpay/notify
```

对应环境变量：
- `WECHAT_APPID`
- `WECHAT_MCH_ID`
- `WECHAT_API_KEY`
- `WECHAT_APPSECRET`
- `WECHAT_NOTIFY_URL`

若未获取到真实 `appsecret`，可设置 `WECHAT_MOCK=true` 启用 mock 登录与 mock 支付，用于真机预览。

## 核心 API 清单

| 接口 | 说明 | 认证 |
|------|------|------|
| `wxauth/login` | 小程序登录（code 换 token） | 否 |
| `wxauth/me` | 当前用户信息 | 是 |
| `rewards/list` | 权益列表 | 否 |
| `rewards/info/<id>` | 权益详情 | 否 |
| `banners/list` | 轮播图列表 | 否 |
| `orders/create` | 创建订单（兑换/门店消费） | 是 |
| `orders/my_list` | 我的订单 | 是 |
| `orders/verify` | 核销兑换码 | 是 |
| `orders/refund` | 订单退款 | 是 |
| `points_records/my_list` | 我的积分流水 | 是 |
| `points_records/grant` | 后台发放积分 | 是 |
| `upload/image` | 图片上传 | 否 |
| `wxpay/prepay` | 获取微信支付参数 | 是 |
| `wxpay/notify` | 微信支付回调 | 否 |

## 数据库说明

- 所有表 ID 使用 Django 默认 `BigAutoField`。
- 现金金额统一按「分」整数存储。
- 初始 SQL 已包含一个管理员账号 `admin` / `123456`。
- 小程序用户通过 `openid` 唯一识别。

## 常见说明

- 修改 `zc-eshop/main/models.py` 后，请重新执行 `python manage.py makemigrations && python manage.py migrate`，并导出 `db/zc_eshop.sql`。
- 修改 `templates/front/admin/src/` 后，请重新 `npm run build`。
- 修改 `templates/front/pages/` 后，请在 HBuilderX 重新编译到 `mp-weixin/` 和 `h5/`。
