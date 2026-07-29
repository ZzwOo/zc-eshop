// 云函数：rewards-create
// 管理员创建/编辑权益
const cloud = require('wx-server-sdk')
cloud.init({ env: cloud.DYNAMIC_CURRENT_ENV })
const db = cloud.database()

exports.main = async (event, context) => {
  const adminOpenid = cloud.getWXContext().OPENID
  const {
    action, rewardId,
    name, category, image,
    pointsPrice, cashPrice, stock, validUntil,
    description, redeemType, brandInfo, redeemNotice
  } = event

  try {
    // 验证管理员权限
    const adminRes = await db.collection('users').where({
      openid: adminOpenid,
      is_admin: true
    }).get()

    if (adminRes.data.length === 0) {
      return { code: -1, msg: '无管理员权限' }
    }

    if (action === 'create') {
      const reward = {
        name,
        category,
        image: image || '',
        points_price: pointsPrice,
        cash_price: cashPrice || null,
        stock: stock || -1,
        valid_until: validUntil ? new Date(validUntil) : null,
        description: description || '',
        redeem_notice: redeemNotice || '',
        redeem_type: redeemType || 'in_store',
        brand_info: brandInfo || '',
        status: 'active',
        created_at: db.serverDate(),
        updated_at: db.serverDate()
      }

      const res = await db.collection('rewards').add({ data: reward })
      return { code: 0, data: { _id: res._id }, msg: '权益创建成功' }
    }

    if (action === 'update') {
      const updateData = { updated_at: db.serverDate() }
      if (name) updateData.name = name
      if (category) updateData.category = category
      if (image !== undefined) updateData.image = image
      if (pointsPrice !== undefined) updateData.points_price = pointsPrice
      if (cashPrice !== undefined) updateData.cash_price = cashPrice
      if (stock !== undefined) updateData.stock = stock
      if (validUntil !== undefined) updateData.valid_until = validUntil ? new Date(validUntil) : null
      if (description !== undefined) updateData.description = description
      if (redeemType) updateData.redeem_type = redeemType
      if (brandInfo !== undefined) updateData.brand_info = brandInfo
      if (redeemNotice !== undefined) updateData.redeem_notice = redeemNotice

      await db.collection('rewards').doc(rewardId).update({ data: updateData })
      return { code: 0, data: null, msg: '权益更新成功' }
    }

    if (action === 'toggle') {
      const rewardRes = await db.collection('rewards').doc(rewardId).get()
      const newStatus = rewardRes.data.status === 'active' ? 'inactive' : 'active'
      await db.collection('rewards').doc(rewardId).update({
        data: { status: newStatus, updated_at: db.serverDate() }
      })
      return { code: 0, data: { status: newStatus }, msg: newStatus === 'active' ? '已上架' : '已下架' }
    }

    if (action === 'delete') {
      await db.collection('rewards').doc(rewardId).remove()
      return { code: 0, msg: '删除成功' }
    }

    // 清空所有权益（重新导入前使用）
    if (action === 'clear_all') {
      const allRes = await db.collection('rewards').limit(100).get()
      if (allRes.data.length === 0) {
        return { code: 0, msg: '已经是空的', data: { deleted: 0 } }
      }
      // 分批删除（云开发单次最多20条）
      let deleted = 0
      for (const item of allRes.data) {
        await db.collection('rewards').doc(item._id).remove()
        deleted++
      }
      return { code: 0, msg: `已清理 ${deleted} 条`, data: { deleted } }
    }

    return { code: -1, msg: '未知操作' }
  } catch (err) {
    console.error('rewards-create error:', err)
    return { code: -1, msg: '操作失败' }
  }
}
