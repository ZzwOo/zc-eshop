// pages/admin-order-detail/admin-order-detail.js - 管理员订单详情
const { callCloud, CFN } = require('../../utils/cloud')
const { formatDate, daysRemaining } = require('../../utils/format')
const { ORDER_STATUS, REDEEM_TYPE } = require('../../utils/constants')

Page({
  data: {
    orderId: '',
    order: null,
    customerInfo: null,
    statusMap: ORDER_STATUS,
    redeemTypeMap: REDEEM_TYPE,
    loading: true
  },

  onLoad(options) {
    if (options.orderId) {
      this.setData({ orderId: options.orderId })
      this.loadOrder()
    } else {
      wx.showToast({ title: '缺少订单ID', icon: 'none' })
      this.setData({ loading: false })
    }
  },

  async loadOrder() {
    const { orderId } = this.data
    const data = await callCloud(CFN.ORDER_VERIFY, { action: 'orderDetail', orderId })

    if (data) {
      const order = data
      order.created_at_str = formatDate(order.created_at, 'full')
      order.expires_at_str = order.expires_at ? formatDate(order.expires_at, 'date') : ''
      order.used_at_str = order.used_at ? formatDate(order.used_at, 'full') : ''
      order.cancelled_at_str = order.cancelled_at ? formatDate(order.cancelled_at, 'full') : ''
      order.daysLeft = daysRemaining(order.expires_at)
      order.statusLabel = (ORDER_STATUS[order.status] || {}).label || order.status

      this.setData({
        order,
        customerInfo: order.customer_info || null,
        loading: false
      })
    } else {
      this.setData({ loading: false })
    }
  },

  // 复制订单号/核销码
  copyCode(e) {
    const code = e.currentTarget.dataset.code
    wx.setClipboardData({
      data: code,
      success: () => wx.showToast({ title: '已复制', icon: 'success' })
    })
  },

  // 核销订单
  verifyOrder() {
    const { orderId } = this.data
    wx.showModal({
      title: '确认核销',
      content: '确认该订单已使用？',
      success: async (res) => {
        if (res.confirm) {
          wx.showLoading({ title: '核销中...' })
          const data = await callCloud(CFN.ORDER_VERIFY, { action: 'verifyById', orderId })
          wx.hideLoading()

          if (data !== null) {
            wx.showToast({ title: '核销成功', icon: 'success' })
            this.loadOrder()
          }
        }
      }
    })
  },

  // 退款
  refundOrder() {
    const { orderId } = this.data
    wx.showModal({
      title: '⚠️ 确认退款',
      content: '确认退回此订单的积分？\n（3个月内的订单可退积分，逾期不退）',
      confirmColor: '#E24B4A',
      success: async (res) => {
        if (res.confirm) {
          wx.showLoading({ title: '退款中...' })
          const data = await callCloud(CFN.ORDER_VERIFY, { action: 'refund', orderId })
          wx.hideLoading()

          if (data) {
            wx.showToast({ title: `已退回${data.refundedPoints}积分`, icon: 'success' })
            this.loadOrder()
          }
        }
      }
    })
  }
})
