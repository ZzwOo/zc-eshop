// cloudfunctions/common/admin.js
// 统一管理员权限校验

const cloud = require('wx-server-sdk')
cloud.init({ env: cloud.DYNAMIC_CURRENT_ENV })
const db = cloud.database()

/**
 * 检查当前调用者是否为管理员
 * @returns {Promise<object|null>} 管理员用户记录或 null
 */
async function checkAdmin() {
  const { OPENID } = cloud.getWXContext()
  if (!OPENID) return null

  try {
    const res = await db.collection('users')
      .where({ openid: OPENID, is_admin: true })
      .limit(1)
      .get()

    if (res.data && res.data.length > 0) {
      return res.data[0]
    }
  } catch (err) {
    console.error('[checkAdmin] 查询失败:', err)
  }
  return null
}

module.exports = { checkAdmin }
