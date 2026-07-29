// pages/shop-use/shop-use.js — 门店好物介绍页（根据权益动态展示）
const { callCloud, CFN } = require('../../utils/cloud')
const { PARTNERS } = require('../../config/partners')

Page({
  data: {
    partner: '',
    rewardId: '',
    rewardName: '',
    partnerInfo: null,
    loading: true
  },

  onLoad: function (options) {
    const partner = options.partner || ''
    const rewardId = options.rewardId || ''
    const rewardName = decodeURIComponent(options.rewardName || '')

    const partnerInfo = PARTNERS[partner] || null

    this.setData({
      partner,
      rewardId,
      rewardName,
      partnerInfo,
      loading: false
    })
  }
})
