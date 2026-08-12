// 云函数：admin-login
// 网页端管理员密码登录

const cloud = require('wx-server-sdk')
const bcrypt = require('bcryptjs')

cloud.init({ env: cloud.DYNAMIC_CURRENT_ENV })
const db = cloud.database()
const { createSession } = require('./common/admin')

const PASSWORD_KEY = 'password'
const PASSWORD_HASH_FIELD = 'password_hash'
const ADMIN_CONFIG_ID = 'admin_config'

exports.main = async (event, context) => {
  const { password } = event

  if (!password) {
    return { code: -1, msg: '请输入密码' }
  }

  try {
    // 获取管理员配置
    const configRes = await db.collection('admin_config')
      .where({ key: PASSWORD_KEY })
      .limit(1)
      .get()

    if (!configRes.data || configRes.data.length === 0 || !configRes.data[0][PASSWORD_HASH_FIELD]) {
      return { code: -1, msg: '管理员账号未初始化' }
    }

    const config = configRes.data[0]

    // 验证密码
    const isMatch = bcrypt.compareSync(password, config[PASSWORD_HASH_FIELD])
    if (!isMatch) {
      return { code: -1, msg: '密码错误' }
    }

    // 创建 session
    const token = await createSession()

    return {
      code: 0,
      data: {
        token,
        expires_in: 24 * 60 * 60 // 24小时，秒
      },
      msg: '登录成功'
    }
  } catch (err) {
    console.error('[admin-login] 登录失败:', err)
    return { code: -1, msg: `登录失败: ${err.message || '请重试'}` }
  }
}
