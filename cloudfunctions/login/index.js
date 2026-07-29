// 云函数：login
// 获取用户 openid，首次登录自动创建用户记录
const cloud = require('wx-server-sdk')
cloud.init({ env: cloud.DYNAMIC_CURRENT_ENV })
const db = cloud.database()

exports.main = async (event, context) => {
  const wxContext = cloud.getWXContext()
  const openid = wxContext.OPENID

  try {
    // 检查用户是否已存在
    const userRes = await db.collection('users').where({ openid }).get()

    if (userRes.data.length === 0) {
      // 首次登录，创建用户
      await db.collection('users').add({
        data: {
          openid,
          phone: '',
          nickname: '',
          avatar: '',
          points_balance: 0,
          is_admin: false,
          created_at: db.serverDate(),
          updated_at: db.serverDate()
        }
      })
    }

    return {
      code: 0,
      openid,
      data: {
        openid,
        isNew: userRes.data.length === 0
      }
    }
  } catch (err) {
    console.error('login error:', err)
    return { code: -1, msg: '登录失败' }
  }
}
