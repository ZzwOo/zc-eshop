// pages/my-points/my-points.js - 积分明细页
const { callCloud, CFN } = require('../../utils/cloud')
const { formatDate } = require('../../utils/format')

Page({
  data: {
    balance: 0,
    records: []
  },

  onLoad: function () {
    this.loadRecords()
  },

  onPullDownRefresh: function () {
    this.loadRecords().then(() => {
      wx.stopPullDownRefresh()
    })
  },

  async loadRecords() {
    const data = await callCloud(CFN.POINTS_EARN, { action: 'my_records' })
    if (!data) return

    this.setData({ balance: data.balance || 0 })

    // 格式化积分明细记录
    const records = (data.records || []).map(r => {
      // 日期格式化（serverDate需要处理）
      let dateStr = ''
      if (r.created_at) {
        dateStr = formatDate(r.created_at, 'short')
      }

      // 积分类型标签
      let typeLabel = ''
      let prefix = ''
      let colorClass = ''
      if (r.type === 'earn') {
        typeLabel = '获取'
        prefix = '+'
        colorClass = 'earn'
      } else if (r.type === 'spend') {
        typeLabel = '消费'
        prefix = '-'
        colorClass = 'spend'
      } else if (r.type === 'adjust') {
        typeLabel = '调整'
        prefix = r.amount >= 0 ? '+' : ''
        colorClass = 'adjust'
      } else if (r.type === 'refund') {
        typeLabel = '退回'
        prefix = '+'
        colorClass = 'earn'
      }

      return {
        _id: r._id,
        note: r.note || typeLabel,
        amount: Math.abs(r.amount || 0),
        prefix,
        colorClass,
        typeLabel,
        dateStr,
        balanceAfter: r.balance_after || 0
      }
    })

    this.setData({ records })
  }
})
