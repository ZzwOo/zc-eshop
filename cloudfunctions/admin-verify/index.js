// 云函数：admin-verify
// 验证网页端 token 是否有效

const cloud = require('wx-server-sdk')
cloud.init({ env: cloud.DYNAMIC_CURRENT_ENV })
const { checkAdmin } = require('./common/admin')

exports.main = async (event, context) => {
  const { adminToken } = event

  if (!adminToken) {
    return { code: -1, msg: '缺少 token' }
  }

  const admin = await checkAdmin({ adminToken })
  if (!admin) {
    return { code: -1, msg: 'token 无效或已过期' }
  }

  return {
    code: 0,
    data: {
      type: admin.type,
      valid: true
    },
    msg: '验证通过'
  }
}
