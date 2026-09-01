// 云函数：init-db
// 初始化数据库集合（仅首次部署时使用）

const cloud = require('wx-server-sdk')

cloud.init({ env: cloud.DYNAMIC_CURRENT_ENV })
const db = cloud.database()

const COLLECTIONS = [
  'admin_config',
  'admin_sessions',
  'admin_wx_whitelist',
  'banners',
  'orders',
  'points_records',
  'rewards',
  'users'
]

// 默认权益编辑白名单
const DEFAULT_REWARD_EDITORS = [
  {
    openid: 'opSw53bEqmnDONjk02AqLvkUDSrY',
    role: 'reward_editor',
    nickname: '合作伙伴',
    enabled: true
  }
]

exports.main = async (event, context) => {
  try {
    const results = []

    for (const name of COLLECTIONS) {
      try {
        await db.createCollection(name)
        results.push({ collection: name, status: 'created' })
      } catch (err) {
        if (err.message && err.message.includes('already exists')) {
          results.push({ collection: name, status: 'existed' })
        } else {
          results.push({ collection: name, status: 'error', msg: err.message })
        }
      }
    }

    // 初始化默认权益编辑白名单
    for (const editor of DEFAULT_REWARD_EDITORS) {
      try {
        const existRes = await db.collection('admin_wx_whitelist')
          .where({ openid: editor.openid, role: editor.role })
          .limit(1)
          .get()
        if (existRes.data && existRes.data.length === 0) {
          await db.collection('admin_wx_whitelist').add({
            data: {
              ...editor,
              created_at: db.serverDate(),
              updated_at: db.serverDate()
            }
          })
          results.push({ collection: 'admin_wx_whitelist', action: 'insert_editor', openid: editor.openid, status: 'created' })
        } else {
          results.push({ collection: 'admin_wx_whitelist', action: 'insert_editor', openid: editor.openid, status: 'existed' })
        }
      } catch (err) {
        results.push({ collection: 'admin_wx_whitelist', action: 'insert_editor', openid: editor.openid, status: 'error', msg: err.message })
      }
    }

    return {
      code: 0,
      data: results,
      msg: '数据库集合初始化完成'
    }
  } catch (err) {
    console.error('[init-db] 初始化失败:', err)
    return { code: -1, msg: `初始化失败: ${err.message || '请重试'}` }
  }
}
