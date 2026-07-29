<template>
  <view class="container">
    <view class="form">
      <view class="row">
        <text class="label">消费金额（元）</text>
        <input type="digit" v-model="amount" placeholder="请输入金额" />
      </view>
      <view class="row">
        <text class="label">门店/合作伙伴</text>
        <input v-model="partner" placeholder="请输入门店名称" />
      </view>
      <view class="row">
        <text class="label">使用积分抵扣</text>
        <input type="number" v-model="points_amount" placeholder="0" />
      </view>
    </view>
    <button class="btn" :disabled="submitting" @click="submit">确认支付</button>
  </view>
</template>

<script>
import { ordersCreate } from '../../api/index.js'

export default {
  data() {
    return {
      amount: '',
      partner: '',
      points_amount: '',
      submitting: false
    }
  },
  methods: {
    async submit() {
      const cash = parseFloat(this.amount)
      if (!cash || cash <= 0) {
        uni.showToast({ title: '请输入金额', icon: 'none' })
        return
      }
      const cash_amount = Math.round(cash * 100)
      const points = parseInt(this.points_amount || 0)
      this.submitting = true
      try {
        const res = await ordersCreate({
          type: 'shop_use',
          cash_amount,
          points_amount: points,
          partner: this.partner
        })
        if (res.code !== 0) {
          uni.showToast({ title: res.msg, icon: 'none' })
          return
        }
        const order = res.data
        if (cash_amount > 0 && order.pay_params) {
          await this.requestPayment(order.pay_params)
        }
        uni.showToast({ title: '支付成功', icon: 'success' })
        setTimeout(() => {
          uni.redirectTo({ url: '/pages/redeem-code/redeem-code?order_no=' + order.order_no })
        }, 1000)
      } catch (e) {
        console.error('门店消费失败', e)
      } finally {
        this.submitting = false
      }
    },
    requestPayment(params) {
      return new Promise((resolve, reject) => {
        wx.requestPayment({
          ...params,
          success: resolve,
          fail: (err) => {
            console.error('支付失败', err)
            uni.showToast({ title: '支付失败', icon: 'none' })
            reject(err)
          }
        })
      })
    }
  }
}
</script>

<style scoped>
.container {
  padding: 20rpx;
  background: #f8f8f8;
  min-height: 100vh;
}
.form {
  background: #fff;
  border-radius: 12rpx;
  padding: 20rpx;
  margin-bottom: 40rpx;
}
.row {
  display: flex;
  align-items: center;
  padding: 24rpx 0;
  border-bottom: 1rpx solid #eee;
}
.row:last-child {
  border-bottom: none;
}
.label {
  width: 240rpx;
  font-size: 30rpx;
  color: #333;
}
.row input {
  flex: 1;
  font-size: 30rpx;
  text-align: right;
}
.btn {
  background: #ff6b6b;
  color: #fff;
  border-radius: 40rpx;
  font-size: 32rpx;
}
</style>
