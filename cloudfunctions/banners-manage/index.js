// 云函数：banners-manage
// 管理 Banner 广告位：列表查询 + CRUD
const cloud = require('wx-server-sdk')
cloud.init({ env: cloud.DYNAMIC_CURRENT_ENV })
const db = cloud.database()
const { checkAdmin } = require('./common/admin')

const BANNER_STATUS = {
  ACTIVE: 'active',
  INACTIVE: 'inactive'
}

exports.main = async (event, context) => {
  const { action, id, title, subtitle, image, link, sort, status } = event

  try {
    switch (action) {
      // ===== 前端 — 首页获取 active 的 banner 列表（无需管理员权限）=====
      case 'list': {
        const res = await db.collection('banners')
          .where({ status: BANNER_STATUS.ACTIVE })
          .orderBy('sort', 'desc')
          .orderBy('created_at', 'desc')
          .get()
        return { code: 0, data: { list: res.data } }
      }

      // ===== 管理后台操作：均需管理员权限 =====
      case 'admin_list':
      case 'create':
      case 'update':
      case 'toggle':
      case 'delete': {
        const admin = await checkAdmin(event)
        if (!admin) {
          return { code: -1, msg: '无管理员权限' }
        }

        if (action === 'admin_list') {
          const res = await db.collection('banners')
            .orderBy('sort', 'desc')
            .orderBy('created_at', 'desc')
            .get()
          return { code: 0, data: { list: res.data } }
        }

        if (action === 'create') {
          if (!title || !image) {
            return { code: -1, msg: '标题和图片不能为空' }
          }
          const doc = {
            title,
            subtitle: subtitle || '',
            image,
            link: link || '',
            sort: sort || 0,
            status: BANNER_STATUS.ACTIVE,
            created_at: new Date()
          }
          const res = await db.collection('banners').add({ data: doc })
          return { code: 0, data: { _id: res._id }, msg: '创建成功' }
        }

        if (action === 'update') {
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

        if (action === 'toggle') {
          if (!id) return { code: -1, msg: '缺少 banner ID' }
          const doc = await db.collection('banners').doc(id).get()
          const newStatus = doc.data.status === BANNER_STATUS.ACTIVE
            ? BANNER_STATUS.INACTIVE
            : BANNER_STATUS.ACTIVE
          await db.collection('banners').doc(id).update({ data: { status: newStatus } })
          return { code: 0, data: { status: newStatus }, msg: newStatus === BANNER_STATUS.ACTIVE ? '已上架' : '已下架' }
        }

        if (action === 'delete') {
          if (!id) return { code: -1, msg: '缺少 banner ID' }
          await db.collection('banners').doc(id).remove()
          return { code: 0, msg: '已删除' }
        }

        break
      }

      default:
        return { code: -1, msg: '未知操作' }
    }
  } catch (err) {
    console.error('banners-manage error:', err)
    return { code: -1, msg: '操作失败: ' + (err.message || '服务器错误') }
  }
}
