// 云函数：admin-export
// 导出订单或积分记录（CSV 数据）

const cloud = require('wx-server-sdk')
cloud.init({ env: cloud.DYNAMIC_CURRENT_ENV })
const db = cloud.database()
const { checkAdmin } = require('./common/admin')

exports.main = async (event, context) => {
  const { adminToken, type = 'orders', limit = 500 } = event

  const admin = await checkAdmin({ adminToken })
  if (!admin) {
    return { code: -1, msg: '无管理员权限' }
  }

  try {
    if (type === 'orders') {
      const res = await db.collection('orders')
        .orderBy('created_at', 'desc')
        .limit(limit)
        .get()

      const rows = res.data.map(o => ({
        订单ID: o._id,
        类型: o.type || 'reward',
        用户ID: o.user_id || o.openid || '',
        权益名称: o.reward_name || o.partner_info?.name || '',
        积分: o.points_amount || o.points_deduction || 0,
        现金: o.cash_price || o.cash_to_pay || 0,
        状态: o.status || '',
        兑换码: o.redeem_code || o.verification_code || '',
        创建时间: formatDate(o.created_at),
        核销时间: formatDate(o.used_at),
        过期时间: formatDate(o.expires_at)
      }))

      return { code: 0, data: { type, rows, count: rows.length } }
    }

    if (type === 'points') {
      const res = await db.collection('points_records')
        .orderBy('created_at', 'desc')
        .limit(limit)
        .get()

      const rows = res.data.map(r => ({
        记录ID: r._id,
        用户ID: r.user_id || '',
        OpenID: r.openid || '',
        手机号: r.phone || '',
        类型: r.type || '',
        积分变动: r.amount || 0,
        变动后余额: r.balance_after || 0,
        备注: r.note || '',
        操作者: r.operator || '',
        创建时间: formatDate(r.created_at)
      }))

      return { code: 0, data: { type, rows, count: rows.length } }
    }

    return { code: -1, msg: '未知导出类型' }
  } catch (err) {
    console.error('[admin-export] 导出失败:', err)
    return { code: -1, msg: '导出失败' }
  }
}

function formatDate(value) {
  if (!value) return ''
  try {
    const date = value instanceof Date ? value : new Date(value)
    if (isNaN(date.getTime())) return ''
    return date.toISOString().replace('T', ' ').substring(0, 19)
  } catch (e) {
    return ''
  }
}
