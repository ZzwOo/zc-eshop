// 云函数：admin-api
// 网页端管理后台的 HTTP 代理入口
// 绕过 CloudBase JS SDK 的 CORS 限制，前端直接 fetch 调用此函数

const cloud = require('wx-server-sdk')
cloud.init({ env: cloud.DYNAMIC_CURRENT_ENV })

// 允许访问的网页域名（静态网站托管域名）
// 部署后请根据实际域名修改，或使用 * 允许所有（不推荐生产环境）
const ALLOWED_ORIGIN = 'https://cloud1-d2g0j7edn1cb8083f-1436400836.tcloudbaseapp.com'

// action 到云函数名的映射
const ACTION_MAP = {
  login: 'admin-login',
  logout: 'admin-logout',
  verify: 'admin-verify',
  stats: 'admin-stats',
  export: 'admin-export',
  setPassword: 'admin-set-password',
  rewardsList: 'rewards-list',
  rewardsCreate: 'rewards-create',
  rewardsBatchImport: 'rewards-batch-import',
  bannersManage: 'banners-manage',
  orderVerify: 'order-verify',
  shopUse: 'shop-use',
  pointsEarn: 'points-earn',
  userInfo: 'user-info'
}

exports.main = async (event, context) => {
  const corsHeaders = {
    'Access-Control-Allow-Origin': ALLOWED_ORIGIN,
    'Access-Control-Allow-Methods': 'POST, OPTIONS',
    'Access-Control-Allow-Headers': 'Content-Type, Authorization',
    'Access-Control-Allow-Credentials': 'false'
  }

  // 处理 CORS 预检请求
  if (event.httpMethod === 'OPTIONS' || event.method === 'OPTIONS') {
    return {
      statusCode: 204,
      headers: corsHeaders,
      body: ''
    }
  }

  try {
    let body = {}
    if (event.body) {
      body = typeof event.body === 'string' ? JSON.parse(event.body) : event.body
    }

    const { action, data = {} } = body
    const functionName = ACTION_MAP[action]

    if (!functionName) {
      return {
        statusCode: 400,
        headers: corsHeaders,
        body: JSON.stringify({ code: -1, msg: '未知 action: ' + action })
      }
    }

    console.log('[admin-api] 转发请求:', action, '->', functionName, data)

    const res = await cloud.callFunction({
      name: functionName,
      data
    })

    return {
      statusCode: 200,
      headers: {
        ...corsHeaders,
        'Content-Type': 'application/json'
      },
      body: JSON.stringify(res.result || { code: -1, msg: '无响应' })
    }
  } catch (err) {
    console.error('[admin-api] 错误:', err)
    return {
      statusCode: 500,
      headers: corsHeaders,
      body: JSON.stringify({ code: -1, msg: err.message || '服务器错误' })
    }
  }
}
