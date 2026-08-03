// 云函数：admin-stats
// 管理后台数据统计看板

const cloud = require('wx-server-sdk')
cloud.init({ env: cloud.DYNAMIC_CURRENT_ENV })
const db = cloud.database()
const _ = db.command
const { checkAdmin } = require('./common/admin')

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
    }

    const timeQuery = _.and(
      _.gte('created_at', startTime),
      _.lt('created_at', endTime)
    )

    // 今日发放积分
    const pointsRes = await db.collection('points_records')
      .where(_.and({ type: 'earn' }, timeQuery))
      .get()
    const pointsIssued = pointsRes.data.reduce((sum, r) => sum + (r.amount || 0), 0)

    // 今日创建订单
    const ordersCreatedRes = await db.collection('orders')
      .where(timeQuery)
      .count()

    // 今日核销订单
    const ordersVerifiedRes = await db.collection('orders')
      .where(_.and(
        { status: 'used' },
        _.gte('used_at', startTime),
        _.lt('used_at', endTime)
      ))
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
        totalPointsBalance
      }
    }
  } catch (err) {
    console.error('[admin-stats] 统计失败:', err)
    return { code: -1, msg: '获取统计数据失败' }
  }
}
