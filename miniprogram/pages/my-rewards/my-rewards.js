// pages/my-rewards/my-rewards.js - 我的兑换
const { ORDER_STATUS } = require('../../utils/constants')
const { formatDate, daysRemaining } = require('../../utils/format')
const { callCloud, CFN } = require('../../utils/cloud')

Page({
  data: {
    orders: [],
    currentTab: 'pending',
    statusMap: ORDER_STATUS
  },

  onLoad: function () {
    this.loadOrders()
  },

  onShow: function () {
    this.loadOrders()
  },

  async loadOrders() {
    const status = this.data.currentTab
    const data = await callCloud(CFN.ORDER_VERIFY, {
      action: 'myOrders',
      status
    })

    if (!data || !data.list) {
      this.setData({ orders: [] })
      return
    }

    const orders = data.list.map(o => {
      const daysLeft = daysRemaining(o.expires_at)
      let expiresStr = ''
      if (o.expires_at) {
        expiresStr = formatDate(o.expires_at, 'date')
      }

      return {
        ...o,
        created_at_str: formatDate(o.created_at, 'short'),
        expiresStr,
        daysLeft,
        isExpiringSoon: daysLeft > 0 && daysLeft <= 7 // 7天内到期提醒
      }
    })

    this.setData({ orders })
  },

  switchTab(e) {
    const tab = e.currentTarget.dataset.tab
    this.setData({ currentTab: tab })
    this.loadOrders()
  },

  goToRedeemCode(e) {
    const { id, code } = e.currentTarget.dataset
    const order = this.data.orders.find(o => o._id === id)
    const type = order && order.type === 'shop_use' ? 'shop_use' : ''
    wx.navigateTo({
      url: `/pages/redeem-code/redeem-code?orderId=${id}&code=${code}&type=${type}`
    })
  }
})
