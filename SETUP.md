# 转厝积分商城 - 环境搭建指南

## 你需要准备

1. **微信开发者工具**：[下载](https://developers.weixin.qq.com/miniprogram/dev/devtools/download.html)
2. **一个微信小程序账号**（让惠靖把你添加为项目开发者）
3. **Git**（Mac 自带，不用装）

## 拉代码

```bash
git clone [GitHub 仓库地址]
```

## 打开项目

1. 打开微信开发者工具
2. 选择「导入项目」
3. 目录选 `zhuancuo-miniprogram`
4. AppID 填入小程序 AppID（找惠靖要）
5. 点击「导入」

## 云开发配置

云开发环境已由惠靖创建，你不需要重新创建。

1. 开发者工具顶部 → 点击「云开发」图标
2. 确认环境 ID（找惠靖要）

## 云函数部署

每个云函数首次使用前需要上传部署。

### 1. 同步公共模块（必须）

由于云函数之间不支持跨目录引用，项目把公共模块放在 `cloudfunctions/common/`，
部署前需要先把它们复制到每个云函数目录下：

```bash
cd cloudfunctions
node sync-common.js
```

> 复制生成的 `cloudfunctions/*/common/` 目录已加入 `.gitignore`，不会提交到 Git。

### 2. 在微信开发者工具中部署

在开发者工具左侧文件列表 → 右键 `cloudfunctions/` 下的每个文件夹 → 选择「上传并部署」

### 3. 修改公共代码后重新同步

如果改了 `cloudfunctions/common/` 里的文件（比如权限判断、支付配置等），
必须重新运行 `node sync-common.js`，然后再重新上传部署所有相关云函数。

## 微信支付配置（⚠️ 仅惠靖可操作）

微信支付配置已从代码中解耦。支持两种方式填入真实密钥：

1. **环境变量（推荐，生产环境）**：在微信云函数控制台为 `wxpay` 云函数配置环境变量：
   - `WXPAY_APPID`
   - `WXPAY_MCH_ID`
   - `WXPAY_API_KEY`
   - `WXPAY_NOTIFY_URL`（可选，默认自动生成）

2. **本地配置文件（开发/测试）**：复制 `cloudfunctions/common/wxpay-secrets.json.example` 为 `cloudfunctions/common/wxpay-secrets.json`，填入真实值。
   - ⚠️ `wxpay-secrets.json` 已加入 `.gitignore`，不会提交到 Git。

> 不要直接修改 `cloudfunctions/wxpay/index.js` 写入真实密钥。

## 网页端管理后台（Web Admin）

项目新增了 `web-admin/` 目录，用于部署独立的网页端管理后台。

### 功能

- 数据概览（今日/本周/本月统计）
- 权益管理（增删改、上下架）
- Banner 管理（增删改、上下架）
- 订单管理（核销、退款）
- 积分管理（发放、撤回、最近记录）
- 数据导出（CSV）
- 管理员密码修改

### 部署步骤

1. **确认环境 ID**  
   打开 `web-admin/admin.js`，确认顶部的 `ENV_ID` 与你的云开发环境 ID 一致：
   ```javascript
   const ENV_ID = 'cloud1-d2g0j7edn1cb8083f-1436400836'
   ```
   如果不一致，到云开发控制台查看真实环境 ID 并修改。

2. **创建数据库集合**  
   在云开发控制台 → 数据库中创建以下集合（如果还没有）：
   - `admin_config`：存放管理员密码哈希
   - `admin_sessions`：存放网页端登录 session（首次登录时会自动创建）

3. **设置初始管理员密码**  
   在 `scripts/` 目录下运行：
   ```bash
   cd scripts
   npm install
   node generate-admin-password.js 你的密码
   ```
   命令会输出一段 JSON，把这段 JSON 添加到 `admin_config` 集合作为一条记录。

4. **部署网页文件**  
   将 `web-admin/` 目录下的所有文件上传到云开发「静态网站托管」根目录：
   - 文件管理 → 上传文件
   - 确保 `index.html` 在根目录

5. **访问后台**  
   在云开发控制台 → 静态网站托管 → 网站配置，查看默认域名：
   ```
   https://你的域名.tcloudbaseapp.com
   ```
   用浏览器打开即可登录。

### 注意事项

- 网页端和小程序端共用同一套云数据库、云存储、云函数，数据实时同步。
- 网页端使用密码 + token 登录；小程序端仍使用微信 openid + `is_admin` 判断。
- 密码使用 bcrypt 哈希存储，不会明文保存。

## 管理员权限设置

### 小程序端管理员

在 `users` 集合中找到对应用户的 openid 记录，把 `is_admin` 字段设为 `true`：
```json
{
  "openid": "用户的openid",
  "is_admin": true
}
```

### 网页端管理员

通过 `admin_config` 集合中的 `password_hash` 验证，无需 openid。

## 技术栈

- 框架：微信小程序原生（无第三方框架）
- 后端：微信云开发（免服务器）
- 支付：微信支付 JSAPI（商户号模式）
- 网页管理后台：原生 HTML + JS + CloudBase JS SDK，部署在云开发静态网站托管

```
zhuancuo-miniprogram/
├── miniprogram/          # 小程序前端代码
│   ├── pages/            # 页面
│   │   ├── index/        # 商城首页
│   │   ├── reward-detail/# 权益详情
│   │   ├── redeem-code/  # 核销码页
│   │   ├── my-rewards/   # 我的兑换
│   │   ├── admin-*/      # 管理后台各模块
│   │   └── ...
│   └── utils/            # 工具函数
├── cloudfunctions/       # 云函数（后端逻辑）
│   ├── rewards-list/     # 权益列表
│   ├── order-create/     # 创建订单 + 支付
│   ├── order-verify/     # 核销 + 退款
│   ├── points-earn/      # 积分发放
│   ├── wxpay/            # 微信支付
│   └── ...
└── project.config.json   # 项目配置
```
