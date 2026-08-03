// 云函数：admin-set-password
// 网页端管理员修改密码

const cloud = require('wx-server-sdk')
const bcrypt = require('bcryptjs')

cloud.init({ env: cloud.DYNAMIC_CURRENT_ENV })
const db = cloud.database()
const { checkAdmin } = require('./common/admin')

const PASSWORD_KEY = 'password'
const PASSWORD_HASH_FIELD = 'password_hash'

exports.main = async (event, context) => {
  const { adminToken, oldPassword, newPassword, setupKey } = event

  if (!newPassword || newPassword.length < 6) {
    return { code: -1, msg: '新密码长度不能少于6位' }
  }

  try {
    // 首次初始化：通过 setupKey
    if (setupKey) {
      const expectedKey = await getSetupKey()
      if (setupKey !== expectedKey) {
        return { code: -1, msg: '初始化密钥错误' }
      }
      return await updatePassword(newPassword)
    }

    // 正常修改：需要 oldPassword 验证
    if (!oldPassword) {
      return { code: -1, msg: '请输入旧密码' }
    }

    const admin = await checkAdmin({ adminToken })
    if (!admin) {
      return { code: -1, msg: '无管理员权限或 token 已过期' }
    }

    const configRes = await db.collection('admin_config')
      .where({ key: PASSWORD_KEY })
      .limit(1)
      .get()

    const config = configRes.data && configRes.data[0]
    if (!config || !config[PASSWORD_HASH_FIELD]) {
      return { code: -1, msg: '管理员账号未初始化' }
    }

    const isMatch = bcrypt.compareSync(oldPassword, config[PASSWORD_HASH_FIELD])
    if (!isMatch) {
      return { code: -1, msg: '旧密码错误' }
    }

    return await updatePassword(newPassword, config._id)
  } catch (err) {
    console.error('[admin-set-password] 修改密码失败:', err)
    return { code: -1, msg: '修改密码失败' }
  }
}

async function updatePassword(newPassword, docId) {
  const hash = bcrypt.hashSync(newPassword, 10)

  if (docId) {
    await db.collection('admin_config').doc(docId).update({
      data: {
        [PASSWORD_HASH_FIELD]: hash,
        updated_at: db.serverDate()
      }
    })
  } else {
    await db.collection('admin_config').add({
      data: {
        key: PASSWORD_KEY,
        [PASSWORD_HASH_FIELD]: hash,
        created_at: db.serverDate(),
        updated_at: db.serverDate()
      }
    })
  }

  return { code: 0, msg: '密码修改成功' }
}

async function getSetupKey() {
  // 从环境变量或数据库获取初始化密钥
  // 默认使用环境变量 ADMIN_SETUP_KEY，未设置时使用固定兜底值（建议部署后修改）
  return process.env.ADMIN_SETUP_KEY || 'zc-eshop-setup-2026'
}
