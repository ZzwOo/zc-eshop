// app.js - 小程序入口
App({
  onLaunch: function () {
    if (!wx.cloud) {
      console.error('请使用 2.2.3 或以上的基础库以使用云能力')
    } else {
      wx.cloud.init({
        traceUser: true
      })
    }

    // 启动时自动登录，创建/获取用户记录
    this.login().then(() => {
      console.log('[app] openid:', this.globalData.openid)
      console.log('[app] isAdmin:', this.globalData.isAdmin)
    })
  },

  globalData: {
    userInfo: null,
    openid: '',
    isAdmin: false
  },

  // 登录方法
  async login() {
    try {
      const res = await wx.cloud.callFunction({ name: 'login' })
      if (res.result && res.result.code === 0) {
        this.globalData.openid = res.result.openid
        // 获取用户完整信息
        const infoRes = await wx.cloud.callFunction({
          name: 'user-info',
          data: { action: 'get' }
        })
        if (infoRes.result && infoRes.result.code === 0) {
          this.globalData.userInfo = infoRes.result.data
          this.globalData.isAdmin = infoRes.result.data.is_admin === true
        }
      }
    } catch (err) {
      console.error('登录失败:', err)
    }
  }
})
