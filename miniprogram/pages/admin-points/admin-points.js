// pages/admin-points/admin-points.js - 积分管理（发放 + 撤回）
const { callCloud, CFN } = require('../../utils/cloud')
const { formatDate } = require('../../utils/format')

Page({
  data: {
    phone: '',
    amount: '',
    note: '',
    canSubmit: false,
    issueTargetText: '确认发放 0 积分',
    recentRecords: [],
    loading: false,
    currentMode: 'issue' // 'issue' 或 'revoke'
  },

  onLoad: function () {
    this.loadRecentRecords()
  },

  // 切换模式：发放 / 撤回
  switchMode(e) {
    const mode = e.currentTarget.dataset.mode
    this.setData({ currentMode: mode, canSubmit: false })
    this.checkCanSubmit()
  },

  onPhoneInput(e) {
    this.setData({ phone: e.detail.value })
    this.checkCanSubmit()
  },

  onAmountInput(e) {
    this.setData({ amount: e.detail.value })
    this.checkCanSubmit()
  },

  onNoteInput(e) {
    this.setData({ note: e.detail.value })
  },

  checkCanSubmit() {
    const { amount, phone, currentMode } = this.data
    const numAmount = Number(amount)

    if (currentMode === 'revoke') {
      this.setData({ canSubmit: numAmount > 0 && phone.length >= 4 })
      return
    }

    // 发放模式：只要有积分数量即可提交，目标为空则默认当前账号
    const targetText = phone ? `手机号 ${phone}` : '当前登录账号'
    this.setData({
      canSubmit: numAmount > 0,
      issueTargetText: `向${targetText}发放 ${numAmount} 积分`
    })
  },

  // 发放积分
  async submitIssue() {
    const { phone, amount, note } = this.data
    const numAmount = Number(amount)

    if (numAmount <= 0) {
      wx.showToast({ title: '请输入积分数量', icon: 'none' })
      return
    }

    const targetName = phone ? `手机号 ${phone}` : '当前登录账号'

    wx.showModal({
      title: '确认发放',
      content: `向 ${targetName} 发放 ${numAmount} 积分？`,
      success: async (res) => {
        if (res.confirm) {
          wx.showLoading({ title: '发放中...' })

          const params = {
            amount: numAmount,
            note: note || '闲置物品评估'
          }

          if (phone) {
            params.phone = phone
          }

          const data = await callCloud(CFN.POINTS_EARN, params)

          wx.hideLoading()

          if (data) {
            wx.showToast({ title: '发放成功', icon: 'success' })
            this.setData({ 
              phone: '', 
              amount: '', 
              note: '', 
              canSubmit: false,
              issueTargetText: '确认发放 0 积分'
            })
            this.loadRecentRecords()
          }
        }
      }
    })
  },

  // 撤回积分
  async submitRevoke() {
    const { phone, amount, note } = this.data
    const numAmount = Number(amount)

    if (numAmount <= 0) {
      wx.showToast({ title: '请输入撤回数量', icon: 'none' })
      return
    }

    if (!phone || phone.length < 4) {
      wx.showToast({ title: '请输入用户手机号', icon: 'none' })
      return
    }

    wx.showModal({
      title: '⚠️ 确认撤回',
      content: `从手机号 ${phone} 的账户中扣减 ${numAmount} 积分？\n此操作不可撤销！`,
      confirmColor: '#E24B4A',
      success: async (res) => {
        if (res.confirm) {
          wx.showLoading({ title: '撤回中...' })

          const data = await callCloud(CFN.POINTS_EARN, {
            action: 'revoke',
            phone,
            amount: numAmount,
            note: note || '管理员撤回积分'
          })

          wx.hideLoading()

          if (data) {
            wx.showToast({ title: `已撤回${numAmount}积分`, icon: 'success' })
            this.setData({ phone: '', amount: '', note: '', canSubmit: false })
            this.loadRecentRecords()
          }
        }
      }
    })
  },

  async loadRecentRecords() {
    this.setData({ loading: true })
    const data = await callCloud(CFN.POINTS_EARN, { action: 'recent' })
    if (data) {
      const records = data.map(r => ({
        ...r,
        created_at_str: formatDate(r.created_at, 'short')
      }))
      this.setData({ recentRecords: records, loading: false })
    } else {
      this.setData({ loading: false })
    }
  }
})
