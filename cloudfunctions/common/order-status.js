// cloudfunctions/common/order-status.js
// 订单状态机与常量定义

const ORDER_STATUS = {
  PENDING: 'pending',
  PENDING_CONFIRMATION: 'pending_confirmation',
  USED: 'used',
  CANCELLED: 'cancelled',
  EXPIRED: 'expired'
}

const ORDER_TYPE = {
  REWARD: 'reward',
  SHOP_USE: 'shop_use'
}

const PAY_TYPE = {
  POINTS: 'points',
  MIXED: 'mixed',
  SHOP_USE: 'shop_use'
}

// 允许的状态流转：key -> [允许的目标状态]
const TRANSITIONS = {
  [ORDER_STATUS.PENDING_CONFIRMATION]: [ORDER_STATUS.PENDING, ORDER_STATUS.CANCELLED],
  [ORDER_STATUS.PENDING]: [ORDER_STATUS.USED, ORDER_STATUS.CANCELLED, ORDER_STATUS.EXPIRED]
}

/**
 * 检查状态流转是否合法
 * @param {string} from
 * @param {string} to
 * @returns {boolean}
 */
function canTransition(from, to) {
  if (!from || !to) return false
  const allowed = TRANSITIONS[from]
  return Array.isArray(allowed) && allowed.includes(to)
}

module.exports = {
  ORDER_STATUS,
  ORDER_TYPE,
  PAY_TYPE,
  TRANSITIONS,
  canTransition
}
