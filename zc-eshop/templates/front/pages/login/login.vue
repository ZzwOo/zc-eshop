<template>
  <view class="container">
    <view class="logo">转厝商城</view>
    <button class="login-btn" :disabled="loading" @click="login">微信登录</button>
  </view>
</template>

<script>
import { wxauthLogin } from '../../api/index.js'

export default {
  data() {
    return {
      loading: false
    }
  },
  methods: {
    login() {
      if (this.loading) return
      this.loading = true
      uni.login({
        provider: 'weixin',
        success: (res) => {
          this.doLogin(res.code)
        },
        fail: () => {
          uni.showToast({ title: '登录失败', icon: 'none' })
          this.loading = false
        }
      })
    },
    async doLogin(code) {
      try {
        const res = await wxauthLogin({ code })
        if (res.code !== 0) {
          uni.showToast({ title: res.msg, icon: 'none' })
          return
        }
        uni.setStorageSync('token', res.token)
        uni.setStorageSync('user', JSON.stringify(res.data))
        uni.showToast({ title: '登录成功', icon: 'success' })
        setTimeout(() => {
          const pages = getCurrentPages()
          if (pages.length > 1) {
            uni.navigateBack()
          } else {
            uni.switchTab({ url: '/pages/index/index' })
          }
        }, 800)
      } finally {
        this.loading = false
      }
    }
  }
}
</script>

<style scoped>
.container {
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  min-height: 100vh;
  background: #fff;
}
.logo {
  font-size: 48rpx;
  font-weight: bold;
  color: #ff6b6b;
  margin-bottom: 80rpx;
}
.login-btn {
  width: 80%;
  background: #07c160;
  color: #fff;
  border-radius: 40rpx;
  font-size: 32rpx;
}
</style>
