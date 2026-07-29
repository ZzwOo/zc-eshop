/**
 * 权限验证工具
 */

const { ADMIN_OPENIDS } = require('./constants')

/**
 * 检查当前用户是否为管理员
 * @param {string} openid
 * @returns {boolean}
 */
const isAdmin = (openid) => {
  return ADMIN_OPENIDS.includes(openid)
}

/**
 * 获取用户 openid（通过云函数 login）
 * @returns {Promise<string>}
 */
const getOpenId = async () => {
  const res = await wx.cloud.callFunction({ name: 'login' })
  if (res.result && res.result.openid) {
    return res.result.openid
  }
  return ''
}

module.exports = { isAdmin, getOpenId }
