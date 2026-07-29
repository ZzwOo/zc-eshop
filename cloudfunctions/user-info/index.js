// 云函数：user-info
// 获取/更新用户信息
const cloud = require('wx-server-sdk')
cloud.init({ env: cloud.DYNAMIC_CURRENT_ENV })
const db = cloud.database()

exports.main = async (event, context) => {
  const openid = cloud.getWXContext().OPENID
  const { action, phone, nickname, avatar } = event

  try {
    if (action === 'get') {
      const userRes = await db.collection('users').where({ openid }).get()
      if (userRes.data.length > 0) {
        return { code: 0, data: userRes.data[0] }
      }
      return { code: -1, msg: '用户不存在' }
    }

    if (action === 'update') {
      const updateData = { updated_at: db.serverDate() }
      if (phone) updateData.phone = phone
      if (nickname) updateData.nickname = nickname
      if (avatar) updateData.avatar = avatar

      await db.collection('users').where({ openid }).update({ data: updateData })
      return { code: 0, data: null, msg: '更新成功' }
    }

    return { code: -1, msg: '未知操作' }
  } catch (err) {
    console.error('user-info error:', err)
    return { code: -1, msg: '操作失败' }
  }
}
