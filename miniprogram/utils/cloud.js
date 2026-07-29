/**
 * 云函数统一调用工具
 * 封装 wx.cloud.callFunction，统一错误处理
 */

// 云函数名常量，避免页面中硬编码字符串
const CFN = {
  LOGIN: 'login',
  USER_INFO: 'user-info',
  REWARDS_LIST: 'rewards-list',
  REWARDS_CREATE: 'rewards-create',
  REWARDS_BATCH_IMPORT: 'rewards-batch-import',
  POINTS_EARN: 'points-earn',
  POINTS_SPEND: 'points-spend',
  ORDER_CREATE: 'order-create',
  ORDER_VERIFY: 'order-verify',
  SHOP_USE: 'shop-use',
  BANNERS_MANAGE: 'banners-manage',
  WXPAY: 'wxpay'
}

const callCloud = async (name, data = {}) => {
  try {
    const res = await wx.cloud.callFunction({
      name,
      data
    })
    console.log(`[callCloud] ${name} 返回:`, JSON.stringify(res.result))
    if (res.result && res.result.code === 0) {
      return res.result.data
    } else {
      const errMsg = (res.result && res.result.msg) || '操作失败'
      wx.showToast({ title: errMsg, icon: 'none' })
      return null
    }
  } catch (err) {
    console.error(`[callCloud] ${name} 调用异常:`, err)
    wx.showToast({ title: '网络异常，请重试', icon: 'none' })
    return null
  }
}

module.exports = { callCloud, CFN }
