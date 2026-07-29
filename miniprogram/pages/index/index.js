// pages/index/index.js - 商城首页
const { callCloud, CFN } = require('../../utils/cloud')
const { CATEGORIES } = require('../../utils/constants')
const { resolveImage, resolveImages } = require('../../utils/image')

Page({
  data: {
    rewards: [],
    currentCategory: '',
    categoryMap: CATEGORIES,
    loading: true,
    page: 0,
    hasMore: true,
    // Banner 轮播（从云数据库加载）
    banners: [],
    swiperCurrent: 0   // 当前 swiper 索引
  },

  onShow: function () {
    this.loadRewards()
    this.loadBanners()
  },

  // 下拉刷新
  onPullDownRefresh: function () {
    this.setData({ page: 0, rewards: [], hasMore: true })
    this.loadRewards()
    this.loadBanners()
    wx.stopPullDownRefresh()
  },

  // 加载权益列表
  async loadRewards() {
    this.setData({ loading: true })
    const params = {
      page: this.data.page,
      pageSize: 20
    }
    if (this.data.currentCategory) {
      params.category = this.data.currentCategory
    }
    const data = await callCloud(CFN.REWARDS_LIST, params)
    if (data) {
      const list = data.list || []
      const images = list.map((r) => r.image || '')
      const resolved = await resolveImages(images)
      list.forEach((r, i) => { r.image = resolved[i] || '/images/default-reward.png' })

      this.setData({
        rewards: this.data.page === 0 ? list : this.data.rewards.concat(list),
        hasMore: data.hasMore,
        loading: false
      })
    } else {
      this.setData({ loading: false })
    }
  },

  // ===== Banner 轮播 =====

  // 从云数据库加载所有 active 的 banner
  async loadBanners() {
    const data = await callCloud(CFN.BANNERS_MANAGE, { action: 'list' })
    if (data && data.list && data.list.length > 0) {
      // 把 cloud:// 转 https，并注入兜底状态
      const images = data.list.map((b) => b.image || '')
      const resolved = await resolveImages(images)
      const banners = data.list.map((b, i) => ({
        ...b,
        image: resolved[i] || '/images/default-reward.png',
        error: false
      }))
      this.setData({ banners, swiperCurrent: 0 })
    } else {
      // 无 banner 时显示占位
      this.setData({ banners: [] })
    }
  },

  // swiper 切换
  onSwiperChange(e) {
    this.setData({ swiperCurrent: e.detail.current })
  },

  // 点击 Banner
  onBannerTap(e) {
    const index = this.data.swiperCurrent
    const banner = this.data.banners[index]
    if (!banner) return

    if (banner.link) {
      if (banner.link.startsWith('/')) {
        wx.navigateTo({ url: banner.link })
        return
      }
      // 外部链接
      wx.navigateTo({
        url: `/pages/webview/webview?url=${encodeURIComponent(banner.link)}`
      })
      return
    }

    wx.showToast({ title: banner.title || '活动即将开始', icon: 'none' })
  },

  // 单张 Banner 图片加载失败
  onBannerError(e) {
    const index = e.currentTarget.dataset.index
    if (index !== undefined) {
      const key = `banners[${index}].error`
      this.setData({ [key]: true })
    }
  },

  // 切换分类
  switchCategory: function (e) {
    const cat = e.currentTarget.dataset.cat
    this.setData({ currentCategory: cat, page: 0, rewards: [] })
    this.loadRewards()
  },

  // 跳转权益详情
  goToDetail: function (e) {
    const id = e.currentTarget.dataset.id
    wx.navigateTo({ url: `/pages/reward-detail/reward-detail?id=${id}` })
  },

  // 触底加载更多
  onReachBottom: function () {
    if (this.data.hasMore && !this.data.loading) {
      this.setData({ page: this.data.page + 1 })
      this.loadRewards()
    }
  }
})
