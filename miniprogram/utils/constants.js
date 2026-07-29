/**
 * 常量定义
 */

// 权益分类（与PDF一致，共4类）
const CATEGORIES = {
  cycle_goods: {
    label: '循环好物',
    tagClass: 'tag-cycle',
    icon: 'recycle'
  },
  quality_life: {
    label: '品质生活',
    tagClass: 'tag-quality',
    icon: 'shop'
  },
  social_vitality: {
    label: '社交活力',
    tagClass: 'tag-social',
    icon: 'star'
  },
  mind_explore: {
    label: '身心探索',
    tagClass: 'tag-mind',
    icon: 'heart'
  }
}

// 订单状态
const ORDER_STATUS = {
  pending: { label: '待使用', color: '#D4A843' },
  pending_confirmation: { label: '待确认', color: '#D4A843' },
  used: { label: '已使用', color: '#2C7A5B' },
  expired: { label: '已过期', color: '#999999' },
  cancelled: { label: '已取消', color: '#E24B4A' }
}

// 核销方式
const REDEEM_TYPE = {
  in_store: '到转厝门店核销',
  brand_store: '到品牌门店使用'
}

// 积分流水类型
const POINTS_TYPE = {
  earn: { label: '获取', prefix: '+', color: '#2C7A5B' },
  spend: { label: '消费', prefix: '-', color: '#E24B4A' },
  adjust: { label: '调整', prefix: '', color: '#999999' }
}

// 管理员 openid（部署后应从云数据库读取，这里是初始值）
const ADMIN_OPENIDS = [
  // 'oXXXX_huijing_openid'  // 惠靖
]

module.exports = {
  CATEGORIES,
  ORDER_STATUS,
  REDEEM_TYPE,
  POINTS_TYPE,
  ADMIN_OPENIDS
}
