<template>
  <view class="container">
    <swiper class="banner-swiper" indicator-dots autoplay circular>
      <swiper-item v-for="(item) in banners" :key="item.id">
        <image :src="item.image" mode="aspectFill" class="banner-img" />
      </swiper-item>
    </swiper>

    <view class="section-title">积分商城</view>
    <view class="reward-list">
      <view class="reward-card" v-for="item in rewards" :key="item.id" @click="goDetail(item.id)">
        <image :src="item.image || '/static/default-reward.png'" mode="aspectFill" class="reward-img" />
        <view class="reward-info">
          <text class="reward-title">{{item.title}}</text>
          <view class="reward-price">
            <text class="reward-points">{{item.points_price}} 积分</text>
            <text class="reward-cash" v-if="item.cash_price>0">+ ¥{{(item.cash_price/100).toFixed(2)}}</text>
          </view>
        </view>
      </view>
    </view>
  </view>
</template>

<script>
import { bannersList, rewardsList } from '../../api/index.js'

export default {
  data() {
    return {
      banners: [],
      rewards: []
    }
  },
  onLoad() {
    this.loadData()
  },
  onPullDownRefresh() {
    this.loadData().finally(() => uni.stopPullDownRefresh())
  },
  methods: {
    async loadData() {
      try {
        const bannerRes = await bannersList({ limit: 5 })
        if (bannerRes.code === 0) {
          this.banners = bannerRes.data.list || []
        }
        const rewardRes = await rewardsList({ limit: 100, sort: 'sort_order', order: 'asc' })
        if (rewardRes.code === 0) {
          this.rewards = rewardRes.data.list || []
        }
      } catch (e) {
        console.error('首页加载失败', e)
      }
    },
    goDetail(id) {
      uni.navigateTo({ url: '/pages/reward-detail/reward-detail?id=' + id })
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
.banner-swiper {
  height: 320rpx;
  border-radius: 16rpx;
  overflow: hidden;
}
.banner-img {
  width: 100%;
  height: 100%;
}
.section-title {
  font-size: 36rpx;
  font-weight: bold;
  margin: 30rpx 0 20rpx;
  color: #333;
}
.reward-list {
  display: flex;
  flex-wrap: wrap;
  justify-content: space-between;
}
.reward-card {
  width: 48%;
  background: #fff;
  border-radius: 16rpx;
  overflow: hidden;
  margin-bottom: 20rpx;
  box-shadow: 0 2rpx 10rpx rgba(0, 0, 0, 0.05);
}
.reward-img {
  width: 100%;
  height: 240rpx;
}
.reward-info {
  padding: 16rpx;
}
.reward-title {
  font-size: 28rpx;
  color: #333;
  display: block;
  margin-bottom: 10rpx;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}
.reward-price {
  display: flex;
  align-items: baseline;
}
.reward-points {
  font-size: 30rpx;
  color: #ff6b6b;
  font-weight: bold;
}
.reward-cash {
  font-size: 26rpx;
  color: #999;
  margin-left: 10rpx;
}
</style>
