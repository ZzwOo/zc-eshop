// 云函数：points-spend
// 用户兑换权益时扣减积分
const cloud = require('wx-server-sdk')
cloud.init({ env: cloud.DYNAMIC_CURRENT_ENV })
const db = cloud.database()

exports.main = async (event, context) => {
  const openid = cloud.getWXContext().OPENID
  const { orderId, amount } = event

  if (!orderId || !amount || amount <= 0) {
    return { code: -1, msg: '参数错误' }
  }

  try {
    const transaction = await db.startTransaction()

    try {
      // 读取用户当前余额
      const userRes = await transaction.collection('users')
        .where({ openid })
        .get()

      if (userRes.data.length === 0) {
        await transaction.rollback()
        return { code: -1, msg: '用户不存在' }
      }

      const user = userRes.data[0]

      if (user.points_balance < amount) {
        await transaction.rollback()
        return { code: -1, msg: '积分不足' }
      }

      const newBalance = user.points_balance - amount

      // 更新余额
      await transaction.collection('users')
        .doc(user._id)
        .update({
          data: { points_balance: newBalance, updated_at: db.serverDate() }
        })

      // 写积分流水
      await transaction.collection('points_records').add({
        data: {
          user_id: user._id,
          openid,
          type: 'spend',
          amount: -amount,
          balance_after: newBalance,
          reference_id: orderId,
          note: '兑换权益',
          created_at: db.serverDate()
        }
      })

      await transaction.commit()
      return { code: 0, data: { newBalance }, msg: '积分扣减成功' }
    } catch (err) {
      await transaction.rollback()
      throw err
    }
  } catch (err) {
    console.error('points-spend error:', err)
    return { code: -1, msg: '积分扣减失败' }
  }
}
