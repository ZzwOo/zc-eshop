// 云函数：order-create
// 用户创建兑换订单（纯积分 / 混合支付）
const cloud = require('wx-server-sdk')
cloud.init({ env: cloud.DYNAMIC_CURRENT_ENV })
const db = cloud.database()

// 生成16位兑换码（字母+数字，排除易混淆字符 0/O/I/1/l）
const generateCode = () => {
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZabcdefghjkmnpqrstuvwxyz23456789'
  let code = ''
  for (let i = 0; i < 16; i++) {
    code += chars.charAt(Math.floor(Math.random() * chars.length))
  }
  return code
}

// 确保兑换码唯一
const getUniqueCode = async () => {
  let code = ''
  let exists = true
  while (exists) {
    code = generateCode()
    const check = await db.collection('orders').where({ redeem_code: code }).count()
    exists = check.total > 0
  }
  return code
}

exports.main = async (event, context) => {
  const openid = cloud.getWXContext().OPENID

  // ===== 支付成功确认（混合支付回调） =====
  if (event.action === 'confirm_by_payment') {
    // 允许手动传 openid 覆盖（用于管理员从控制台修复卡住的订单）
    const effectiveOpenid = event.openid || openid
    return await confirmByPayment(event, effectiveOpenid)
  }

  // ===== 取消订单（支付失败/取消时调用） =====
  if (event.action === 'cancel') {
    return await cancelOrder(event, openid)
  }

  // ===== 创建订单 =====
  const { rewardId, payType, pointsAmount, cashAmount } = event

  if (!rewardId || !payType) {
    return { code: -1, msg: '参数错误' }
  }

  try {
    // 查询权益信息
    const rewardRes = await db.collection('rewards').doc(rewardId).get()
    const reward = rewardRes.data

    if (!reward || reward.status !== 'active') {
      return { code: -1, msg: '权益不可用' }
    }

    // 检查库存
    if (reward.stock !== -1 && reward.stock <= 0) {
      return { code: -1, msg: '库存不足' }
    }

    // 检查有效期
    if (reward.valid_until && new Date(reward.valid_until) < new Date()) {
      return { code: -1, msg: '权益已过期' }
    }

    // 限购检查：同一用户不可重复兑换同一权益（pending或pending_confirmation状态）
    const existingOrderRes = await db.collection('orders').where({
      openid,
      reward_id: rewardId,
      status: db.command.in(['pending', 'pending_confirmation'])
    }).count()

    if (existingOrderRes.total > 0) {
      return { code: -1, msg: '您已有该权益的待使用订单，不可重复兑换' }
    }

    // 获取用户信息
    const userRes = await db.collection('users').where({ openid }).get()
    if (userRes.data.length === 0) {
      return { code: -1, msg: '用户不存在' }
    }
    const user = userRes.data[0]

    // ── 纯积分兑换 ──
    if (payType === 'points') {
      return await createPointsOrder(event, user, openid, reward)
    }

    // ── 混合支付（积分+现金）──
    if (payType === 'mixed') {
      return await createMixedOrder(event, user, openid, reward)
    }

    return { code: -1, msg: '不支持的支付类型' }
  } catch (err) {
    console.error('order-create error:', err)
    return { code: -1, msg: '创建订单失败: ' + (err.message || '') }
  }
}

// ════════════════════════════════════════
// 取消订单（支付失败/用户取消支付时调用）
// ════════════════════════════════════════
async function cancelOrder(event, openid) {
  const { orderId } = event
  if (!orderId) {
    return { code: -1, msg: '缺少订单ID' }
  }

  // 查询订单
  let orderRes
  try {
    orderRes = await db.collection('orders').doc(orderId).get()
  } catch (e) {
    return { code: -1, msg: '订单不存在' }
  }

  const order = orderRes.data

  // 权限检查：只能取消自己的订单
  if (order.openid !== openid) {
    return { code: -1, msg: '无权操作此订单' }
  }

  // 只有 pending_confirmation 状态的混合支付订单可以取消
  if (order.status !== 'pending_confirmation') {
    return { code: -1, msg: '订单状态不可取消' }
  }

  // 标记订单为 cancelled
  await db.collection('orders').doc(orderId).update({
    data: {
      status: 'cancelled',
      cancelled_at: db.serverDate(),
      cancel_reason: '支付取消',
      updated_at: db.serverDate()
    }
  })

  console.log('[order-create cancel] 订单已取消:', orderId)

  return { code: 0, data: { success: true }, msg: '订单已取消' }
}

