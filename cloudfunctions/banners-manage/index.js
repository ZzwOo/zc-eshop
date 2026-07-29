// 云函数：banners-manage
// 管理 Banner 广告位：列表查询 + CRUD
const cloud = require('wx-server-sdk')
cloud.init({ env: cloud.DYNAMIC_CURRENT_ENV })
const db = cloud.database()

exports.main = async (event, context) => {
  const { action, id, title, subtitle, image, link, sort, status } = event

  try {
    switch (action) {
      // ===== 前端 — 首页获取 active 的 banner 列表 =====
      case 'list': {
        const res = await db.collection('banners')
          .where({ status: 'active' })
          .orderBy('sort', 'desc')
          .orderBy('created_at', 'desc')
          .get()
        return { code: 0, data: { list: res.data } }
      }

      // ===== 管理后台 — 获取全部 banner（含已下架）=====
      case 'admin_list': {
        const res = await db.collection('banners')
          .orderBy('sort', 'desc')
          .orderBy('created_at', 'desc')
          .get()
        return { code: 0, data: { list: res.data } }
      }

      // ===== 管理后台 — 创建 =====
      case 'create': {
        if (!title || !image) {
          return { code: -1, msg: '标题和图片不能为空' }
        }
        const doc = {
          title,
          subtitle: subtitle || '',
          image,
          link: link || '',
          sort: sort || 0,
          status: 'active',
          created_at: new Date()
        }
        const res = await db.collection('banners').add({ data: doc })
        return { code: 0, data: { _id: res._id }, msg: '创建成功' }
      }

      // ===== 管理后台 — 更新 =====
      case 'update': {
        if (!id) return { code: -1, msg: '缺少 banner ID' }
        const updateData = {}
        if (title !== undefined) updateData.title = title
        if (subtitle !== undefined) updateData.subtitle = subtitle
        if (image !== undefined) updateData.image = image
        if (link !== undefined) updateData.link = link
        if (sort !== undefined) updateData.sort = sort
        await db.collection('banners').doc(id).update({ data: updateData })
        return { code: 0, msg: '更新成功' }
      }

      // ===== 管理后台 — 上/下架 =====
      case 'toggle': {
        if (!id) return { code: -1, msg: '缺少 banner ID' }
        const doc = await db.collection('banners').doc(id).get()
        const newStatus = doc.data.status === 'active' ? 'inactive' : 'active'
        await db.collection('banners').doc(id).update({ data: { status: newStatus } })
        return { code: 0, data: { status: newStatus }, msg: newStatus === 'active' ? '已上架' : '已下架' }
      }

      // ===== 管理后台 — 删除 =====
      case 'delete': {
        if (!id) return { code: -1, msg: '缺少 banner ID' }
        await db.collection('banners').doc(id).remove()
        return { code: 0, msg: '已删除' }
      }

      default:
        return { code: -1, msg: '未知操作' }
    }
  } catch (err) {
    console.error('banners-manage error:', err)
    return { code: -1, msg: '操作失败: ' + (err.message || '服务器错误') }
  }
}
