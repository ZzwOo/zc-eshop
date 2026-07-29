<template>
  <view class="container">
    <view class="record-item" v-for="item in list" :key="item.id">
      <view class="left">
        <text class="reason">{{item.reason}}</text>
        <text class="time">{{item.addtime}}</text>
      </view>
      <text class="right" :class="item.points>0?'in':'out'">{{item.points>0?'+':''}}{{item.points}}</text>
    </view>
    <view class="empty" v-if="list.length===0 && !loading">暂无积分记录</view>
  </view>
</template>

<script>
import { pointsMyList } from '../../api/index.js'

export default {
  data() {
    return {
      list: [],
      page: 1,
      limit: 20,
      loading: false,
      finished: false
    }
  },
  onLoad() {
    this.loadList()
  },
  onReachBottom() {
    if (!this.finished && !this.loading) {
      this.loadList()
    }
  },
  onPullDownRefresh() {
    this.page = 1
    this.finished = false
    this.loadList().finally(() => uni.stopPullDownRefresh())
  },
  methods: {
    async loadList() {
      if (this.loading) return
      this.loading = true
      try {
        const res = await pointsMyList({
          page: this.page,
          limit: this.limit,
          sort: 'id',
          order: 'desc'
        })
        if (res.code === 0) {
          const records = res.data.list || []
          if (this.page === 1) {
            this.list = records
          } else {
            this.list = this.list.concat(records)
          }
          if (records.length < this.limit) {
            this.finished = true
          } else {
            this.page++
          }
        }
      } catch (e) {
        console.error('加载积分记录失败', e)
      } finally {
        this.loading = false
      }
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
.record-item {
  display: flex;
  justify-content: space-between;
  align-items: center;
  background: #fff;
  padding: 24rpx;
  border-radius: 12rpx;
  margin-bottom: 16rpx;
}
.left {
  display: flex;
  flex-direction: column;
}
.reason {
  font-size: 30rpx;
  color: #333;
}
.time {
  font-size: 24rpx;
  color: #999;
  margin-top: 8rpx;
}
.right {
  font-size: 34rpx;
  font-weight: bold;
}
.in {
  color: #4bd054;
}
.out {
  color: #ff6b6b;
}
.empty {
  text-align: center;
  padding: 60rpx 0;
  color: #999;
  font-size: 28rpx;
}
</style>
