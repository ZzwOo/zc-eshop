const cloud = require('wx-server-sdk')
cloud.init({ env: cloud.DYNAMIC_CURRENT_ENV })
const db = cloud.database()

exports.main = async (event, context) => {
  const { OPENID } = cloud.getWXContext()

  const userRes = await db.collection('users').where({ openid: OPENID }).get()
  if (!userRes.data.length || !userRes.data[0].is_admin) {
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
        // 同名权益已存在：更新文案字段，但保留 image（已上传的封面图）
        const existing = existRes.data[0]
        const updateData = {
          category: item.category || existing.category,
          description: item.description || existing.description,
          price_type: item.price_type || existing.price_type,
          points_price: item.points_price || existing.points_price || 0,
          cash_price: item.cash_price || existing.cash_price || null,
          price_options: item.price_options || existing.price_options || null,
          price_labels: item.price_labels || existing.price_labels || null,
          unit_price: item.unit_price || existing.unit_price || null,
          unit_label: item.unit_label || existing.unit_label || null,
          min_quantity: item.min_quantity || existing.min_quantity || null,
          flexible_partner: item.flexible_partner || existing.flexible_partner || '',
          stock: item.stock || existing.stock || 999,
          status: item.is_active !== false ? 'active' : 'inactive',
          redeem_type: item.redeem_type || existing.redeem_type,
          brand_info: item.brand_info || existing.brand_info || '',
          redeem_notice: item.redeem_notice || existing.redeem_notice || '',
          // image 不更新！保留已上传的封面图
          updated_at: now
        }
        await db.collection('rewards').doc(existing._id).update({ data: updateData })
        results.skipped++
        continue
      }

      const record = {
        name: item.name,
        category: item.category || 'quality_life',
        image: item.image || '',
        description: item.description || '',
        price_type: item.price_type || 'fixed',
        points_price: item.points_price || 0,
        cash_price: item.cash_price || null,
        price_options: item.price_options || null,
        price_labels: item.price_labels || null,
        unit_price: item.unit_price || null,
        unit_label: item.unit_label || null,
        min_quantity: item.min_quantity || null,
        flexible_partner: item.flexible_partner || '',
        stock: item.stock || 999,
        status: item.is_active !== false ? 'active' : 'inactive',
        redeem_type: item.redeem_type || 'brand_store',
        brand_info: item.brand_info || '',
        redeem_notice: item.redeem_notice || '',
        created_at: now,
        updated_at: now
      }

      await db.collection('rewards').add({ data: record })
      results.success++
    } catch (e) {
      results.errors.push({ name: item.name, error: e.message })
    }
  }

  return { code: 0, data: results }
}
