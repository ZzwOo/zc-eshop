// pages/admin-rewards/admin-rewards.js
const { callCloud, CFN } = require('../../utils/cloud')
const { CATEGORIES } = require('../../utils/constants')
const { clearImageCache, resolveImages, resolveImage } = require('../../utils/image')
const { BATCH_REWARDS } = require('../../config/rewards-data')

Page({
  data: {
    rewards: [],
    showModal: false,
    editingReward: null,
    importing: false,
    form: {
      name: '',
      category: 'quality_life',
      image: '',           // 新增：封面图 cloud ID
      pointsPrice: '',
      cashPrice: '',
      stock: '-1',
      redeemType: 'in_store',
      brandInfo: '',
      description: ''
    },
    categoryNames: Object.values(CATEGORIES).map(c => c.label),
    categoryKeys: Object.keys(CATEGORIES),
    categoryIndex: 0,
    redeemTypeNames: ['到转厝门店核销', '到品牌门店使用'],
    redeemTypeKeys: ['in_store', 'brand_store'],
    redeemTypeIndex: 0,
    modalBodyHeight: 500
  },

  onLoad: function () {
    this.loadRewards()
  },

  // 计算弹窗滚动区高度
  calcModalHeight() {
    const sysInfo = wx.getSystemInfoSync()
    // 屏幕高度 * 0.85（弹窗占比） - 标题(50) - 按钮区(120) - padding
    const h = sysInfo.windowHeight * 0.85 - 170
    this.setData({ modalBodyHeight: h > 200 ? h : 400 })
  },

  async loadRewards() {
    // 走云函数，避免客户端数据库权限问题
    const data = await callCloud(CFN.REWARDS_LIST, { admin: true, pageSize: 50 })
    if (data) {
      const list = data.list || []
      // 把每条 image 转成 https 临时 URL，image 标签才能渲染
      const images = list.map((r) => r.image || '')
      const resolved = await resolveImages(images)
      list.forEach((r, i) => { r.image = resolved[i] || '/images/default-reward.png' })
      this.setData({ rewards: list })
    }
  },

  addReward() {
    this.calcModalHeight()
    this.setData({
      showModal: true,
      editingReward: null,
      form: {
        name: '',
        category: 'quality_life',
        pointsPrice: '',
        cashPrice: '',
        stock: '-1',
        redeemType: 'in_store',
        brandInfo: '',
        description: ''
      },
      categoryIndex: 0,
      redeemTypeIndex: 0
    })
  },

  async editReward(e) {
    this.calcModalHeight()
    const id = e.currentTarget.dataset.id
    const reward = this.data.rewards.find(r => r._id === id)
    if (!reward) return

    // 把封面图转成可显示的 URL
    const imageUrl = await resolveImage(reward.image, '')

    this.setData({
      showModal: true,
      editingReward: id,
      form: {
        name: reward.name,
        category: reward.category,
        image: imageUrl,  // 这里是 fileID（保存在 DB 的原值）
        pointsPrice: String(reward.points_price),
        cashPrice: reward.cash_price ? String(reward.cash_price / 100) : '',
        stock: String(reward.stock),
        redeemType: reward.redeem_type,
        brandInfo: reward.brand_info || '',
        description: reward.description || ''
      },
      categoryIndex: this.data.categoryKeys.indexOf(reward.category),
      redeemTypeIndex: this.data.redeemTypeKeys.indexOf(reward.redeem_type)
    })
  },

  async toggleReward(e) {
    const id = e.currentTarget.dataset.id
    const data = await callCloud(CFN.REWARDS_CREATE, {
      action: 'toggle',
      rewardId: id
    })
    if (data !== null) {
      wx.showToast({ title: data.msg, icon: 'success' })
      this.loadRewards()
    }
  },

  // 删除单个权益
  deleteReward(e) {
    const id = e.currentTarget.dataset.id
    const name = e.currentTarget.dataset.name
    wx.showModal({
      title: '确认删除',
      content: `确定删除「${name}」？此操作不可撤销。`,
      confirmColor: '#E74C3C',
      async success(res) {
        if (!res.confirm) return
        wx.showLoading({ title: '删除中...' })
        const data = await callCloud(CFN.REWARDS_CREATE, { action: 'delete', rewardId: id })
        wx.hideLoading()
        if (data !== null) {
          wx.showToast({ title: '已删除', icon: 'success' })
          this.loadRewards()
        }
      }
    })
  },

  // 清空所有权益（重新导入前用）
  clearAllRewards() {
    wx.showModal({
      title: '⚠️ 危险操作',
      content: '确定清空所有权益数据？清空后请重新批量导入。此操作不可撤销！',
      confirmColor: '#E74C3C',
      confirmText: '确认清空',
      async success(res) {
        if (!res.confirm) return
        wx.showLoading({ title: '清理中...' })
        const data = await callCloud(CFN.REWARDS_CREATE, { action: 'clear_all' })
        wx.hideLoading()
        if (data !== null) {
          wx.showModal({
            title: '清理完成',
            content: data.msg || '已清空',
            showCancel: false
          })
          this.loadRewards()
        }
      }
    })
  },

  onNameInput(e) { this.setData({ 'form.name': e.detail.value }) },
  onPointsPriceInput(e) { this.setData({ 'form.pointsPrice': e.detail.value }) },
  onCashPriceInput(e) { this.setData({ 'form.cashPrice': e.detail.value }) },
  onStockInput(e) { this.setData({ 'form.stock': e.detail.value }) },
  onBrandInfoInput(e) { this.setData({ 'form.brandInfo': e.detail.value }) },
  onDescInput(e) { this.setData({ 'form.description': e.detail.value }) },

  // 选择并上传权益封面图
  async chooseRewardImage() {
    const that = this
    wx.chooseMedia({
      count: 1,
      mediaType: ['image'],
      sourceType: ['album', 'camera'],
      success(res) {
        const tempFilePath = res.tempFiles[0].tempFilePath
        wx.showLoading({ title: '上传中...' })

        // 上传到云存储
        const timestamp = Date.now()
        const fileName = `rewards/${timestamp}_${Math.random().toString(36).slice(2, 8)}.jpg`
        wx.cloud.uploadFile({
          cloudPath: fileName,
          filePath: tempFilePath,
          success: (uploadRes) => {
            wx.hideLoading()
            // 清掉旧图缓存，确保下次显示拿到新 URL
            if (that.data.form.image) clearImageCache(that.data.form.image)
            that.setData({ 'form.image': uploadRes.fileID })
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

  onCategoryChange(e) {
    const idx = Number(e.detail.value)
    this.setData({
      categoryIndex: idx,
      'form.category': this.data.categoryKeys[idx]
    })
  },

  onRedeemTypeChange(e) {
    const idx = Number(e.detail.value)
    this.setData({
      redeemTypeIndex: idx,
      'form.redeemType': this.data.redeemTypeKeys[idx]
    })
  },

  closeModal() {
    this.setData({ showModal: false })
  },

  async saveReward() {
    const { form, editingReward } = this.data

    if (!form.name || !form.pointsPrice) {
      wx.showToast({ title: '请填写名称和积分价格', icon: 'none' })
      return
    }

    wx.showLoading({ title: '保存中...' })

    const params = {
      action: editingReward ? 'update' : 'create',
      name: form.name,
      category: form.category,
      image: form.image || '',
      pointsPrice: Number(form.pointsPrice),
      cashPrice: form.cashPrice ? Math.round(Number(form.cashPrice) * 100) : null,
      stock: Number(form.stock),
      redeemType: form.redeemType,
      brandInfo: form.brandInfo,
      description: form.description
    }

    if (editingReward) {
      params.rewardId = editingReward
    }

    const data = await callCloud(CFN.REWARDS_CREATE, params)
    wx.hideLoading()

    if (data !== null) {
      wx.showToast({ title: '保存成功', icon: 'success' })
      this.setData({ showModal: false })
      this.loadRewards()
    }
  },

  // 批量导入（Excel权益数据）
  async batchImport() {
    const that = this
    wx.showModal({
      title: '确认批量导入',
      content: '将导入14项权益数据，已存在的权益会自动跳过。确认导入？',
      async success(e) {
        if (!e.confirm) return
        that.setData({ importing: true })
        wx.showLoading({ title: '导入中...' })

        const data = await callCloud(CFN.REWARDS_BATCH_IMPORT, { rewards: BATCH_REWARDS })

        wx.hideLoading()
        that.setData({ importing: false })

        if (data) {
          const r = data
          wx.showModal({
            title: '导入完成',
            content: `成功导入 ${r.success} 项，跳过重复 ${r.skipped} 项${r.errors.length > 0 ? '，失败 ' + r.errors.length + ' 项' : ''}`,
            showCancel: false
          })
          that.loadRewards()
        } else {
          wx.showToast({ title: data?.message || '导入失败', icon: 'none' })
        }
      }
    })
  }
})
