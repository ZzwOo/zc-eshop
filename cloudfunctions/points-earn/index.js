// 云函数：points-earn
// 管理员发放积分（交闲置评估后）
// 也支持获取最近发放记录
const cloud = require('wx-server-sdk')
cloud.init({ env: cloud.DYNAMIC_CURRENT_ENV })
const db = cloud.database()
const _ = db.command
const { checkAdmin, getOperator } = require('./common/admin')

exports.main = async (event, context) => {
  const { OPENID } = cloud.getWXContext()
  const { action, targetOpenid, phone, amount, note } = event

  // 获取用户自己的积分明细（无需管理员权限）
  if (action === 'my_records') {
    try {
      const res = await db.collection('points_records')
        .where({ openid: OPENID })
        .orderBy('created_at', 'desc')
        .limit(50)
        .get()

      const userRes = await db.collection('users').where({ openid: OPENID }).get()
      const balance = userRes.data.length > 0 ? (userRes.data[0].points_balance || 0) : 0

      return { code: 0, data: { records: res.data, balance } }
    } catch (err) {
      console.error('points-earn my_records error:', err)
      return { code: -1, msg: '获取积分明细失败' }
    }
  }

  // 以下操作均需管理员权限
  const admin = await checkAdmin(event)
  if (!admin) {
    return { code: -1, msg: '无管理员权限' }
  }

  // 获取最近发放记录
  if (action === 'recent') {
    try {
      const res = await db.collection('points_records')
        .where({ type: 'earn' })
        .orderBy('created_at', 'desc')
        .limit(20)
        .get()

      return { code: 0, data: res.data }
    } catch (err) {
      console.error('points-earn recent error:', err)
      return { code: -1, msg: '获取记录失败' }
    }
  }

  // 积分撤回（管理员扣减用户积分）
  if (action === 'revoke') {
    try {
      let targetUser = null
      if (targetOpenid) {
        const targetRes = await db.collection('users').where({ openid: targetOpenid }).get()
        if (targetRes.data.length > 0) targetUser = targetRes.data[0]
      } else if (phone) {
        const targetRes = await db.collection('users').where({ phone }).get()
        if (targetRes.data.length > 0) targetUser = targetRes.data[0]
      }

      if (!targetUser) {
        return { code: -1, msg: '目标用户不存在' }
      }

      if (!amount || amount <= 0) {
        return { code: -1, msg: '扣减积分数量必须大于0' }
      }

      if (targetUser.points_balance < amount) {
        return { code: -1, msg: `用户余额不足，当前余额: ${targetUser.points_balance}积分` }
      }

      const newBalance = targetUser.points_balance - amount

      await db.collection('users').doc(targetUser._id).update({
        data: {
          points_balance: newBalance,
          updated_at: db.serverDate()
        }
      })

      await db.collection('points_records').add({
        data: {
          user_id: targetUser._id,
          openid: targetUser.openid,
          phone: targetUser.phone || phone || '',
          type: 'adjust',
          amount: -amount,
          balance_after: newBalance,
          note: note || '管理员撤回积分',
          operator: getOperator(),
          created_at: db.serverDate()
        }
      })

      return { code: 0, data: { newBalance, deducted: amount }, msg: `已撤回${amount}积分，用户余额: ${newBalance}` }
    } catch (err) {
      console.error('points-earn revoke error:', err)
      return { code: -1, msg: '积分撤回失败' }
    }
  }

  // 发放积分（默认 action）
  try {
    let targetUser = null

    if (targetOpenid) {
      const targetRes = await db.collection('users').where({ openid: targetOpenid }).get()
      if (targetRes.data.length > 0) targetUser = targetRes.data[0]
    } else if (phone) {
      const targetRes = await db.collection('users').where({ phone }).get()
      if (targetRes.data.length > 0) targetUser = targetRes.data[0]
    } else {
      // 没有指定目标，小程序端默认给管理员自己发放
      if (admin && admin.type === 'mini' && admin.user) {
        targetUser = admin.user
      } else {
        return { code: -1, msg: '网页端请指定目标用户（手机号或openid）' }
      }
    }

    if (!targetUser) {
      return { code: -1, msg: '目标用户不存在' }
    }

    if (!amount || amount <= 0) {
      return { code: -1, msg: '积分数量必须大于0' }
    }

    const transaction = await db.startTransaction()

    try {
      const newBalance = targetUser.points_balance + amount

      await transaction.collection('users')
        .doc(targetUser._id)
        .update({
          data: { points_balance: newBalance, updated_at: db.serverDate() }
        })

      await transaction.collection('points_records').add({
        data: {
          user_id: targetUser._id,
          openid: targetUser.openid,
          phone: targetUser.phone || phone || '',
          type: 'earn',
          amount: amount,
          balance_after: newBalance,
          note: note || '闲置物品评估',
          operator: getOperator(),
          created_at: db.serverDate()
        }
      })

      await transaction.commit()
      return { code: 0, data: { newBalance }, msg: '积分发放成功' }
    } catch (err) {
      await transaction.rollback()
      throw err
    }
  } catch (err) {
    console.error('points-earn error:', err)
    return { code: -1, msg: '积分发放失败' }
  }
}
