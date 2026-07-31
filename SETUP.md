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

## 技术栈

- 框架：微信小程序原生（无第三方框架）
- 后端：微信云开发（免服务器）
- 支付：微信支付 JSAPI（商户号模式）

## 项目结构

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
