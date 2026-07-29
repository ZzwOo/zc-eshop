<template>
  <view class="container">
    <view class="order-item" v-for="item in list" :key="item.id" @click="goRedeem(item)">
      <view class="top">
        <text class="title">{{item.reward_title}}</text>
        <text class="status">{{statusText(item.status)}}</text>
      </view>
      <view class="bottom">
        <text>订单号：{{item.order_no}}</text>
        <text class="points">{{item.points_amount}} 积分</text>
      </view>
    </view>
    <view class="empty" v-if="list.length===0">暂无兑换记录</view>
  </view>
</template>

<script>
import { ordersMyList } from '../../api/index.js'

export default {
  data() {
    return {
      list: []
    }
  },
  onLoad() {
    this.loadList()
  },
  onShow() {
    this.loadList()
  },
  methods: {
    async loadList() {
      try {
        const res = await ordersMyList({
          type: 'reward_exchange',
          limit: 100,
          sort: 'id',
          order: 'desc'
        })
        if (res.code === 0) {
          this.list = res.data.list || []
        }
      } catch (e) {
        console.error('加载我的兑换失败', e)
      }
    },
    statusText(status) {
      const map = {
        pending: '待支付',
        paid: '已支付',
        verified: '已核销',
        cancelled: '已取消',
        refunded: '已退款'
      }
      return map[status] || status
    },
    goRedeem(item) {
      uni.navigateTo({ url: '/pages/redeem-code/redeem-code?order_no=' + item.order_no })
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
.order-item {
  background: #fff;
  padding: 24rpx;
  border-radius: 12rpx;
  margin-bottom: 16rpx;
}
.top {
  display: flex;
  justify-content: space-between;
  margin-bottom: 16rpx;
  align-items: center;
}
.title {
  font-size: 32rpx;
  color: #333;
  font-weight: bold;
  flex: 1;
  margin-right: 20rpx;
}
.status {
  font-size: 26rpx;
  color: #ff6b6b;
}
.bottom {
  display: flex;
  justify-content: space-between;
  font-size: 26rpx;
  color: #666;
}
.points {
  color: #ff6b6b;
}
.empty {
  text-align: center;
  padding: 60rpx 0;
  color: #999;
  font-size: 28rpx;
}
</style>
