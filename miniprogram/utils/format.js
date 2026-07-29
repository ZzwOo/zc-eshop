/**
 * 格式化工具
 */

/**
 * 格式化积分数（1积分=1元）
 * @param {number} points
 * @returns {string}
 */
const formatPoints = (points) => {
  return points.toLocaleString()
}

/**
 * 格式化金额（分→元）
 * @param {number} fen
 * @returns {string}
 */
const formatCash = (fen) => {
  return (fen / 100).toFixed(2)
}

/**
 * 格式化日期
 * @param {Date|string|number} date
 * @param {string} format 'full' | 'date' | 'short'
 * @returns {string}
 */
const formatDate = (date, format = 'full') => {
  const d = new Date(date)
  const y = d.getFullYear()
  const m = String(d.getMonth() + 1).padStart(2, '0')
  const day = String(d.getDate()).padStart(2, '0')
  const h = String(d.getHours()).padStart(2, '0')
  const min = String(d.getMinutes()).padStart(2, '0')

  if (format === 'date') return `${y}-${m}-${day}`
  if (format === 'short') return `${m}-${day} ${h}:${min}`
  return `${y}-${m}-${day} ${h}:${min}`
}

/**
 * 生成6位随机兑换码
 * @returns {string}
 */
const generateRedeemCode = () => {
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'
  let code = ''
  for (let i = 0; i < 6; i++) {
    code += chars.charAt(Math.floor(Math.random() * chars.length))
  }
  return code
}

/**
 * 计算有效期剩余天数
 * @param {string|number} validUntil
 * @returns {number} -1 表示已过期
 */
const daysRemaining = (validUntil) => {
  if (!validUntil) return 999
  const now = new Date()
  const end = new Date(validUntil)
  const diff = end - now
  if (diff < 0) return -1
  return Math.ceil(diff / (1000 * 60 * 60 * 24))
}

module.exports = {
  formatPoints,
  formatCash,
  formatDate,
  generateRedeemCode,
  daysRemaining
}
