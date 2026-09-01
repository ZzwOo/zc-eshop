// cloudfunctions/common/admin.js
// 统一管理员权限校验（支持小程序 openid + 网页端 token）

const cloud = require('wx-server-sdk')
cloud.init({ env: cloud.DYNAMIC_CURRENT_ENV })
const db = cloud.database()

const SESSION_EXPIRE_HOURS = 24

/**
 * 生成随机 token
 */
function generateToken() {
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZabcdefghjkmnpqrstuvwxyz23456789'
  let result = ''
  for (let i = 0; i < 32; i++) {
    result += chars.charAt(Math.floor(Math.random() * chars.length))
  }
  return result + Date.now().toString(36)
}

/**
 * 创建网页端管理会话，返回 token
 */
async function createSession() {
  const token = generateToken()
  const now = new Date()
  const expiresAt = new Date(now.getTime() + SESSION_EXPIRE_HOURS * 60 * 60 * 1000)

  await db.collection('admin_sessions').add({
    data: {
      token,
      created_at: db.serverDate(),
      expires_at: expiresAt,
      last_used_at: db.serverDate()
    }
  })

  return token
}

/**
 * 验证网页端 token 是否有效
 */
async function checkAdminToken(adminToken) {
  if (!adminToken) return null

  try {
    const res = await db.collection('admin_sessions')
      .where({ token: adminToken })
      .limit(1)
      .get()

    if (!res.data || res.data.length === 0) return null

    const session = res.data[0]

    // token 已过期
    if (session.expires_at && new Date(session.expires_at) < new Date()) {
      return null
    }

    // 更新最后使用时间
    try {
      await db.collection('admin_sessions').doc(session._id).update({
        data: { last_used_at: db.serverDate() }
      })
    } catch (e) {
      // 忽略非关键更新失败
    }

    return session
  } catch (err) {
    console.error('[checkAdminToken] 查询失败:', err)
    return null
  }
}

/**
 * 检查当前调用者是否为管理员
 * @param {object} event - 可选，包含 adminToken
 * @returns {Promise<object|null>} 管理员身份对象或 null
 *   - 小程序端：{ type: 'mini', openid, user }
 *   - 网页端：{ type: 'web', token, session }
 */
async function checkAdmin(event = {}) {
  const { adminToken } = event

  // 网页端 token 鉴权
  if (adminToken) {
    const session = await checkAdminToken(adminToken)
    if (!session) return null
    return { type: 'web', token: adminToken, session }
  }

  // 小程序端 openid 鉴权
  const { OPENID } = cloud.getWXContext()
  if (!OPENID) return null

  try {
    const res = await db.collection('users')
      .where({ openid: OPENID, is_admin: true })
      .limit(1)
      .get()

    if (res.data && res.data.length > 0) {
      return { type: 'mini', openid: OPENID, user: res.data[0] }
    }
  } catch (err) {
    console.error('[checkAdmin] 查询失败:', err)
  }
  return null
}

/**
 * 获取当前操作者标识（小程序 openid 或 web-admin）
 */
function getOperator() {
  const { OPENID } = cloud.getWXContext()
  return OPENID || 'web-admin'
}

/**
 * 检查当前调用者是否允许编辑权益（小程序白名单）
 * @param {object} admin - checkAdmin 返回的管理员对象
 * @returns {Promise<boolean>}
 */
async function checkRewardEditor(admin) {
  if (!admin) return false

  // 网页端不允许编辑权益
  if (admin.type === 'web') return false

  // 小程序端检查 openid 是否在白名单
  if (admin.type === 'mini' && admin.openid) {
    try {
      const res = await db.collection('admin_wx_whitelist')
        .where({ openid: admin.openid, enabled: true })
        .limit(1)
        .get()
      if (res.data && res.data.length > 0) return true
    } catch (err) {
      console.error('[checkRewardEditor] 查询白名单失败:', err)
    }
  }

  return false
}

module.exports = { checkAdmin, checkRewardEditor, createSession, checkAdminToken, getOperator }
