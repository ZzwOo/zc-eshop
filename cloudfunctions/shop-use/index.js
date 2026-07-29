const cloud = require('wx-server-sdk')
cloud.init({ env: cloud.DYNAMIC_CURRENT_ENV })
const db = cloud.database()

// 合作方配置
const PARTNERS = {
  tangmeng: { name: '中华唐梦', location: '文儒坊16号' },
  huiju: { name: '荟聚LIVAT', location: '门店点位' },
  chenger: { name: '橙二空间', location: '华润万象1期' },
  jiangshang: { name: '江上图', location: '江上图店' },
  comfufu: { name: 'COMFUFU', location: '五四路门店' },
  kaola: { name: '考拉音乐', location: '台江区延平路82号' }
}

exports.main = async (event, context) => {
  try {
    const { action } = event
    const wxContext = cloud.getWXContext()
    const openid = wxContext.OPENID

    console.log('shop-use 调用:', { action, openid, event })

    // 获取用户信息
    let userRes = { data: [] }
    try {
      userRes = await db.collection('users').where({ openid }).get()
    } catch (e) {
      console.error('查询用户失败:', e)
    }
    const isAdmin = userRes.data.length > 0 && userRes.data[0].is_admin

    // ===== 取消订单（支付失败/取消时调用） =====
    if (action === 'cancel') {
      const { orderId } = event
      if (!orderId) return { code: -1, msg: '缺少订单ID' }

      let orderRes
      try {
        orderRes = await db.collection('orders').doc(orderId).get()
      } catch (e) {
        return { code: -1, msg: '订单不存在' }
      }

      const order = orderRes.data
      if (order.user_id !== openid) {
        return { code: -1, msg: '无权操作此订单' }
      }
      if (order.status !== 'pending_confirmation') {
        return { code: -1, msg: '订单状态不可取消' }
      }

      await db.collection('orders').doc(orderId).update({
        data: {
          status: 'cancelled',
          cancelled_at: db.serverDate(),
          cancel_reason: '支付取消',
          updated_at: db.serverDate()
        }
      })

      console.log('[shop-use] 订单已取消:', orderId)
      return { code: 0, data: { success: true }, msg: '订单已取消' }
    }

    // ===== 创建订单 =====
    if (action === 'create') {
      const { amount, pointsDeduction, cashToPay, partner } = event

      if (!amount || amount <= 0) {
        return { code: -1, msg: '金额无效' }
      }
      if (!partner || !PARTNERS[partner]) {
        return { code: -1, msg: '请选择消费地点' }
      }

      const user = userRes.data.length > 0 ? userRes.data[0] : null
      const actualPoints = user ? (user.points_balance || 0) : 0
      const actualDeduction = Math.min(pointsDeduction || 0, actualPoints)

      console.log('[shop-use] 用户积分调试:', {
        '前端传的pointsDeduction': pointsDeduction,
        '前端传的cashToPay': cashToPay,
        '数据库查到的actualPoints': actualPoints,
        '计算后的actualDeduction': actualDeduction,
        '用户是否存在': !!user,
        '用户完整数据': user ? JSON.stringify(user).slice(0, 300) : 'null'
      })

      const order = {
        user_id: openid,
        type: 'shop_use',
        amount: amount,
        points_deduction: actualDeduction,
        cash_to_pay: Math.max(0, amount - actualDeduction),
        partner: partner,
        partner_info: PARTNERS[partner],
        status: 'pending_confirmation',
        verification_code: '',
        expires_at: new Date(Date.now() + 90 * 24 * 60 * 60 * 1000), // 3个月有效期
        created_at: db.serverDate(),
        updated_at: db.serverDate()
      }

      console.log('准备创建订单:', order)

      const result = await db.collection('orders').add({ data: order })
      const orderId = result._id

      console.log('订单创建成功, orderId:', orderId)

      const cashNeeded = Math.max(0, amount - actualDeduction)

      // 安全兜底：如果前端已确认无需现金支付，信任前端的计算
      const finalCashNeeded = (cashToPay === 0) ? 0 : cashNeeded
      const finalDeduction = (cashToPay === 0) ? amount : actualDeduction

      console.log('[shop-use] 最终计算:', { cashNeeded, finalCashNeeded, finalDeduction })

      // ── 全额积分抵扣：自动确认订单 ──
      if (finalCashNeeded === 0) {
        console.log('[shop-use] 全额积分抵扣，自动确认')

        if (finalDeduction > 0 && user && user._id) {
          const newBalance = (user.points_balance || 0) - finalDeduction

          await db.collection('users').doc(user._id).update({
            data: {
              points_balance: newBalance,
              updated_at: db.serverDate()
            }
          })
          // 写入 points_records（统一积分流水）
          await db.collection('points_records').add({
            data: {
              user_id: user._id,
              openid,
              type: 'spend',
              amount: -finalDeduction,
              balance_after: newBalance,
              note: `门店好物消费（${PARTNERS[partner].name}）`,
              reference_id: orderId,
              created_at: db.serverDate()
            }
          })
        }

        const verifyCode = generateVerifyCode()
        await db.collection('orders').doc(orderId).update({
          data: {
            status: 'pending',
            verification_code: verifyCode,
            confirmed_at: db.serverDate(),
            updated_at: db.serverDate()
          }
        })

        return { code: 0, data: { orderId, autoConfirmed: true, verifyCode } }
      }

      // ── 需要现金支付：调用微信支付 ──
      console.log('[shop-use] 需要现金支付，调起微信支付:', finalCashNeeded)
      let payment = null
      try {
        const payRes = await cloud.callFunction({
          name: 'wxpay',
          data: {
            action: 'unifiedorder',
            orderId,
            amount: finalCashNeeded,
            description: `转厝门店消费（${PARTNERS[partner].name}）`,
            openid
          }
        })
        console.log('[shop-use] wxpay返回:', JSON.stringify(payRes.result))
        if (payRes.result && payRes.result.code === 0 && payRes.result.data && payRes.result.data.payment) {
          payment = payRes.result.data.payment
        } else {
          const errMsg = (payRes.result && payRes.result.msg) || '支付下单失败'
          console.error('[shop-use] wxpay失败:', errMsg)
          return { code: -1, msg: '微信支付失败: ' + errMsg }
        }
      } catch (e) {
        console.error('[shop-use] 调用wxpay异常:', e)
        return { code: -1, msg: '微信支付异常: ' + (e.message || '未知错误') }
      }

      return { code: 0, data: { orderId, autoConfirmed: false, payment, cashToPay: finalCashNeeded } }
    }

    // ===== 确认收款（管理员） =====
    if (action === 'confirm_payment' && isAdmin) {
      const { orderId } = event

      let orderRes
      try {
        orderRes = await db.collection('orders').doc(orderId).get()
      } catch (e) {
        return { code: -1, msg: '订单不存在' }
      }

      const order = orderRes.data
      if (order.status !== 'pending_confirmation') {
        return { code: -1, msg: '订单状态异常' }
      }

      // 扣除积分（先查出 user._id）
      if (order.points_deduction > 0) {
        const uRes = await db.collection('users').where({ openid: order.user_id }).get()
        const uDoc = uRes.data.length > 0 ? uRes.data[0] : null
        if (uDoc && uDoc._id) {
          const newBalance = (uDoc.points_balance || 0) - order.points_deduction
          await db.collection('users').doc(uDoc._id).update({
            data: {
              points_balance: newBalance,
              updated_at: db.serverDate()
            }
          })
          // 写入 points_records（统一积分流水）
          await db.collection('points_records').add({
            data: {
              user_id: uDoc._id,
              openid: order.user_id,
              type: 'spend',
              amount: -order.points_deduction,
              balance_after: newBalance,
              note: `门店好物消费（${order.partner_info.name}）`,
              reference_id: orderId,
              created_at: db.serverDate()
            }
          })
        }
      }

      const verifyCode = generateVerifyCode()

      await db.collection('orders').doc(orderId).update({
        data: {
          status: 'pending',
          verification_code: verifyCode,
          confirmed_at: db.serverDate(),
          updated_at: db.serverDate()
        }
      })

      return { code: 0, data: { success: true, verifyCode } }
    }

    // ===== 查看待确认订单列表（管理员） =====
    if (action === 'list_pending' && isAdmin) {
      const query = { type: 'shop_use', status: 'pending_confirmation' }

      const res = await db.collection('orders')
        .where(query)
        .orderBy('created_at', 'desc')
        .limit(50)
        .get()

      const orders = res.data
      for (let order of orders) {
        try {
          const uRes = await db.collection('users').doc(order.user_id).get()
          order.user_nickname = uRes.data ? (uRes.data.nickname || '未知') : '未知'
        } catch (e) {
          order.user_nickname = '未知'
        }
      }

      return { code: 0, data: { list: orders } }
    }

    // ===== 查看订单详情 =====
    if (action === 'detail') {
      const { orderId } = event

      console.log('查询订单详情, orderId:', orderId)

      if (!orderId) {
        return { code: -1, msg: '缺少订单ID' }
      }

      let orderRes
      try {
        orderRes = await db.collection('orders').doc(orderId).get()
      } catch (e) {
        console.error('查询订单失败:', e)
        return { code: -1, msg: '订单不存在' }
      }

      const order = orderRes.data
      console.log('查询到的订单:', JSON.stringify(order))

      // 权限检查
      const orderOwnerId = order.user_id || order.openid || ''
      if (orderOwnerId !== openid && !isAdmin) {
        return { code: -1, msg: '无权查看' }
      }

      return { code: 0, data: { order } }
    }

    // ===== 用户支付成功确认 =====
    if (action === 'confirm_by_payment') {
      const { orderId } = event
      if (!orderId) return { code: -1, msg: '缺少订单ID' }

      let orderRes
      try {
        orderRes = await db.collection('orders').doc(orderId).get()
      } catch (e) {
        return { code: -1, msg: '订单不存在' }
      }

      const order = orderRes.data
      if (order.status !== 'pending_confirmation') {
        return { code: 0, data: { success: true, alreadyDone: true } }
      }

      // 如果有现金支付，先查微信支付状态
      if (order.cash_to_pay > 0) {
        try {
          const queryRes = await cloud.callFunction({
            name: 'wxpay',
            data: { action: 'orderquery', orderId: orderId }
          })
          console.log('[shop-use] orderquery 结果:', JSON.stringify(queryRes.result))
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
          console.error('查询支付状态失败:', e)
          return { code: -1, msg: '支付状态验证失败: ' + (e.message || '') }
        }
      }

      // 扣除积分（先查出 user._id）
      if (order.points_deduction > 0) {
        const uRes = await db.collection('users').where({ openid: order.user_id }).get()
        const uDoc = uRes.data.length > 0 ? uRes.data[0] : null
        if (uDoc && uDoc._id) {
          const newBalance = (uDoc.points_balance || 0) - order.points_deduction
          await db.collection('users').doc(uDoc._id).update({
            data: {
              points_balance: newBalance,
              updated_at: db.serverDate()
            }
          })
          // 写入 points_records（统一积分流水）
          await db.collection('points_records').add({
            data: {
              user_id: uDoc._id,
              openid: order.user_id,
              type: 'spend',
              amount: -order.points_deduction,
              balance_after: newBalance,
              note: `门店好物消费（${order.partner_info.name}）`,
              reference_id: orderId,
              created_at: db.serverDate()
            }
          })
        }
      }

      const verifyCode = generateVerifyCode()
      await db.collection('orders').doc(orderId).update({
        data: {
          status: 'pending',
          verification_code: verifyCode,
          confirmed_at: db.serverDate(),
          updated_at: db.serverDate()
        }
      })

      return { code: 0, data: { success: true, verifyCode } }
    }

    return { code: -1, msg: '未知操作: ' + action }
  } catch (err) {
    console.error('shop-use 总错误:', err)
    return { code: -1, msg: '服务器错误: ' + (err.message || JSON.stringify(err)) }
  }
}

// 生成16位核销码（字母+数字，排除易混淆字符 0/O/I/1/l）
function generateVerifyCode() {
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZabcdefghjkmnpqrstuvwxyz23456789'
  let code = ''
  for (let i = 0; i < 16; i++) {
    code += chars.charAt(Math.floor(Math.random() * chars.length))
  }
  return code
}
