<template>
  <view class="container">
    <input class="input" v-model="code" placeholder="请输入兑换码" />
    <button class="btn" @click="verify">核销</button>
  </view>
</template>

<script>
import { ordersVerify } from '../../api/index.js'

export default {
  data() {
    return {
      code: ''
    }
  },
  methods: {
    async verify() {
      const code = this.code.trim()
      if (!code) {
        uni.showToast({ title: '请输入兑换码', icon: 'none' })
        return
      }
      try {
        const res = await ordersVerify({ redeem_code: code })
        if (res.code === 0) {
          uni.showToast({ title: '核销成功', icon: 'success' })
          this.code = ''
        } else {
          uni.showToast({ title: res.msg, icon: 'none' })
        }
      } catch (e) {
        console.error('核销失败', e)
      }
    }
  }
}
</script>

<style scoped>
.container {
  padding: 40rpx;
  background: #f8f8f8;
  min-height: 100vh;
}
.input {
  background: #fff;
  height: 90rpx;
  padding: 0 24rpx;
  border-radius: 12rpx;
  font-size: 32rpx;
  margin-bottom: 40rpx;
}
.btn {
  background: #4bd054;
  color: #fff;
  border-radius: 40rpx;
  font-size: 32rpx;
}
</style>
