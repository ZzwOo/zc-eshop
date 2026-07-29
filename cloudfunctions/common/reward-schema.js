// cloudfunctions/common/reward-schema.js
// rewards 集合字段定义与默认值

const REWARD_CATEGORY = {
  CYCLE_GOODS: 'cycle_goods',
  QUALITY_LIFE: 'quality_life',
  SOCIAL_VITALITY: 'social_vitality',
  MIND_EXPLORE: 'mind_explore'
}

const PRICE_TYPE = {
  FIXED: 'fixed',
  MULTI_PRICE: 'multi_price',
  QUANTITY: 'quantity',
  FLEXIBLE: 'flexible'
}

const REDEEM_TYPE = {
  IN_STORE: 'in_store',
  BRAND_STORE: 'brand_store'
}

const REWARD_STATUS = {
  ACTIVE: 'active',
  INACTIVE: 'inactive'
}

const REWARD_FIELDS = [
  'name',
  'category',
  'image',
  'description',
  'price_type',
  'points_price',
  'cash_price',
  'price_options',
  'price_labels',
  'unit_price',
  'unit_label',
  'min_quantity',
  'flexible_partner',
  'stock',
  'status',
  'redeem_type',
  'brand_info',
  'redeem_notice',
  'valid_until'
]

/**
 * 根据输入数据构建完整的 reward 文档，未提供字段使用默认值
 * @param {object} input
 * @param {boolean} isCreate 是否创建新记录
 * @returns {object}
 */
function buildRewardDoc(input, isCreate = false) {
  const doc = {
    name: input.name || '',
    category: input.category || REWARD_CATEGORY.QUALITY_LIFE,
    image: input.image || '',
    description: input.description || '',
    price_type: input.price_type || PRICE_TYPE.FIXED,
    points_price: input.points_price || 0,
    cash_price: input.cash_price || null,
    price_options: input.price_options || null,
    price_labels: input.price_labels || null,
    unit_price: input.unit_price || null,
    unit_label: input.unit_label || null,
    min_quantity: input.min_quantity || null,
    flexible_partner: input.flexible_partner || '',
    stock: input.stock !== undefined && input.stock !== null ? input.stock : -1,
    status: input.status || REWARD_STATUS.ACTIVE,
    redeem_type: input.redeem_type || REDEEM_TYPE.IN_STORE,
    brand_info: input.brand_info || '',
    redeem_notice: input.redeem_notice || ''
  }

  if (input.valid_until) {
    doc.valid_until = input.valid_until
  }

  return doc
}

module.exports = {
  REWARD_CATEGORY,
  PRICE_TYPE,
  REDEEM_TYPE,
  REWARD_STATUS,
  REWARD_FIELDS,
  buildRewardDoc
}
