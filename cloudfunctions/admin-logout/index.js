// 云函数：admin-logout
// 网页端管理员注销

const cloud = require('wx-server-sdk')
cloud.init({ env: cloud.DYNAMIC_CURRENT_ENV })
const db = cloud.database()
const { checkAdminToken } = require('./common/admin')

exports.main = async (event, context) => {
  const { adminToken } = event

  if (!adminToken) {
    return { code: -1, msg: '缺少 token' }
  }

  try {
    const session = await checkAdminToken(adminToken)
    if (!session) {
      return { code: 0, msg: '已经注销' }
    }

    await db.collection('admin_sessions').doc(session._id).remove()

    return { code: 0, msg: '注销成功' }
  } catch (err) {
    console.error('[admin-logout] 注销失败:', err)
    return { code: -1, msg: '注销失败' }
  }
}
