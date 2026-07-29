<template>
  <view class="container">
    <view class="card">
      <text class="label">兑换码</text>
      <text class="code">{{order.redeem_code || '--'}}</text>
      <text class="status">{{statusText}}</text>
      <button class="copy-btn" @click="copy">复制兑换码</button>
    </view>
  </view>
</template>

<script>
import { ordersDetailByNo } from '../../api/index.js'

export default {
  data() {
    return {
      order: {}
    }
  },
  onLoad(opt) {
    if (opt.order_no) {
      this.loadOrder(opt.order_no)
    }
  },
  computed: {
    statusText() {
      const map = {
        pending: '待支付',
        paid: '未核销',
        verified: '已核销',
        cancelled: '已取消',
        refunded: '已退款'
      }
      return map[this.order.status] || this.order.status || ''
    }
  },
  methods: {
    async loadOrder(order_no) {
      try {
        const res = await ordersDetailByNo({ order_no })
        if (res.code === 0) {
          this.order = res.data
        }
      } catch (e) {
        console.error('加载订单失败', e)
      }
    },
    copy() {
      if (!this.order.redeem_code) return
      uni.setClipboardData({
        data: this.order.redeem_code,
        success: () => uni.showToast({ title: '已复制', icon: 'success' })
      })
    }
  }
}
</script>

<style scoped>
.container {
  display: flex;
  justify-content: center;
  align-items: center;
  min-height: 100vh;
  background: #f8f8f8;
  padding: 40rpx;
}
.card {
  background: #fff;
  border-radius: 20rpx;
  padding: 60rpx 40rpx;
  text-align: center;
  width: 100%;
  box-shadow: 0 4rpx 20rpx rgba(0, 0, 0, 0.08);
}
.label {
  font-size: 30rpx;
  color: #666;
  display: block;
  margin-bottom: 20rpx;
}
.code {
  font-size: 60rpx;
  font-weight: bold;
  color: #333;
  letter-spacing: 8rpx;
  display: block;
  margin-bottom: 20rpx;
}
.status {
  font-size: 28rpx;
  color: #ff6b6b;
  display: block;
  margin-bottom: 40rpx;
}
.copy-btn {
  background: #ff6b6b;
  color: #fff;
  border-radius: 40rpx;
  font-size: 30rpx;
}
</style>
