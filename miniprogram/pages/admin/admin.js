// pages/admin/admin.js
Page({
  data: {
    todayStats: {
      pointsIssued: 0,
      ordersCreated: 0,
      ordersVerified: 0
    }
  },

  onShow: function () {
    // TODO: 从云数据库获取今日统计数据
  },

  goToVerify() {
    wx.navigateTo({ url: '/pages/admin-verify/admin-verify' })
  },

  goToPoints() {
    wx.navigateTo({ url: '/pages/admin-points/admin-points' })
  },

  goToRewards() {
    wx.navigateTo({ url: '/pages/admin-rewards/admin-rewards' })
  },

  goToBanners() {
    wx.navigateTo({ url: '/pages/admin-banners/admin-banners' })
  }
})
