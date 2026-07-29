// cloudfunctions/common/wxpay-config.js
// 微信支付配置读取：优先环境变量，其次 config.json（被 gitignore），最后占位符

const cloud = require('wx-server-sdk')
cloud.init({ env: cloud.DYNAMIC_CURRENT_ENV })

const PLACEHOLDER = 'YOUR_'

function getEnvOrConfig(key, fallback) {
  // 云函数环境变量
  if (process.env[key] && !process.env[key].startsWith(PLACEHOLDER)) {
    return process.env[key]
  }

  // 本地配置文件（部署时不提交，参考 wxpay-secrets.json.example）
  try {
    const cfg = require('./wxpay-secrets.json')
    if (cfg[key] && !cfg[key].startsWith(PLACEHOLDER)) {
      return cfg[key]
    }
  } catch (e) {
    // 无配置文件时忽略
  }

  return fallback
}

/**
 * 获取微信支付配置
 * @returns {object} { appid, mchId, apiKey, notifyUrl }
 */
function getPayConfig() {
  const appid = getEnvOrConfig('WXPAY_APPID', '')
  const mchId = getEnvOrConfig('WXPAY_MCH_ID', '')
  const apiKey = getEnvOrConfig('WXPAY_API_KEY', '')
  // notify_url 通常与 AppID 绑定，也支持配置
  const notifyUrl = getEnvOrConfig(
    'WXPAY_NOTIFY_URL',
    appid ? `https://servicewechat.com/${appid}/pay/callback` : ''
  )

  return { appid, mchId, apiKey, notifyUrl }
}

/**
 * 检查配置是否完整
 * @returns {boolean}
 */
function isPayConfigReady() {
  const { appid, mchId, apiKey } = getPayConfig()
  return !!(appid && mchId && apiKey)
}

module.exports = { getPayConfig, isPayConfigReady }
