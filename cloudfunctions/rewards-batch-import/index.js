const cloud = require('wx-server-sdk')
cloud.init({ env: cloud.DYNAMIC_CURRENT_ENV })
const db = cloud.database()
const { checkAdmin } = require('./common/admin')
const { REWARD_STATUS, buildRewardDoc } = require('./common/reward-schema')

exports.main = async (event, context) => {
  const admin = await checkAdmin(event)
  if (!admin) {
    return { code: 403, message: '无权限' }
  }

  const { rewards } = event
  if (!Array.isArray(rewards) || rewards.length === 0) {
    return { code: 400, message: 'rewards 必须为非空数组' }
  }

  const results = { success: 0, skipped: 0, errors: [] }
  const now = db.serverDate()

  for (const item of rewards) {
    try {
      const existRes = await db.collection('rewards').where({ name: item.name }).get()
      if (existRes.data.length > 0) {
        const existing = existRes.data[0]
        const base = buildRewardDoc(item)
        // 同名权益已存在：更新文案字段，但保留 image（已上传的封面图）
        const updateData = {
          ...base,
          image: existing.image,
          status: item.is_active !== false ? REWARD_STATUS.ACTIVE : REWARD_STATUS.INACTIVE,
          updated_at: now
        }
        await db.collection('rewards').doc(existing._id).update({ data: updateData })
        results.skipped++
        continue
      }

      const record = buildRewardDoc(item)
      record.status = item.is_active !== false ? REWARD_STATUS.ACTIVE : REWARD_STATUS.INACTIVE
      record.created_at = now
      record.updated_at = now

      await db.collection('rewards').add({ data: record })
      results.success++
    } catch (e) {
      results.errors.push({ name: item.name, error: e.message })
    }
  }

  return { code: 0, data: results }
}
