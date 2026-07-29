// 云函数：order-verify
// 管理员核销订单（主理人确认）+ 用户查看订单详情 + 退款
const cloud = require('wx-server-sdk')
cloud.init({ env: cloud.DYNAMIC_CURRENT_ENV })
const db = cloud.database()

exports.main = async (event, context) => {
  const openid = cloud.getWXContext().OPENID
  const { action, redeemCode, orderId } = event

  try {
    // ===== 用户操作：查看订单详情（订单所有者或管理员可见）=====
    if (action === 'orderDetail') {
      if (!orderId) {
        return { code: -1, msg: '缺少订单ID' }
      }

      let orderRes
      try {
        orderRes = await db.collection('orders').doc(orderId).get()
      } catch (e) {
        return { code: -1, msg: '订单不存在' }
      }

      const order = orderRes.data
      if (!order) {
        return { code: -1, msg: '订单不存在' }
      }

      // 权限检查：只有订单所有者或管理员可以查看
      const orderOpenid = order.openid || ''
      const isOwner = orderOpenid === openid
      const isAdmin = (await db.collection('users').where({ openid, is_admin: true }).count()).total > 0

      if (!isOwner && !isAdmin) {
        return { code: -1, msg: '订单不存在' }
      }

      // 兼容门店好物订单（没有 reward_name 字段）
      if (!order.reward_name) {
        order.reward_name = '门店好物消费'
      }

      // 管理员查看时，附加顾客信息便于核对
      if (isAdmin) {
        try {
          const userRes = await db.collection('users').where({ openid: orderOpenid }).limit(1).get()
          if (userRes.data.length > 0) {
            const u = userRes.data[0]
            order.customer_info = {
              nickname: u.nickname || '',
              phone: u.phone || '',
              openid: orderOpenid
            }
          }
        } catch (e) {
          console.error('[orderDetail] 查询用户信息失败:', e)
        }
      }

      return { code: 0, data: order }
    }

    // ===== 用户操作：查询我的订单列表 =====
    if (action === 'myOrders') {
      const { status } = event
      let where = { openid }
      if (status && status !== 'all') {
        where.status = status
      }

      const res = await db.collection('orders')
        .where(where)
        .orderBy('created_at', 'desc')
        .limit(50)
        .get()

      // 排除门店好物订单（走独立流程，不在「我的兑换」展示）
      const list = res.data.filter(o => o.type !== 'shop_use')

      return { code: 0, data: { list } }
    }

    // 管理员操作：验证管理员权限
    const adminRes = await db.collection('users').where({
      openid: openid,
      is_admin: true
    }).get()

    if (adminRes.data.length === 0) {
      return { code: -1, msg: '无管理员权限' }
    }

    // 通过兑换码核销
    if (action === 'verifyByCode') {
      if (!redeemCode) {
        return { code: -1, msg: '请输入兑换码' }
      }

      const orderRes = await db.collection('orders').where({ redeem_code: redeemCode }).get()

      if (orderRes.data.length === 0) {
        return { code: -1, msg: '兑换码不存在' }
      }

      const order = orderRes.data[0]

      // 过期检查
      if (order.expires_at && new Date(order.expires_at) < new Date()) {
        // 标记为过期
        await db.collection('orders').doc(order._id).update({
          data: { status: 'expired', updated_at: db.serverDate() }
        })
        return { code: -1, msg: '该核销码已过期（有效期3个月）' }
      }

      if (order.status !== 'pending') {
        return { code: -1, msg: '该订单已核销或已失效' }
      }

      // 核销
      await db.collection('orders').doc(order._id).update({
        data: {
          status: 'used',
          brand_confirmed: true,
          used_at: db.serverDate(),
          verified_by: openid
        }
      })

      return {
        code: 0,
        data: {
          orderId: order._id,
          rewardName: order.reward_name,
          userName: order.openid
        },
        msg: '核销成功'
      }
    }

    // 通过订单ID核销
    if (action === 'verifyById') {
      if (!orderId) {
        return { code: -1, msg: '缺少订单ID' }
      }

      const orderDoc = await db.collection('orders').doc(orderId).get()
      const order = orderDoc.data

      // 过期检查
      if (order.expires_at && new Date(order.expires_at) < new Date()) {
        await db.collection('orders').doc(orderId).update({
          data: { status: 'expired', updated_at: db.serverDate() }
        })
        return { code: -1, msg: '该核销码已过期（有效期3个月）' }
      }

      if (order.status !== 'pending') {
        return { code: -1, msg: '该订单已核销或已失效' }
      }

      await db.collection('orders').doc(orderId).update({
        data: {
          status: 'used',
          brand_confirmed: true,
          used_at: db.serverDate(),
          verified_by: openid
        }
      })

      return { code: 0, data: null, msg: '核销成功' }
    }

    // ===== 管理员退款（3个月内可退） =====
    if (action === 'refund') {
      if (!orderId) {
        return { code: -1, msg: '缺少订单ID' }
      }

      let orderDoc
      try {
        orderDoc = await db.collection('orders').doc(orderId).get()
      } catch (e) {
        return { code: -1, msg: '订单不存在' }
      }

      const order = orderDoc.data

      // 只能退 pending 状态的订单
      if (order.status !== 'pending') {
        return { code: -1, msg: '只能退未使用的订单' }
      }

      // 3个月有效期检查：超过3个月不可退
      if (order.expires_at && new Date(order.expires_at) < new Date()) {
        return { code: -1, msg: '已超过3个月有效期，不可退款' }
      }

      // 退回积分
      const refundPoints = order.points_amount || order.points_deduction || 0
      if (refundPoints > 0) {
        // 找到用户
        const orderOpenid = order.openid || order.user_id || ''
        const uRes = await db.collection('users').where({ openid: orderOpenid }).get()
        if (uRes.data.length > 0) {
          const uDoc = uRes.data[0]
          const newBalance = (uDoc.points_balance || 0) + refundPoints

          await db.collection('users').doc(uDoc._id).update({
            data: {
              points_balance: newBalance,
              updated_at: db.serverDate()
            }
          })

          // 写积分流水
          await db.collection('points_records').add({
            data: {
              user_id: uDoc._id,
              openid: orderOpenid,
              type: 'refund',
              amount: refundPoints,
              balance_after: newBalance,
              note: '退款退回：' + (order.reward_name || '门店好物消费'),
              reference_id: orderId,
              operator: openid,
              created_at: db.serverDate()
            }
          })
        }
      }

      // 标记订单为已退款
      await db.collection('orders').doc(orderId).update({
        data: {
          status: 'cancelled',
          cancelled_at: db.serverDate(),
          cancel_reason: '管理员退款',
          refunded_points: refundPoints,
          updated_at: db.serverDate()
        }
      })

      // 恢复库存（如果是标准权益订单）
      if (order.reward_id && order.pay_type !== 'shop_use') {
        try {
          await db.collection('rewards').doc(order.reward_id).update({
            data: {
              stock: db.command.inc(1),
              updated_at: db.serverDate()
            }
          })
        } catch (e) {
          console.error('恢复库存失败:', e)
        }
      }

      return { code: 0, data: { refundedPoints: refundPoints }, msg: `退款成功，已退回${refundPoints}积分` }
    }

    // 获取待核销订单列表
    if (action === 'listPending') {
      const res = await db.collection('orders')
        .where({ status: 'pending' })
        .orderBy('created_at', 'desc')
        .limit(50)
        .get()

      return { code: 0, data: { list: res.data } }
    }

    // 获取核销记录
    if (action === 'listVerified') {
      const res = await db.collection('orders')
        .where({ status: 'used' })
        .orderBy('used_at', 'desc')
        .limit(50)
        .get()

      return { code: 0, data: { list: res.data } }
    }

    return { code: -1, msg: '未知操作' }
  } catch (err) {
    console.error('order-verify error:', err)
    return { code: -1, msg: '操作失败' }
  }
}
