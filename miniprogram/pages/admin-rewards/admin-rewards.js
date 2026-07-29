// pages/admin-rewards/admin-rewards.js
const { callCloud } = require('../../utils/cloud')
const { CATEGORIES, PRICE_TYPES, PARTNER_OPTIONS } = require('../../utils/constants')
const { clearImageCache, resolveImages, resolveImage } = require('../../utils/image')

Page({
  data: {
    rewards: [],
    showModal: false,
    editingReward: null,
    importing: false,
    form: {
      name: '',
      category: 'brand_voucher',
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
    const data = await callCloud('rewards-list', { admin: true, pageSize: 50 })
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
        category: 'brand_voucher',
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
    const data = await callCloud('rewards-create', {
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
        const data = await callCloud('rewards-create', { action: 'delete', rewardId: id })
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
        const data = await callCloud('rewards-create', { action: 'clear_all' })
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

    const data = await callCloud('rewards-create', params)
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

        const data = await callCloud('rewards-batch-import', { rewards: BATCH_REWARDS })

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

// 批量导入数据（来源：转厝积分商城兑换流程说明.xlsx）
const BATCH_REWARDS = [
  {
    name: '门店好物 · 积分抵扣',
    category: 'cycle_goods',
    price_type: 'flexible',
    description: '每件物品都有一段前世今生。在转厝的门店邂逅被时间温柔打磨的好物，总有一件在等你带它回家。',
    image: '',
    stock: 999,
    is_active: true,
    redeem_type: 'brand_store',
    brand_info: '荟聚LIVAT / 橙二空间 / 中华唐梦 / 江上图',
    redeem_notice: '到店挑选心仪好物 → 拍照发给转厝小助手 → 管理员后台扣积分'
  },
  {
    name: 'COMFUFU储值卡',
    category: 'quality_life',
    price_type: 'multi_price',
    price_options: [20, 50, 100],
    price_labels: ['20元档', '50元档', '100元档'],
    description: '吃一顿让身体舒服的饭，COMFUFU 地中海轻食，从沙拉到三明治，每一口都是对身体的善意。储值卡可堂食或外卖，让健康日常变得更轻松。',
    image: '',
    stock: 999,
    is_active: true,
    redeem_type: 'brand_store',
    brand_info: 'COMFUFU小程序，可堂食或外卖',
    redeem_notice: '兑换后将核销码截图发给转厝小客服，客服联系COMFUFU完成储值'
  },
  {
    name: '橙二放映会',
    category: 'social_vitality',
    price_type: 'fixed',
    points_price: 30,
    description: '不止于"看"，更是一场相遇。精选影片放映后，留下来聊聊那些触动你的瞬间——没有标准答案，只有真诚分享。一个人来也不怕，电影总会帮你找到同频的人。',
    image: '',
    stock: 999,
    is_active: true,
    redeem_type: 'brand_store',
    brand_info: '橙二空间（华润万象1期）',
    redeem_notice: '先通过小客服或橙二方报名，再在商城兑换，凭核销码签到入场'
  },
  {
    name: '城市漫游',
    category: 'social_vitality',
    price_type: 'quantity',
    unit_price: 99,
    unit_label: '小时',
    min_quantity: 2,
    description: '避开打卡式游览，走进坊巷的真实肌理。跟随领路人聆听老建筑的故事，感受社区的温度与节奏。不是景点导览，而是与一座城的深度对话。99积分/人/小时，两小时起约。',
    image: '',
    stock: 999,
    is_active: true,
    redeem_type: 'brand_store',
    brand_info: '根据路线而定',
    redeem_notice: '先通过橙二方报名确定路线和时间，再在商城兑换，凭核销码参与'
  },
  {
    name: '觉醒人生沙盘',
    category: 'mind_explore',
    price_type: 'fixed',
    points_price: 199,
    description: '3小时沉浸推演，在沙盘上直观看见自己的思维惯性与决策盲区。不是听课，而是亲身"走一遍"——看清困住你的模式，才能走出不同的路。适合正站在选择路口、想看清方向的人。',
    image: '',
    stock: 999,
    is_active: true,
    redeem_type: 'brand_store',
    brand_info: '橙二空间（华润万象1期）',
    redeem_notice: '先通过橙二方报名，再在商城兑换，凭核销码参与'
  },
  {
    name: '天赋解读-黄炜',
    category: 'mind_explore',
    price_type: 'fixed',
    points_price: 299,
    description: '每个人天生自带一套"出厂配置"，但多数人从未认真读过说明书。黄炜为你拆解与生俱来的能量模式与思维倾向，识别那些你一直拥有却从未善用的独特优势。不是算命，是读懂自己。',
    image: '',
    stock: 999,
    is_active: true,
    redeem_type: 'brand_store',
    brand_info: '橙二空间（华润万象1期）',
    redeem_notice: '先通过橙二方报名，再在商城兑换，凭核销码参与'
  },
  {
    name: '塔罗咨询',
    category: 'mind_explore',
    price_type: 'fixed',
    points_price: 399,
    description: '不是预测未来，而是照见当下。借助塔罗的象征语言，捕捉那些被日常噪音掩盖的内在声音与情绪线索。一场与自己的深度对话，收获的不是答案，而是更清晰的觉察。',
    image: '',
    stock: 999,
    is_active: true,
    redeem_type: 'brand_store',
    brand_info: '橙二空间（华润万象1期）',
    redeem_notice: '先通过橙二方报名，再在商城兑换，凭核销码参与'
  },
  {
    name: '解放对话-妙启绎',
    category: 'mind_explore',
    price_type: 'fixed',
    points_price: 399,
    description: '情绪不是敌人，是被压住的力量。妙启绎借助对话工具，帮你识别困住情绪的信念，疏导转化而非压抑忽略。不是为了"放下"，而是为了重新拿回那股被卡住的能量。',
    image: '',
    stock: 999,
    is_active: true,
    redeem_type: 'brand_store',
    brand_info: '橙二空间（华润万象1期）',
    redeem_notice: '先通过橙二方报名，再在商城兑换，凭核销码参与'
  },
  {
    name: '游戏力量工作坊',
    category: 'mind_explore',
    price_type: 'fixed',
    points_price: 168,
    description: '从被规则束缚的"玩家"，变成主动设计的"造局者"。亲手设计一款游戏，在过程中洞悉规则如何悄悄操控行为与情绪，然后学会设计自己的"无限游戏"——让人生不再只有输赢。',
    image: '',
    stock: 999,
    is_active: true,
    redeem_type: 'brand_store',
    brand_info: '橙二空间（华润万象1期）',
    redeem_notice: '先通过橙二方报名，再在商城兑换，凭核销码参与'
  },
  {
    name: '唐朝诡事录·西行记VR体验',
    category: 'social_vitality',
    price_type: 'fixed',
    points_price: 80,
    description: '戴上VR眼镜，穿越到盛唐长安的街巷暗影。与苏无名、卢凌风并肩追踪诡案线索，在虚实交织中经历一场心跳加速的悬疑冒险。不是看电影，是走进故事。',
    image: '',
    stock: 999,
    is_active: true,
    redeem_type: 'brand_store',
    brand_info: '中华唐梦（文儒坊16号）',
    redeem_notice: '兑换后凭核销码到中华唐梦体验，唐梦方联系转厝方进行扣款及核销'
  },
  {
    name: '袋熊出没·匹克球',
    category: 'social_vitality',
    price_type: 'fixed',
    points_price: 70,
    description: '不需要任何运动基础，拿起拍子就能上场。匹克球是当下最in的新社交运动——节奏轻快、笑声不断，在奔跑和击球中自然结识同好。比跑步有趣，比瑜伽热闹，释放压力的最佳方式。',
    image: '',
    stock: 999,
    is_active: true,
    redeem_type: 'brand_store',
    brand_info: '待定（预约制）',
    redeem_notice: '先通过橙二方报名，再在商城兑换，凭核销码参与'
  },
  {
    name: '可持续衣帽间',
    category: 'quality_life',
    price_type: 'flexible',
    flexible_partner: 'chenger',
    description: '每件衣服都带着一段故事入场。在橙二空间精选可持续衣帽间，挑一件带着前世温柔的好物——不是消费，是续写一段被中断的时尚叙事。积分现金都能用，价格随你挑的那件而定。',
    image: '',
    stock: 999,
    is_active: true,
    redeem_type: 'brand_store',
    brand_info: '橙二空间（华润万象1期）',
    redeem_notice: '联系阿妙预约到店 → 挑选试穿 → 确认价格 → 补差价付给阿妙 → 阿妙告知管理员扣积分'
  },
  {
    name: '考拉音乐',
    category: 'quality_life',
    price_type: 'flexible',
    flexible_partner: 'kaola',
    description: '一个像老朋友客厅般温暖的音乐空间。无论你是想学声乐、吉他、钢琴还是手碟，无论零基础还是进阶，考拉音乐都接纳你本来的样子。没有紧张的课堂，只有被考拉拥抱般的松弛与安心。代金券可全额抵扣任意课程或音乐会门票。',
    image: '',
    stock: 999,
    is_active: true,
    redeem_type: 'brand_store',
    brand_info: '考拉音乐工作室（台江区延平路82号）',
    redeem_notice: '联系考拉音乐预约 → 到店报课 → 现金差价直接付给考拉 → 考拉告知管理员扣积分'
  }
]
