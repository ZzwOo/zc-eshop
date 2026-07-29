// pages/admin-banners/admin-banners.js
const { callCloud, CFN } = require('../../utils/cloud')
const { resolveImages, resolveImage, clearImageCache } = require('../../utils/image')

Page({
  data: {
    banners: [],
    showModal: false,
    editingId: null,
    form: {
      title: '',
      subtitle: '',
      image: '',    // cloud:// fileID（原始值，用于提交）
      imageShow: '', // https URL（用于 wxml 显示）
      link: '',
      sort: 0
    },
    modalBodyHeight: 500
  },

  onLoad: function () {
    this.loadBanners()
  },

  calcModalHeight() {
    const sysInfo = wx.getSystemInfoSync()
    const h = sysInfo.windowHeight * 0.85 - 170
    this.setData({ modalBodyHeight: h > 200 ? h : 400 })
  },

  // 加载全部 banner（含已下架）
  async loadBanners() {
    const data = await callCloud(CFN.BANNERS_MANAGE, { action: 'admin_list' })
    if (data) {
      const list = data.list || []
      // 把 cloud:// 转成 https 临时 URL 以便 wxml 渲染
      const images = list.map((r) => r.image || '')
      const resolved = await resolveImages(images)
      list.forEach((r, i) => { r.image = resolved[i] || '/images/default-reward.png' })
      this.setData({ banners: list })
    }
  },

  // 新增
  addBanner() {
    this.calcModalHeight()
    this.setData({
      showModal: true,
      editingId: null,
      form: { title: '', subtitle: '', image: '', imageShow: '', link: '', sort: 0 }
    })
  },

  // 编辑
  async editBanner(e) {
    this.calcModalHeight()
    const id = e.currentTarget.dataset.id
    const banner = this.data.banners.find((r) => r._id === id)
    if (!banner) return

    // 转换 cloud:// → https 用于弹窗预览
    const imageShow = await resolveImage(banner.image, '')
    this.setData({
      showModal: true,
      editingId: id,
      form: {
        title: banner.title,
        subtitle: banner.subtitle || '',
        image: banner.image,           // 原始 fileID，提交时用
        imageShow: imageShow || '',
        link: banner.link || '',
        sort: banner.sort || 0
      }
    })
  },

  // 上/下架
  async toggleBanner(e) {
    const id = e.currentTarget.dataset.id
    const data = await callCloud(CFN.BANNERS_MANAGE, { action: 'toggle', id })
    if (data !== null) {
      wx.showToast({ title: data.msg, icon: 'success' })
      this.loadBanners()
    }
  },

  // 删除
  deleteBanner(e) {
    const id = e.currentTarget.dataset.id
    const title = e.currentTarget.dataset.title
    wx.showModal({
      title: '确认删除',
      content: `确定删除「${title}」？此操作不可撤销。`,
      confirmColor: '#E74C3C',
      success: async (res) => {
        if (!res.confirm) return
        wx.showLoading({ title: '删除中...' })
        const data = await callCloud(CFN.BANNERS_MANAGE, { action: 'delete', id })
        wx.hideLoading()
        if (data !== null) {
          wx.showToast({ title: '已删除', icon: 'success' })
          this.loadBanners()
        }
      }
    })
  },

  // 上传 Banner 图
  chooseBannerImage() {
    const that = this
    wx.chooseMedia({
      count: 1,
      mediaType: ['image'],
      sourceType: ['album', 'camera'],
      success(res) {
        const tempFilePath = res.tempFiles[0].tempFilePath
        wx.showLoading({ title: '上传中...' })

        const timestamp = Date.now()
        const fileName = `banners/${timestamp}_${Math.random().toString(36).slice(2, 8)}.jpg`
        wx.cloud.uploadFile({
          cloudPath: fileName,
          filePath: tempFilePath,
          success: (uploadRes) => {
            wx.hideLoading()
            // 清旧图缓存
            if (that.data.form.image) clearImageCache(that.data.form.image)
            that.setData({
              'form.image': uploadRes.fileID,
              'form.imageShow': uploadRes.fileID   // 编辑弹窗里 resolveImage 一下就能显示
            })
            // 立即转 https 显示预览
            resolveImage(uploadRes.fileID, '').then((url) => {
              if (url) that.setData({ 'form.imageShow': url })
            })
            wx.showToast({ title: '上传成功', icon: 'success' })
          },
          fail: (err) => {
            wx.hideLoading()
            console.error('上传失败', err)
            wx.showToast({ title: '上传失败', icon: 'none' })
          }
        })
      }
    })
  },

  // 表单输入
  onTitleInput(e) { this.setData({ 'form.title': e.detail.value }) },
  onSubtitleInput(e) { this.setData({ 'form.subtitle': e.detail.value }) },
  onLinkInput(e) { this.setData({ 'form.link': e.detail.value }) },
  onSortInput(e) { this.setData({ 'form.sort': Number(e.detail.value) || 0 }) },

  closeModal() {
    this.setData({ showModal: false })
  },

  // 保存
  async saveBanner() {
    const { form, editingId } = this.data
    if (!form.title.trim()) {
      wx.showToast({ title: '请输入标题', icon: 'none' })
      return
    }
    if (!form.image) {
      wx.showToast({ title: '请上传 Banner 图片', icon: 'none' })
      return
    }

    wx.showLoading({ title: '保存中...' })

    const params = {
      action: editingId ? 'update' : 'create',
      title: form.title.trim(),
      subtitle: form.subtitle.trim(),
      image: form.image,
      link: form.link.trim(),
      sort: form.sort
    }
    if (editingId) params.id = editingId

    const data = await callCloud(CFN.BANNERS_MANAGE, params)
    wx.hideLoading()

    if (data !== null) {
      wx.showToast({ title: '保存成功', icon: 'success' })
      this.setData({ showModal: false })
      this.loadBanners()
    }
  }
})