// ════════════════════════════════════════
// 纯积分兑换订单
// ════════════════════════════════════════
async function createPointsOrder(event, user, openid, reward) {
  const { rewardId, pointsAmount, priceType, selectedPrice, quantity } = event
  const costPoints = pointsAmount || reward.points_price

  // 积分余额检查
  if (user.points_balance < costPoints) {
    return { code: -1, msg: '积分不足' }
  }

  // 生成唯一兑换码
  const redeemCode = await getUniqueCode()

  // 过期时间：默认3个月
  const expiresAt = reward.valid_until
    ? new Date(reward.valid_until)
    : new Date(Date.now() + 90 * 24 * 60 * 60 * 1000)

  // 创建订单
  const order = {
    user_id: user._id,
    openid,
    reward_id: rewardId,
    reward_name: reward.name,
    reward_image: reward.image,
    pay_type: 'points',
    points_amount: costPoints,
    cash_amount: 0,
    redeem_code: redeemCode,
    redeem_type: reward.redeem_type,
    brand_info: reward.brand_info || '',
    status: 'pending',
    brand_confirmed: false,
    expires_at: expiresAt,
    created_at: db.serverDate(),
    used_at: null,
    price_type: priceType || 'fixed',
    selected_price: selectedPrice || null,
    quantity: quantity || null
  }

  const orderRes = await db.collection('orders').add({ data: order })

  // 扣减积分
  const newBalance = user.points_balance - costPoints
  await db.collection('users').doc(user._id).update({
    data: {
      points_balance: newBalance,
      updated_at: db.serverDate()
    }
  })

  // 写积分流水
  await db.collection('points_records').add({
    data: {
      user_id: user._id,
      openid,
      type: 'spend',
      amount: -costPoints,
      balance_after: newBalance,
      reference_id: orderRes._id,
      note: '兑换：' + reward.name,
      created_at: db.serverDate()
    }
  })

  // 扣减库存
  if (reward.stock !== -1) {
    await db.collection('rewards').doc(rewardId).update({
      data: { stock: Math.max(0, reward.stock - 1), updated_at: db.serverDate() }
    })
  }

  return {
    code: 0,
    data: {
      orderId: orderRes._id,
      redeemCode,
      expiresAt
    },
    msg: '兑换成功'
  }
}

// ════════════════════════════════════════
// 混合支付订单（积分不足时补现金）
// ════════════════════════════════════════
async function createMixedOrder(event, user, openid, reward) {
  const { rewardId, pointsAmount, cashAmount, totalPrice, priceType, selectedPrice, quantity } = event

  // 实际可扣积分（取前端传的值和数据库值中较小的）
  const actualDeduction = Math.min(pointsAmount || 0, user.points_balance || 0)
  const finalCashNeeded = Math.max(0, cashAmount || 0)

  console.log('[order-create mixed]', {
    前端传pointsAmount: pointsAmount,
    数据库余额: user.points_balance,
    实际扣积分: actualDeduction,
    需付现金: finalCashNeeded,
    总价: totalPrice
  })

  // 生成唯一兑换码
  const redeemCode = await getUniqueCode()

  // 过期时间：默认3个月
  const expiresAt = reward.valid_until
    ? new Date(reward.valid_until)
    : new Date(Date.now() + 90 * 24 * 60 * 60 * 1000)

  // 创建待支付订单
  const order = {
    user_id: user._id,
    openid,
    reward_id: rewardId,
    reward_name: reward.name,
    reward_image: reward.image,
    pay_type: 'mixed',
    points_amount: actualDeduction,
    cash_amount: finalCashNeeded,
    total_points: totalPrice || actualDeduction + finalCashNeeded,
    redeem_code: redeemCode,
    redeem_type: reward.redeem_type,
    brand_info: reward.brand_info || '',
    status: 'pending_confirmation',   // 等待微信支付完成
    brand_confirmed: false,
    expires_at: expiresAt,
    created_at: db.serverDate(),
    used_at: null,
    price_type: priceType || 'fixed',
    selected_price: selectedPrice || null,
    quantity: quantity || null
  }

  const orderRes = await db.collection('orders').add({ data: order })
  const orderId = orderRes._id

  console.log('[order-create mixed] 订单已创建, orderId:', orderId)

  // 如果需要现金支付 → 调用微信支付统一下单
  let payment = null
  if (finalCashNeeded > 0) {
    try {
      const payRes = await cloud.callFunction({
        name: 'wxpay',
        data: {
          action: 'unifiedorder',
          orderId: orderId,
          amount: finalCashNeeded,
          description: `转厝兑换「${reward.name}」差价`,
          openid
        }
      })
      console.log('[order-create mixed] wxpay返回:', JSON.stringify(payRes.result))
      if (payRes.result && payRes.result.code === 0 && payRes.result.data && payRes.result.data.payment) {
        payment = payRes.result.data.payment
      } else {
        const errMsg = (payRes.result && payRes.result.msg) || '支付下单失败'
        console.error('[order-create mixed] wxpay失败:', errMsg)
        // 清理已创建的订单
        await db.collection('orders').doc(orderId).remove()
        return { code: -1, msg: '微信支付失败: ' + errMsg }
      }
    } catch (e) {
      console.error('[order-create mixed] 调用wxpay异常:', e)
      // 清理已创建的订单
      await db.collection('orders').doc(orderId).remove()
      return { code: -1, msg: '微信支付异常: ' + (e.message || '') }
    }
  }

  // 返回结果给前端
  return {
    code: 0,
    data: {
      orderId: orderId,
      redeemCode: payment ? null : redeemCode,   // 有支付时不立即给核销码，等确认后再给
      payment: payment,                          // 微信支付参数（有则需前端调起支付）
      cashToPay: finalCashNeeded
    },
    msg: payment ? '请完成支付' : '下单成功'
  }
}

