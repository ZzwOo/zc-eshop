// 云函数：admin-stats
// 管理后台数据统计看板

const cloud = require('wx-server-sdk')
cloud.init({ env: cloud.DYNAMIC_CURRENT_ENV })
const db = cloud.database()
const _ = db.command
const { checkAdmin } = require('./common/admin')

function formatDateShort(date) {
  return `${date.getMonth() + 1}/${date.getDate()}`
}

exports.main = async (event, context) => {
  const { adminToken, range = 'today' } = event

  const admin = await checkAdmin({ adminToken })
  if (!admin) {
    return { code: -1, msg: '无管理员权限' }
  }

  try {
    const now = new Date()
    let startTime = new Date(now.getFullYear(), now.getMonth(), now.getDate())
    let endTime = new Date(now.getFullYear(), now.getMonth(), now.getDate() + 1)

    if (range === 'week') {
      const day = now.getDay() || 7
      startTime = new Date(now.getFullYear(), now.getMonth(), now.getDate() - day + 1)
      endTime = new Date(now.getFullYear(), now.getMonth(), now.getDate() + 1)
    } else if (range === 'month') {
      startTime = new Date(now.getFullYear(), now.getMonth(), 1)
      endTime = new Date(now.getFullYear(), now.getMonth() + 1, 1)
    } else if (range === 'all') {
      startTime = new Date(2000, 0, 1)
      endTime = new Date(now.getFullYear(), now.getMonth(), now.getDate() + 1)
    }

    const timeRange = _.and(_.gte(startTime), _.lt(endTime))

    // 今日发放积分
    const pointsRes = await db.collection('points_records')
      .where({
        type: 'earn',
        created_at: timeRange
      })
      .get()
    const pointsIssued = pointsRes.data.reduce((sum, r) => sum + (r.amount || 0), 0)

    // 今日创建订单
    const ordersCreatedRes = await db.collection('orders')
      .where({
        created_at: timeRange
      })
      .count()

    // 今日核销订单
    const ordersVerifiedRes = await db.collection('orders')
      .where({
        status: 'used',
        used_at: timeRange
      })
      .count()

    // 总用户数
    const usersRes = await db.collection('users').count()

    // 总权益数
    const rewardsRes = await db.collection('rewards').count()

    // 总订单数
    const allOrdersRes = await db.collection('orders').count()

    // 积分余额总和
    const allUsersRes = await db.collection('users').get()
    const totalPointsBalance = allUsersRes.data.reduce((sum, u) => sum + (u.points_balance || 0), 0)

    // ===== 按分类统计权益 =====
    const rewardsListRes = await db.collection('rewards').get()
    const rewardsByCategory = {}
    for (const r of rewardsListRes.data) {
      const c = r.category || 'unknown'
      if (!rewardsByCategory[c]) {
        rewardsByCategory[c] = { total: 0, active: 0, inactive: 0, stock: 0 }
      }
      rewardsByCategory[c].total++
      if (r.status === 'active') {
        rewardsByCategory[c].active++
      } else {
        rewardsByCategory[c].inactive++
      }
      if (r.stock !== -1 && typeof r.stock === 'number') {
        rewardsByCategory[c].stock += r.stock
      }
    }

    // ===== 按分类统计订单（时间范围内） =====
    const rangeOrdersRes = await db.collection('orders')
      .where({
        created_at: timeRange
      })
      .get()

    const rewardsMap = {}
    for (const r of rewardsListRes.data) {
      rewardsMap[r._id] = r.category || 'unknown'
    }

    const ordersByCategory = {}
    for (const o of rangeOrdersRes.data) {
      const c = rewardsMap[o.reward_id] || 'unknown'
      if (!ordersByCategory[c]) {
        ordersByCategory[c] = { created: 0, verified: 0 }
      }
      ordersByCategory[c].created++
      if (o.status === 'used' && o.used_at) {
        const usedAt = new Date(o.used_at)
        if (usedAt >= startTime && usedAt < endTime) {
          ordersByCategory[c].verified++
        }
      }
    }

    // ===== 最近 7 天趋势 =====
    const trendDays = 7
    const trendStart = new Date(now.getFullYear(), now.getMonth(), now.getDate() - trendDays + 1)
    const trendMap = {}
    for (let i = trendDays - 1; i >= 0; i--) {
      const d = new Date(now.getFullYear(), now.getMonth(), now.getDate() - i)
      const key = formatDateShort(d)
      trendMap[key] = { date: key, points: 0, ordersCreated: 0, ordersVerified: 0 }
    }

    const trendPointsRes = await db.collection('points_records')
      .where({
        type: 'earn',
        created_at: _.and(_.gte(trendStart), _.lt(endTime))
      })
      .get()
    const trendOrdersCreatedRes = await db.collection('orders')
      .where({
        created_at: _.and(_.gte(trendStart), _.lt(endTime))
      })
      .get()
    const trendOrdersVerifiedRes = await db.collection('orders')
      .where({
        status: 'used',
        used_at: _.and(_.gte(trendStart), _.lt(endTime))
      })
      .get()

    for (const r of trendPointsRes.data) {
      const key = formatDateShort(new Date(r.created_at))
      if (trendMap[key]) trendMap[key].points += r.amount || 0
    }
    for (const o of trendOrdersCreatedRes.data) {
      const key = formatDateShort(new Date(o.created_at))
      if (trendMap[key]) trendMap[key].ordersCreated++
    }
    for (const o of trendOrdersVerifiedRes.data) {
      const key = formatDateShort(new Date(o.used_at))
      if (trendMap[key]) trendMap[key].ordersVerified++
    }

    const trend = Object.values(trendMap)

    return {
      code: 0,
      data: {
        range,
        startTime,
        endTime,
        pointsIssued,
        ordersCreated: ordersCreatedRes.total,
        ordersVerified: ordersVerifiedRes.total,
        totalUsers: usersRes.total,
        totalRewards: rewardsRes.total,
        totalOrders: allOrdersRes.total,
        totalPointsBalance,
        rewardsByCategory,
        ordersByCategory,
        trend
      }
    }
  } catch (err) {
    console.error('[admin-stats] 统计失败:', err)
    return { code: -1, msg: `获取统计数据失败: ${err.message || '请重试'}` }
  }
}
