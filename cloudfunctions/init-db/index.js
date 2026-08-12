// 云函数：init-db
// 初始化数据库集合（仅首次部署时使用）

const cloud = require('wx-server-sdk')

cloud.init({ env: cloud.DYNAMIC_CURRENT_ENV })
const db = cloud.database()

const COLLECTIONS = [
  'admin_config',
  'admin_sessions',
  'banners',
  'orders',
  'points_records',
  'rewards',
  'users'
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
