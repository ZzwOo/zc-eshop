<template>
  <view class="container">
    <image :src="reward.image || '/static/default-reward.png'" mode="aspectFill" class="cover" />
    <view class="info">
      <text class="title">{{reward.title}}</text>
      <text class="price">
        {{reward.points_price}} 积分
        <text v-if="reward.cash_price>0">+ ¥{{(reward.cash_price/100).toFixed(2)}}</text>
      </text>
      <text class="stock">库存：{{reward.stock}}</text>
      <view class="desc">
        <rich-text :nodes="reward.description"></rich-text>
      </view>
    </view>
    <view class="footer">
      <button class="btn" :disabled="submitting" @click="exchange">
        {{reward.cash_price>0 ? '微信支付兑换' : '积分兑换'}}
      </button>
    </view>
  </view>
</template>

<script>
import { rewardsInfo, ordersCreate } from '../../api/index.js'

export default {
  data() {
    return {
      reward: {},
      submitting: false
    }
  },
  onLoad(opt) {
    if (opt.id) {
      this.loadReward(opt.id)
    }
  },
  methods: {
    async loadReward(id) {
      try {
        const res = await rewardsInfo(id)
        if (res.code === 0) {
          this.reward = res.data
        }
      } catch (e) {
        console.error('加载权益失败', e)
      }
    },
    async exchange() {
      if (this.submitting) return
      this.submitting = true
      try {
        const res = await ordersCreate({
          type: 'reward_exchange',
          reward_id: this.reward.id
        })
        if (res.code !== 0) {
          uni.showToast({ title: res.msg, icon: 'none' })
          return
        }
        const order = res.data
        if (this.reward.cash_price > 0 && order.pay_params) {
          await this.requestPayment(order.pay_params)
        }
        uni.showToast({ title: '兑换成功', icon: 'success' })
        setTimeout(() => {
          uni.redirectTo({ url: '/pages/redeem-code/redeem-code?order_no=' + order.order_no })
        }, 1000)
      } catch (e) {
        console.error('兑换失败', e)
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
            uni.showToast({ title: '支付取消或失败', icon: 'none' })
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
  padding-bottom: 140rpx;
  background: #f8f8f8;
  min-height: 100vh;
}
.cover {
  width: 100%;
  height: 500rpx;
}
.info {
  padding: 30rpx;
  background: #fff;
}
.title {
  font-size: 40rpx;
  font-weight: bold;
  color: #333;
  display: block;
}
.price {
  font-size: 34rpx;
  color: #ff6b6b;
  margin-top: 20rpx;
  display: block;
}
.stock {
  font-size: 28rpx;
  color: #999;
  margin-top: 10rpx;
  display: block;
}
.desc {
  margin-top: 30rpx;
  font-size: 28rpx;
  color: #666;
  line-height: 1.6;
}
.footer {
  position: fixed;
  bottom: 0;
  left: 0;
  right: 0;
  padding: 20rpx 30rpx;
  background: #fff;
  box-shadow: 0 -2rpx 10rpx rgba(0, 0, 0, 0.05);
}
.btn {
  background: #ff6b6b;
  color: #fff;
  border-radius: 40rpx;
  font-size: 32rpx;
}
</style>
