// pages/redeem-code/redeem-code.js
const { formatDate } = require('../../utils/format')
const { callCloud, CFN } = require('../../utils/cloud')
const { drawQRCode } = require('../../utils/qrcode')

Page({
  data: {
    order: {},
    displayCode: '',
    expiresStr: '',
    orderType: '',
    loading: true,
    // 实时时间戳（每秒刷新，防截图冒用）
    liveTime: '',
    liveActive: true,
    // 已核销时间
    verifiedTime: ''
  },

  _timer: null,
  _orderId: null,

  onLoad: function (options) {
    console.log('[redeem-code] onLoad, options:', JSON.stringify(options))

    if (options.orderId) {
      this._orderId = options.orderId
      const type = options.type || ''
      this.setData({ orderType: type })
      this.loadOrder(options.orderId)
    }
    if (options.code) {
      this.setData({ displayCode: options.code })
    }

    // 启动实时时间戳
    this.startLiveClock()
  },

  // 每次回到前台时刷新订单状态（可能已被管理员核销）
  onShow: function () {
    if (this._orderId) {
      this.loadOrder(this._orderId, true) // silent refresh
    }
  },

  onHide: function () {
    this.stopLiveClock()
  },

  onUnload: function () {
    this.stopLiveClock()
  },

  // ════════════════════════════════════
  // 实时时间戳（防截图核心机制）
  // ════════════════════════════════════
  startLiveClock() {
    this.stopLiveClock()
    this.tickClock()
    this._timer = setInterval(() => {
      this.tickClock()
    }, 1000)
  },

  stopLiveClock() {
    if (this._timer) {
      clearInterval(this._timer)
      this._timer = null
    }
  },

  tickClock() {
    const now = new Date()
    const year = now.getFullYear()
    const month = String(now.getMonth() + 1).padStart(2, '0')
    const day = String(now.getDate()).padStart(2, '0')
    const h = String(now.getHours()).padStart(2, '0')
    const m = String(now.getMinutes()).padStart(2, '0')
    const s = String(now.getSeconds()).padStart(2, '0')
    const liveTime = `${year}/${month}/${day} ${h}:${m}:${s}`
    this.setData({ liveTime, liveActive: true })
  },

  // ════════════════════════════════════
  // 加载订单
  // ════════════════════════════════════
  async loadOrder(orderId, silent) {
    if (!silent) {
      this.setData({ loading: true })
    }

    if (!orderId) {
      this.setData({ loading: false })
      wx.showToast({ title: '订单不存在', icon: 'none' })
      return
    }

    let order = null

    if (this.data.orderType === 'shop_use') {
      try {
        const data = await callCloud(CFN.SHOP_USE, { action: 'detail', orderId })
        if (data && data.order) order = data.order
      } catch (e) {
        console.error('[redeem-code] shop-use error:', e)
      }
    }

    if (!order && this.data.orderType !== 'shop_use') {
      try {
        order = await callCloud(CFN.ORDER_VERIFY, { action: 'orderDetail', orderId })
      } catch (e) {
        console.error('[redeem-code] order-verify error:', e)
      }
    }

    // 回退：未知类型双路径都试
    if (!order && !this.data.orderType) {
      try {
        const data = await callCloud(CFN.SHOP_USE, { action: 'detail', orderId })
        if (data && data.order) {
          order = data.order
          this.setData({ orderType: 'shop_use' })
        }
      } catch (e) {}
    }

    this.setData({ loading: false })

    if (order) {
      // 格式化有效期
      if (order.expires_at) {
        this.setData({ expiresStr: formatDate(order.expires_at, 'date') })
      }

      // 格式化已核销时间
      let verifiedTime = ''
      if (order.status === 'used' && order.used_at) {
        verifiedTime = formatDate(order.used_at, 'full')
      }

      const displayCode = order.verification_code || order.redeem_code || ''
      this.setData({ order, displayCode, verifiedTime })

      // 判断是否停止实时时间戳
      if (order.status !== 'pending' && order.status !== 'confirmed') {
        this.stopLiveClock()
        this.setData({ liveActive: false })
      } else {
        // 确保时钟在运行
        if (!this._timer) this.startLiveClock()
      }

      // 生成二维码（仅有效状态）
      if ((order.status === 'pending' || order.status === 'confirmed') && displayCode) {
        // 延迟绘制，等 canvas 渲染完成
        setTimeout(() => {
          this.generateQRCode(displayCode)
        }, 300)
      }

      // 门店好物待确认 → 轮询
      if (order.type === 'shop_use' && order.status === 'pending_confirmation') {
        this.startPolling()
      }
    } else {
      if (!silent) {
        wx.showToast({ title: '订单不存在', icon: 'none' })
      }
    }
  },

  // 门店好物轮询
  startPolling() {
    this.stopPolling()
    this.setData({
      pollTimer: setInterval(() => {
        if (this._orderId) this.loadOrder(this._orderId, true)
      }, 5000)
    })
  },

  stopPolling() {
    if (this.data.pollTimer) {
      clearInterval(this.data.pollTimer)
      this.setData({ pollTimer: null })
    }
  },

  // QR 码生成
  generateQRCode(code) {
    const query = wx.createSelectorQuery()
    query.select('.qr-canvas').fields({ node: true, size: true }).exec((res) => {
      if (!res[0]) return
      const canvas = res[0].node
      const ctx = canvas.getContext('2d')
      const dpr = wx.getSystemInfoSync().pixelRatio
      const w = res[0].width
      const h = res[0].height
      canvas.width = w * dpr
      canvas.height = h * dpr
      ctx.scale(dpr, dpr)
      drawQRCode(ctx, code, w, h, 4)
    })
  },

  refreshStatus() {
    if (this._orderId) this.loadOrder(this._orderId)
  },

  goBack() {
    wx.switchTab({ url: '/pages/index/index' })
  }
})
