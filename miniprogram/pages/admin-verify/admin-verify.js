// pages/admin-verify/admin-verify.js
const { callCloud, CFN } = require('../../utils/cloud')
const { formatDate } = require('../../utils/format')

Page({
  data: {
    redeemCode: '',
    verifyResult: null,
    orders: [],
    currentTab: 'pending'
  },

  onLoad: function () {
    this.loadOrders()
  },

  onShow: function () {
    this.loadOrders()
  },

  onCodeInput(e) {
    this.setData({ redeemCode: e.detail.value.toUpperCase() })
  },

  async verifyByCode() {
    const { redeemCode } = this.data
    if (redeemCode.length < 6) return

    wx.showLoading({ title: '核销中...' })
    const data = await callCloud(CFN.ORDER_VERIFY, {
      action: 'verifyByCode',
      redeemCode
    })
    wx.hideLoading()

    if (data) {
      this.setData({
        verifyResult: {
          rewardName: data.rewardName,
          time: formatDate(new Date(), 'full')
        },
        redeemCode: ''
      })
      this.loadOrders()
    }
  },

  async verifyById(e) {
    const id = e.currentTarget.dataset.id
    wx.showLoading({ title: '核销中...' })
    const data = await callCloud(CFN.ORDER_VERIFY, {
      action: 'verifyById',
      orderId: id
    })
    wx.hideLoading()

    if (data !== null) {
      wx.showToast({ title: '核销成功', icon: 'success' })
      this.loadOrders()
    }
  },

  // 确认门店好物收款
  async confirmShopUse(e) {
    const id = e.currentTarget.dataset.id
    wx.showModal({
      title: '确认收款',
      content: '确认已收到用户付款？确认后将扣除积分并生成核销码。',
      success: async (res) => {
        if (res.confirm) {
          wx.showLoading({ title: '确认中...' })
          const data = await callCloud(CFN.SHOP_USE, {
            action: 'confirm_payment',
            orderId: id
          })
          wx.hideLoading()

          if (data && data.success) {
            wx.showToast({ title: '确认成功', icon: 'success' })
            this.loadOrders()
          }
        }
      }
    })
  },

  switchTab(e) {
    const tab = e.currentTarget.dataset.tab
    this.setData({ currentTab: tab })
    this.loadOrders()
  },

  async loadOrders() {
    const { currentTab } = this.data
    let data

    if (currentTab === 'shop_use') {
      data = await callCloud(CFN.SHOP_USE, { action: 'list_pending' })
    } else {
      const action = currentTab === 'pending' ? 'listPending' : 'listVerified'
      data = await callCloud(CFN.ORDER_VERIFY, { action })
    }

    if (data) {
      const orders = (data.list || []).map(o => ({
        ...o,
        created_at_str: formatDate(o.created_at, 'short')
      }))
      this.setData({ orders })
    }
  },

  viewOrder(e) {
    const id = e.currentTarget.dataset.id
    wx.navigateTo({
      url: `/pages/admin-order-detail/admin-order-detail?orderId=${id}`
    })
  },

  // 退款（3个月内可退积分）
  async refundOrder(e) {
    const id = e.currentTarget.dataset.id
    wx.showModal({
      title: '⚠️ 确认退款',
      content: '确认退回此订单的积分？\n（3个月内的订单可退积分，逾期不退）',
      confirmColor: '#E24B4A',
      success: async (res) => {
        if (res.confirm) {
          wx.showLoading({ title: '退款中...' })
          const data = await callCloud(CFN.ORDER_VERIFY, {
            action: 'refund',
            orderId: id
          })
          wx.hideLoading()

          if (data) {
            wx.showToast({ title: `已退回${data.refundedPoints}积分`, icon: 'success' })
            this.loadOrders()
          }
        }
      }
    })
  }
})