// ════════════════════════════════════════
// 微信支付成功后的订单确认
// ════════════════════════════════════════
async function confirmByPayment(event, openid) {
  const { orderId } = event
  if (!orderId) {
    return { code: -1, msg: '缺少订单ID' }
  }

  // 查询订单
  let orderRes
  try {
    orderRes = await db.collection('orders').doc(orderId).get()
  } catch (e) {
    return { code: -1, msg: '订单不存在' }
  }

  const order = orderRes.data

  // 幂等检查：已经确认过了直接返回成功
  if (order.status !== 'pending_confirmation') {
    return { code: 0, data: { success: true, alreadyDone: true, redeemCode: order.redeem_code } }
  }

  // 权限检查
  if (order.openid !== openid) {
    return { code: -1, msg: '无权操作此订单' }
  }

  // 如果有现金支付，验证微信支付状态
  if (order.cash_amount > 0) {
    try {
      const queryRes = await cloud.callFunction({
        name: 'wxpay',
        data: { action: 'orderquery', orderId: orderId }
      })
      if (!queryRes.result || queryRes.result.code !== 0) {
        const qMsg = (queryRes.result && queryRes.result.msg) || ''
        return { code: -1, msg: '支付状态查询失败: ' + qMsg }
      }
      const tradeState = queryRes.result.data && queryRes.result.data.tradeState
      const tradeStateDesc = (queryRes.result.data && queryRes.result.data.tradeStateDesc) || tradeState || 'UNKNOWN'
      if (tradeState !== 'SUCCESS') {
        return { code: -1, msg: '支付未完成，当前状态: ' + tradeStateDesc }
      }
    } catch (e) {
      console.error('[order-create confirm] 查询支付状态失败:', e)
      return { code: -1, msg: '支付状态验证失败' }
    }
  }

  // 扣除积分部分
  if (order.points_amount > 0) {
    // 重新获取用户最新数据
    const uRes = await db.collection('users').where({ openid }).get()
    const uDoc = uRes.data.length > 0 ? uRes.data[0] : null
    if (uDoc && uDoc._id) {
      await db.collection('users').doc(uDoc._id).update({
        data: {
          points_balance: db.command.inc(-order.points_amount),
          updated_at: db.serverDate()
        }
      })

      // 写积分流水
      await db.collection('points_records').add({
        data: {
          user_id: uDoc._id,
          openid,
          type: 'spend',
          amount: -order.points_amount,
          reference_id: orderId,
          note: '混合兑换（部分积分）：' + order.reward_name,
          created_at: db.serverDate()
        }
      })
    }
  }

  // 更新订单状态为已完成
  await db.collection('orders').doc(orderId).update({
    data: {
      status: 'pending',
      confirmed_at: db.serverDate(),
      updated_at: db.serverDate()
    }
  })

  return {
    code: 0,
    data: {
      success: true,
      redeemCode: order.redeem_code,
      alreadyDone: false
    },
    msg: '兑换成功'
  }
}
