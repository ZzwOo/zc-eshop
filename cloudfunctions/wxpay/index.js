const cloud = require('wx-server-sdk')
const crypto = require('crypto')
const https = require('https')
cloud.init({ env: cloud.DYNAMIC_CURRENT_ENV })
const { getPayConfig, isPayConfigReady } = require('../common/wxpay-config')

const UNIFIED_ORDER_URL = 'https://api.mch.weixin.qq.com/pay/unifiedorder'
const ORDER_QUERY_URL = 'https://api.mch.weixin.qq.com/pay/orderquery'

function signMD5(params, apiKey) {
  const sorted = Object.keys(params).sort()
    .filter(k => params[k] !== undefined && params[k] !== '' && params[k] !== null)
    .map(k => `${k}=${params[k]}`)
    .join('&')
  const str = sorted + '&key=' + apiKey
  return crypto.createHash('md5').update(str, 'utf-8').digest('hex').toUpperCase()
}

function objToXml(obj) {
  return '<xml>' + Object.keys(obj)
    .map(k => `<${k}><![CDATA[${obj[k]}]]></${k}>`)
    .join('') + '</xml>'
}

function xmlToObj(xml) {
  const result = {}
  const regex = /<(\w+)><!\[CDATA\[(.*?)\]\]><\/\1>|<(\w+)>(.*?)<\/\3>/g
  let match
  while ((match = regex.exec(xml)) !== null) {
    if (match[1]) {
      result[match[1].toLowerCase()] = match[2]
    } else if (match[3]) {
      result[match[3].toLowerCase()] = match[4]
    }
  }
  return result
}

function httpsPost(url, xmlData) {
  return new Promise((resolve, reject) => {
    const urlObj = new URL(url)
    const options = {
      hostname: urlObj.hostname,
      path: urlObj.pathname,
      method: 'POST',
      headers: {
        'Content-Type': 'application/xml; charset=utf-8',
        'Content-Length': Buffer.byteLength(xmlData)
      },
      timeout: 15000
    }

    const req = https.request(options, (res) => {
      let data = ''
      res.on('data', (chunk) => { data += chunk })
      res.on('end', () => {
        console.log('[wxpay] HTTPS响应完成, 长度:', data.length)
        resolve(data)
      })
    })

    req.on('timeout', () => {
      console.error('[wxpay] 请求超时')
      req.destroy()
      reject(new Error('请求微信支付接口超时'))
    })

    req.on('error', (e) => {
      console.error('[wxpay] 请求错误:', e.message)
      reject(e)
    })

    req.write(xmlData)
    req.end()
  })
}

exports.main = async (event) => {
  const { action, orderId, amount, description, openid } = event
  const wxContext = cloud.getWXContext()
  const userOpenid = openid || wxContext.OPENID

  const { appid, mchId, apiKey, notifyUrl } = getPayConfig()

  if (!isPayConfigReady()) {
    console.error('[wxpay] 支付配置不完整:', { appid, mchId, hasKey: !!apiKey })
    return { code: -1, msg: '支付配置未初始化' }
  }

  if (action === 'unifiedorder') {
    if (!amount || amount <= 0) return { code: -1, msg: '金额不能为空' }

    const totalFee = Math.round(amount * 100)
    const outTradeNo = orderId || `ZC${Date.now()}${Math.random().toString(36).slice(2, 8)}`
    const nonceStr = Math.random().toString(36).slice(2, 16)

    console.log('[wxpay] 统一下单:', { outTradeNo, totalFee, openid: userOpenid })

    try {
      const params = {
        appid: appid,
        mch_id: mchId,
        nonce_str: nonceStr,
        body: description || '转厝消费',
        out_trade_no: outTradeNo,
        total_fee: String(totalFee),
        spbill_create_ip: '127.0.0.1',
        trade_type: 'JSAPI',
        openid: userOpenid,
        notify_url: notifyUrl
      }

      params.sign = signMD5(params, apiKey)
      const xmlBody = objToXml(params)

      console.log('[wxpay] 发送HTTPS请求...')
      const resBody = await httpsPost(UNIFIED_ORDER_URL, xmlBody)
      const respObj = xmlToObj(resBody)
      console.log('[wxpay] 返回:', JSON.stringify(respObj))

      if (respObj.return_code === 'SUCCESS' && respObj.result_code === 'SUCCESS') {
        const prepayId = respObj.prepay_id
        const timeStamp = String(Math.floor(Date.now() / 1000))
        const payNonceStr = Math.random().toString(36).slice(2, 16)
        const payParams = {
          appId: appid,
          timeStamp,
          nonceStr: payNonceStr,
          package: 'prepay_id=' + prepayId,
          signType: 'MD5'
        }
        payParams.paySign = signMD5(payParams, apiKey)

        console.log('[wxpay] 支付参数生成成功')
        return { code: 0, data: { orderId: outTradeNo, payment: payParams } }
      }

      const errMsg = respObj.return_msg || respObj.err_code_des || resBody.substring(0, 200)
      console.error('[wxpay] 失败:', errMsg)
      return { code: -1, msg: '支付失败: ' + errMsg }
    } catch (e) {
      console.error('[wxpay] 异常:', e.message)
      return { code: -1, msg: '请求异常: ' + (e.message || '').substring(0, 100) }
    }
  }

  if (action === 'orderquery') {
    if (!orderId) return { code: -1, msg: 'orderId不能为空' }

    try {
      const nonceStr = Math.random().toString(36).slice(2, 16)
      const params = {
        appid: appid,
        mch_id: mchId,
        out_trade_no: orderId,
        nonce_str: nonceStr
      }
      params.sign = signMD5(params, apiKey)

      const xmlBody = objToXml(params)
      const resBody = await httpsPost(ORDER_QUERY_URL, xmlBody)
      const respObj = xmlToObj(resBody)
      console.log('[wxpay] 订单查询返回:', JSON.stringify(respObj))

      if (respObj.return_code === 'SUCCESS') {
        return {
          code: 0,
          data: {
            tradeState: respObj.trade_state || '',
            tradeStateDesc: respObj.trade_state_desc || ''
          }
        }
      }
      return { code: -1, msg: respObj.return_msg || '查询失败' }
    } catch (e) {
      return { code: -1, msg: '查询异常: ' + (e.message || '') }
    }
  }

  return { code: -1, msg: '未知操作' }
}
