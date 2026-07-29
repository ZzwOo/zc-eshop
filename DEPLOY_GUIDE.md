# 转厝积分商城 - 部署与测试指南

## 第一步：配置微信开发者工具

1. 打开微信开发者工具
2. 选择「导入项目」
3. 目录选择：`zhuancuo-miniprogram` 文件夹
4. AppID：填入你注册的小程序 AppID
5. 点击「确定」

## 第二步：开通云开发

1. 在开发者工具中，点击工具栏的「云开发」按钮
2. 开通云开发环境，环境名称如 `zhuancuo-prod`
3. 记下环境 ID（如 `zhuancuo-prod-xxxxx`）

## 第三步：创建数据库集合

在云开发控制台 → 数据库中，创建以下 4 个集合：

| 集合名 | 说明 |
|---|---|
| `users` | 用户表 |
| `points_records` | 积分流水表 |
| `rewards` | 权益表 |
| `orders` | 兑换订单表 |

**权限设置**：每个集合的权限设置为「所有用户可读，仅创建者可读写」
→ 然后改为自定义安全规则：

```json
{
  "read": true,
  "write": "doc.openid == auth.openid"
}
```

> 注意：管理端的写操作通过云函数完成，不受此权限限制。

## 第四步：部署云函数

1. 在开发者工具左侧文件树中，找到 `cloudfunctions` 目录
2. 右键点击每个云函数文件夹，选择「上传并部署：云端安装依赖」
3. 需要部署的云函数：
   - `login`
   - `user-info`
   - `points-earn`
   - `points-spend`
   - `rewards-list`
   - `rewards-create`
   - `order-create`
   - `order-verify`

## 第五步：设置管理员

1. 先在模拟器/真机上打开小程序，完成一次登录（让系统创建用户记录）
2. 在云开发控制台 → 数据库 → `users` 集合中找到你的记录
3. 将 `is_admin` 字段改为 `true`
4. 同时记录你的 `openid`，填入 `miniprogram/utils/constants.js` 的 `ADMIN_OPENIDS` 数组

## 第六步：添加测试权益

在云开发控制台 → 数据库 → `rewards` 集合中，点击「添加记录」：

```json
{
  "name": "星巴克中杯券",
  "category": "brand_voucher",
  "image": "",
  "points_price": 35,
  "cash_price": null,
  "stock": 10,
  "valid_until": "2026-08-31",
  "description": "可兑换星巴克任意中杯饮品一杯",
  "redeem_type": "brand_store",
  "brand_info": "福州荟聚星巴克",
  "status": "active",
  "created_at": "2026-06-13",
  "updated_at": "2026-06-13"
}
```

再添加一个串换品测试数据：

```json
{
  "name": "华丰贺氏端午粽子礼盒",
  "category": "barter",
  "image": "",
  "points_price": 88,
  "cash_price": 5800,
  "stock": 20,
  "valid_until": "2026-06-30",
  "description": "端午限定粽子礼盒，可用88积分或58元现金兑换",
  "redeem_type": "in_store",
  "brand_info": "",
  "status": "active",
  "created_at": "2026-06-13",
  "updated_at": "2026-06-13"
}
```

## 第七步：真机测试

1. 点击开发者工具的「预览」按钮
2. 用微信扫码在手机上打开
3. 测试流程：
   - 登录 → 查看积分（应为0）
   - 在管理端发放积分 → 刷新首页看到积分更新
   - 兑换星巴克券 → 查看兑换码页面
   - 在核销管理中输入兑换码核销

## 已知限制（MVP版本）

1. **二维码**：当前是简易canvas绘制，显示兑换码文字。正式版需替换为真二维码（推荐 `weapp-qrcode` 库）
2. **微信支付**：串换品现金购买暂未接入微信支付，用户需线下转账后由主理人手动创建订单
3. **图片上传**：权益图片暂未实现上传功能，需在云开发控制台手动上传到云存储后填写URL
4. **搜索用户**：管理端发放积分通过手机号查找用户，用户需先注册过
5. **数据统计**：管理后台今日概况暂为占位数据

## 后续优化清单

- [ ] 接入 `weapp-qrcode` 生成真二维码
- [ ] 接入微信支付（需要商户号审核通过后）
- [ ] 图片上传功能（云存储）
- [ ] 积分过期自动标记
- [ ] 订单过期自动取消（定时触发器）
- [ ] 用户搜索优化（支持昵称搜索）
- [ ] 数据统计看板
- [ ] 消息模板（积分到账通知、核销提醒）
