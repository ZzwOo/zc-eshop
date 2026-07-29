// pages/my/my.js - 个人中心
const { callCloud, CFN } = require('../../utils/cloud')
const { resolveImage } = require('../../utils/image')

Page({
  data: {
    userInfo: {},
    isAdmin: false,
    phoneInput: ''
  },

  onShow: function () {
    this.loadUserInfo()
  },

  async loadUserInfo() {
    const data = await callCloud(CFN.USER_INFO, { action: 'get' })
    if (data) {
      // 头像如果是 cloud:// 也转成 https
      if (data.avatar) data.avatar = await resolveImage(data.avatar, '/images/default-avatar.png')
      this.setData({ 
        userInfo: data,
        isAdmin: data.is_admin === true
      })
      // 同步到全局
      const app = getApp()
      app.globalData.userInfo = data
      app.globalData.isAdmin = data.is_admin === true
    }
  },

  // 选择头像回调
  async onChooseAvatar(e) {
    const avatarUrl = e.detail.avatarUrl
    if (!avatarUrl) return

    // 先上传到云存储
    wx.showLoading({ title: '保存中...' })
    try {
      const uploadRes = await wx.cloud.uploadFile({
        cloudPath: `avatars/${Date.now()}-${Math.random().toString(36).substr(2, 6)}.png`,
        filePath: avatarUrl
      })
      
      // 更新用户信息
      await callCloud(CFN.USER_INFO, { 
        action: 'update', 
        avatar: uploadRes.fileID 
      })
      
      // 刷新页面数据
      this.loadUserInfo()
      wx.showToast({ title: '头像已更新', icon: 'success' })
    } catch (err) {
      console.error('头像上传失败:', err)
      wx.showToast({ title: '头像更新失败', icon: 'none' })
    }
    wx.hideLoading()
  },

  // 昵称输入完成回调
  async onNicknameBlur(e) {
    const nickname = e.detail.value
    if (!nickname || nickname === this.data.userInfo.nickname) return

    wx.showLoading({ title: '保存中...' })
    const result = await callCloud(CFN.USER_INFO, { 
      action: 'update', 
      nickname: nickname 
    })
    if (result !== null) {
      this.loadUserInfo()
      wx.showToast({ title: '昵称已更新', icon: 'success' })
    }
    wx.hideLoading()
  },

  goToMyPoints() {
    wx.navigateTo({ url: '/pages/my-points/my-points' })
  },

  goToMyRewards() {
    wx.navigateTo({ url: '/pages/my-rewards/my-rewards' })
  },

  goToAdmin() {
    wx.navigateTo({ url: '/pages/admin/admin' })
  },

  // 手机号输入
  onPhoneInput(e) {
    this.setData({ phoneInput: e.detail.value })
  },

  // 绑定手机号
  async bindPhone() {
    const phone = this.data.phoneInput
    if (phone.length !== 11) {
      wx.showToast({ title: '请输入11位手机号', icon: 'none' })
      return
    }

    wx.showLoading({ title: '绑定中...' })
    const result = await callCloud(CFN.USER_INFO, { 
      action: 'update', 
      phone: phone 
    })
    wx.hideLoading()

    if (result !== null) {
      wx.showToast({ title: '手机号已绑定', icon: 'success' })
      this.setData({ phoneInput: '' })
      this.loadUserInfo()
    }
  },

  // 修改手机号
  editPhone() {
    const that = this
    wx.showModal({
      title: '修改手机号',
      content: '输入新手机号',
      editable: true,
      placeholderText: '输入11位手机号',
      success(res) {
        if (res.confirm && res.content) {
          const phone = res.content.trim()
          if (phone.length !== 11 || !/^\d{11}$/.test(phone)) {
            wx.showToast({ title: '请输入正确的11位手机号', icon: 'none' })
            return
          }
          wx.showLoading({ title: '更新中...' })
          callCloud(CFN.USER_INFO, { action: 'update', phone }).then((result) => {
            wx.hideLoading()
            if (result !== null) {
              wx.showToast({ title: '手机号已更新', icon: 'success' })
              that.loadUserInfo()
            }
          })
        }
      }
    })
  },

  showHelp() {
    wx.showModal({
      title: '使用帮助',
      content: '1. 带闲置物品到转厝门店\n2. 主理人评估后发放积分\n3. 在商城用积分兑换品牌券或串换品\n4. 到品牌门店出示兑换码即可使用',
      showCancel: false,
      confirmText: '我知道了'
    })
  }
})
