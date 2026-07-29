// pages/reward-detail/reward-detail.js
const { callCloud, CFN } = require('../../utils/cloud')
const { CATEGORIES } = require('../../utils/constants')
const { formatDate } = require('../../utils/format')
const { resolveImage } = require('../../utils/image')

Page({
  data: {
    reward: null,
    categoryMap: CATEGORIES,
    pointsBalance: 0,
    // 多价位选择
    selectedPriceIndex: 0,
    // 按数量选择
    quantity: 2,
    minQuantity: 2,
    // 当前选中价格
    currentPrice: 0,
    canRedeem: false,
    // 积分不足时需补差价
    cashNeeded: 0,
    // 支付中防重复点击
    isPaying: false
  },

  onLoad: function (options) {
    if (options.id) {
      this.loadReward(options.id)
    }
    this.loadUserInfo()
  },

  async loadReward(id) {
    const data = await callCloud(CFN.REWARDS_LIST, { action: 'detail', id: id })
    if (data) {
      const reward = data
      if (reward.valid_until) {
        reward.valid_until_str = formatDate(reward.valid_until, 'date')
      }

      // 把 cloud:// fileID 转成可显示的 https 临时 URL
      reward.image = await resolveImage(reward.image, '/images/default-reward.png')

      // 根据价格类型设置初始价格
      let currentPrice = 0
      if (reward.price_type === 'fixed') {
        currentPrice = reward.points_price || 0
      } else if (reward.price_type === 'multi_price') {
        currentPrice = (reward.price_options && reward.price_options[0]) || 0
      } else if (reward.price_type === 'quantity') {
        const minQty = reward.min_quantity || 2
        currentPrice = (reward.unit_price || 0) * minQty
      }
      // flexible 类型不设 currentPrice

      this.setData({
        reward,
        currentPrice,
        quantity: reward.min_quantity || 2,
        minQuantity: reward.min_quantity || 2
      })
      this.updateCanRedeem()
    } else {
      wx.showToast({ title: '权益不存在', icon: 'none' })
    }
  },

  async loadUserInfo() {
    const data = await callCloud(CFN.USER_INFO, { action: 'get' })
    if (data) {
      this.setData({ pointsBalance: data.points_balance })
      this.updateCanRedeem()
    }
  },

  // 更新是否可兑换 + 计算差价
  updateCanRedeem() {
    const { reward, currentPrice, pointsBalance } = this.data
    if (!reward) return
    const canRedeem = pointsBalance >= currentPrice && reward.stock !== 0
    const cashNeeded = pointsBalance >= currentPrice ? 0 : (currentPrice - pointsBalance)
    this.setData({ canRedeem, cashNeeded })
  },

  // 选择多价位
  selectPrice(e) {
    const index = e.currentTarget.dataset.index
    const reward = this.data.reward
    const price = reward.price_options[index]
    this.setData({ selectedPriceIndex: index, currentPrice: price })
    this.updateCanRedeem()
  },

  // 数量增减
  decreaseQty() {
    const min = this.data.minQuantity
    let qty = this.data.quantity - 1
    if (qty < min) {
      wx.showToast({ title: `最少${min}小时`, icon: 'none' })
      return
    }
    const reward = this.data.reward
    const price = (reward.unit_price || 0) * qty
    this.setData({ quantity: qty, currentPrice: price })
    this.updateCanRedeem()
  },

  increaseQty() {
    let qty = this.data.quantity + 1
    const reward = this.data.reward
    const price = (reward.unit_price || 0) * qty
    this.setData({ quantity: qty, currentPrice: price })
    this.updateCanRedeem()
  },

  // 固定价/多价位/按数量 → 积分兑换（含混合支付）
  async redeemByPoints() {
    const reward = this.data.reward
    const { currentPrice, pointsBalance, selectedPriceIndex, quantity, cashNeeded, isPaying } = this.data

    if (isPaying) return
    if (reward.stock === 0) {
      wx.showToast({ title: '库存不足', icon: 'none' })
      return
    }

    // 积分足够 → 纯积分兑换
    if (pointsBalance >= currentPrice) {
      let confirmContent = `使用 ${currentPrice} 积分兑换「${reward.name}」？`
      if (reward.price_type === 'multi_price') {
        confirmContent = `使用 ${currentPrice} 积分兑换「${reward.name}」（${reward.price_labels ? reward.price_labels[selectedPriceIndex] : currentPrice + '积分档'}）？`
      } else if (reward.price_type === 'quantity') {
        confirmContent = `使用 ${currentPrice} 积分兑换「${reward.name}」（${quantity}小时）？`
      }

      wx.showModal({
        title: '确认兑换',
        content: confirmContent,
        success: async (res) => {
          if (res.confirm) {
            await this.doPointsRedeem(reward, currentPrice, selectedPriceIndex, quantity)
          }
        }
      })
      return
    }

    // 积分不足 → 提示补差价
    const cashShort = cashNeeded // 1积分=1元
    let confirmContent = `您的积分不足\n可用积分：${pointsBalance}\n还需支付：¥${cashShort}\n\n是否使用微信支付补差价？`

    wx.showModal({
      title: '积分不足',
      content: confirmContent,
      confirmText: '去支付',
      cancelText: '再想想',
      success: async (res) => {
        if (res.confirm) {
          await this.doMixedPayment(reward, currentPrice, pointsBalance, selectedPriceIndex, quantity)
        }
      }
    })
  },

  // 执行纯积分兑换
  async doPointsRedeem(reward, currentPrice, selectedPriceIndex, quantity) {
    this.setData({ isPaying: true })
    wx.showLoading({ title: '兑换中...' })

    const data = await callCloud(CFN.ORDER_CREATE, {
      rewardId: reward._id,
      payType: 'points',
      pointsAmount: currentPrice,
      priceType: reward.price_type || 'fixed',
      selectedPrice: reward.price_type === 'multi_price' ? currentPrice : null,
      quantity: reward.price_type === 'quantity' ? quantity : null
    })

    wx.hideLoading()
    this.setData({ isPaying: false })

    // callCloud 已处理 code===0 的判断，data 即为 result.data
    if (!data) {
      wx.showToast({ title: '兑换失败', icon: 'none' })
      return
    }
    wx.showToast({ title: '兑换成功', icon: 'success' })
    setTimeout(() => {
      wx.navigateTo({
        url: `/pages/redeem-code/redeem-code?orderId=${data.orderId}&code=${data.redeemCode}`
      })
    }, 1000)
  },

  // 执行混合支付（积分+现金）
  async doMixedPayment(reward, currentPrice, pointsBalance, selectedPriceIndex, quantity) {
    this.setData({ isPaying: true })
    wx.showLoading({ title: '创建订单...' })

    const data = await callCloud(CFN.ORDER_CREATE, {
      rewardId: reward._id,
      payType: 'mixed',
      pointsAmount: pointsBalance,       // 能扣多少扣多少
      cashAmount: currentPrice - pointsBalance,  // 差价（元）
      totalPrice: currentPrice,           // 总价（积分值）
      priceType: reward.price_type || 'fixed',
      selectedPrice: reward.price_type === 'multi_price' ? currentPrice : null,
      quantity: reward.price_type === 'quantity' ? quantity : null
    })

    wx.hideLoading()

    // callCloud 已处理 code===0 的判断，data 即为 result.data
    if (!data) {
      this.setData({ isPaying: false })
      // callCloud 内部已经 toast 了错误信息，这里不需要再提示
      return
    }

    // 如果返回了 payment 参数，说明需要微信支付
    if (data.payment) {
      wx.requestPayment({
        ...data.payment,
        success: async () => {
          wx.showLoading({ title: '确认中...' })
          const confirmRes = await callCloud(CFN.ORDER_CREATE, {
            action: 'confirm_by_payment',
            orderId: data.orderId
          })
          wx.hideLoading()
          this.setData({ isPaying: false })

          if (confirmRes) {
            wx.showToast({ title: '兑换成功', icon: 'success' })
            setTimeout(() => {
              wx.navigateTo({
                url: `/pages/redeem-code/redeem-code?orderId=${data.orderId}&code=${confirmRes.redeemCode}`
              })
            }, 1000)
          } else {
            wx.showToast({ title: '确认失败', icon: 'none' })
          }
        },
        fail: async (err) => {
          // 支付取消/失败 → 取消订单，防止僵尸订单
          console.log('[reward-detail] 支付失败，取消订单:', data.orderId)
          await callCloud(CFN.ORDER_CREATE, {
            action: 'cancel',
            orderId: data.orderId
          })
          this.setData({ isPaying: false })
          if (err.errMsg && err.errMsg.indexOf('cancel') !== -1) {
            wx.showToast({ title: '支付已取消', icon: 'none' })
          } else {
            wx.showToast({ title: '支付失败', icon: 'none' })
          }
        }
      })
    } else {
      // 不需要支付（理论上不会到这里，但做兜底）
      this.setData({ isPaying: false })
      if (data.redeemCode) {
        wx.showToast({ title: '兑换成功', icon: 'success' })
        setTimeout(() => {
          wx.navigateTo({
            url: `/pages/redeem-code/redeem-code?orderId=${data.orderId}&code=${data.redeemCode}`
          })
        }, 1000)
      }
    }
  },

  // 变价好物 → 联系小助手（不跳转，不调支付）
  contactHelper() {
    const reward = this.data.reward
    wx.showModal({
      title: '联系转厝小助手',
      content: `到「${reward.name}」（${reward.brand_info || '转厝·循环聚场'}）挑选心仪好物后，拍照联系转厝小助手，管理员将在后台为您扣积分。`,
      confirmText: '知道了',
      showCancel: false
    })
  },

  // 预览大图
  previewImage() {
    const img = this.data.reward.image
    if (!img) return
    wx.previewImage({
      urls: [img],
      current: img
    })
  },

  // 返回上一页
  goBack() {
    wx.navigateBack({ delta: 1 })
  }
})
