// 云函数：rewards-create
// 管理员创建/编辑权益
const cloud = require('wx-server-sdk')
cloud.init({ env: cloud.DYNAMIC_CURRENT_ENV })
const db = cloud.database()
const { checkAdmin, checkRewardEditor } = require('./common/admin')
const { REWARD_STATUS, buildRewardDoc } = require('./common/reward-schema')

exports.main = async (event, context) => {
  const admin = await checkAdmin(event)
  if (!admin) {
    return { code: -1, msg: '无管理员权限' }
  }

  const {
    action, rewardId,
    name, category, image,
    pointsPrice, cashPrice, stock, validUntil,
    description, redeemType, brandInfo, redeemNotice
  } = event

  try {
    if (action === 'create') {
      const reward = buildRewardDoc({
        name, category, image, description,
        points_price: pointsPrice,
        cash_price: cashPrice,
        stock,
        valid_until: validUntil ? new Date(validUntil) : null,
        redeem_type: redeemType,
        brand_info: brandInfo,
        redeem_notice: redeemNotice
      }, true)
      reward.status = REWARD_STATUS.ACTIVE
      reward.created_at = db.serverDate()
      reward.updated_at = db.serverDate()

      const res = await db.collection('rewards').add({ data: reward })
      return { code: 0, data: { _id: res._id }, msg: '权益创建成功' }
    }

    if (action === 'update') {
      const editor = await checkRewardEditor(admin)
      if (!editor) {
        return { code: -1, msg: '无编辑权益权限，请联系管理员' }
      }
      const updateData = buildRewardDoc({
        name, category, image, description,
        points_price: pointsPrice,
        cash_price: cashPrice,
        stock,
        valid_until: validUntil ? new Date(validUntil) : null,
        redeem_type: redeemType,
        brand_info: brandInfo,
        redeem_notice: redeemNotice
      })
      // buildRewardDoc 会默认填充 status，更新时不应覆盖原状态
      delete updateData.status
      updateData.updated_at = db.serverDate()

      // 只保留有值的字段用于更新
      Object.keys(updateData).forEach(k => {
        if (updateData[k] === undefined || updateData[k] === null) {
          delete updateData[k]
        }
      })

      await db.collection('rewards').doc(rewardId).update({ data: updateData })
      return { code: 0, data: null, msg: '权益更新成功' }
    }

    if (action === 'toggle') {
      const rewardRes = await db.collection('rewards').doc(rewardId).get()
      const newStatus = rewardRes.data.status === REWARD_STATUS.ACTIVE
        ? REWARD_STATUS.INACTIVE
        : REWARD_STATUS.ACTIVE
      await db.collection('rewards').doc(rewardId).update({
        data: { status: newStatus, updated_at: db.serverDate() }
      })
      return { code: 0, data: { status: newStatus }, msg: newStatus === REWARD_STATUS.ACTIVE ? '已上架' : '已下架' }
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
