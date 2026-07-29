<template>
  <view class="container">
    <view class="user-card">
      <image class="avatar" :src="user.avatar || '/static/default-avatar.png'" mode="aspectFill" />
      <view class="user-info">
        <text class="nickname">{{user.nickname || '未登录'}}</text>
        <text class="points">积分：{{user.points_balance || 0}}</text>
      </view>
    </view>

    <view class="menu-list">
      <view class="menu-item" @click="go('/pages/my-points/my-points')">
        <text class="menu-text">我的积分</text>
        <text class="arrow">></text>
      </view>
      <view class="menu-item" @click="go('/pages/my-rewards/my-rewards')">
        <text class="menu-text">我的兑换</text>
        <text class="arrow">></text>
      </view>
      <view class="menu-item" v-if="user.is_admin==1" @click="go('/pages/admin-verify/admin-verify')">
        <text class="menu-text">兑换码核销</text>
        <text class="arrow">></text>
      </view>
      <view class="menu-item" @click="go('/pages/shop-use/shop-use')">
        <text class="menu-text">门店消费</text>
        <text class="arrow">></text>
      </view>
      <view class="menu-item" @click="logout">
        <text class="menu-text">退出登录</text>
        <text class="arrow">></text>
      </view>
    </view>
  </view>
</template>

<script>
import { wxauthMe } from '../../api/index.js'

export default {
  data() {
    return {
      user: {}
    }
  },
  onShow() {
    this.loadUser()
  },
  methods: {
    async loadUser() {
      const token = uni.getStorageSync('token')
      if (!token) {
        this.user = {}
        return
      }
      try {
        const res = await wxauthMe()
        if (res.code === 0) {
          this.user = res.data
          uni.setStorageSync('user', JSON.stringify(res.data))
        } else if (res.code === 401) {
          uni.clearStorageSync()
          this.user = {}
        }
      } catch (e) {
        console.error('获取用户信息失败', e)
      }
    },
    go(url) {
      uni.navigateTo({ url })
    },
    logout() {
      uni.clearStorageSync()
      this.user = {}
      uni.showToast({ title: '已退出', icon: 'none' })
    }
  }
}
</script>

<style scoped>
.container {
  background: #f8f8f8;
  min-height: 100vh;
}
.user-card {
  display: flex;
  align-items: center;
  padding: 40rpx;
  background: #fff;
  margin-bottom: 20rpx;
}
.avatar {
  width: 120rpx;
  height: 120rpx;
  border-radius: 50%;
  margin-right: 30rpx;
}
.user-info {
  display: flex;
  flex-direction: column;
}
.nickname {
  font-size: 36rpx;
  font-weight: bold;
  color: #333;
}
.points {
  font-size: 28rpx;
  color: #ff6b6b;
  margin-top: 10rpx;
}
.menu-list {
  background: #fff;
}
.menu-item {
  display: flex;
  justify-content: space-between;
  padding: 30rpx;
  border-bottom: 1rpx solid #eee;
  font-size: 30rpx;
  color: #333;
}
.menu-text {
  color: #333;
}
.arrow {
  color: #999;
}
</style>
