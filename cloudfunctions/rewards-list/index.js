// 云函数：rewards-list
// 获取权益列表（支持分类筛选）或获取单个权益详情
const cloud = require('wx-server-sdk')
cloud.init({ env: cloud.DYNAMIC_CURRENT_ENV })
const db = cloud.database()

exports.main = async (event, context) => {
  const { action, category, status = 'active', page = 0, pageSize = 20, id, admin } = event

  try {
    // 更新权益状态（上线/下线）
    if (action === 'updateStatus' && id) {
      const newStatus = event.newStatus || 'offline'
      await db.collection('rewards').doc(id).update({
        data: { status: newStatus, updated_at: new Date() }
      })
      return { code: 0, msg: `权益状态已更新为 ${newStatus}` }
    }

    // 获取单个权益详情
    if (action === 'detail' && id) {
      const res = await db.collection('rewards').doc(id).get()
      return { code: 0, data: res.data }
    }

    // 获取权益列表
    // admin=true 时返回所有权益（不过滤 status），供管理后台使用
    let query
    if (admin) {
      query = db.collection('rewards').where({})
    } else {
      query = db.collection('rewards').where({ status })
    }

    if (category) {
      query = query.where({ category })
    }

    const countRes = await query.count()
    const total = countRes.total

    const res = await query
      .orderBy('created_at', 'desc')
      .skip(page * pageSize)
      .limit(pageSize)
      .get()

    return {
      code: 0,
      data: {
        list: res.data,
        total,
        hasMore: (page + 1) * pageSize < total
      }
    }
  } catch (err) {
    console.error('rewards-list error:', err)
    return { code: -1, msg: '获取权益列表失败' }
  }
}
