// miniprogram/config/partners.js
// 门店好物合作方配置，小程序前端使用
// 与 cloudfunctions/common/partners.js 保持一致

const PARTNERS = {
  chenger: {
    name: '橙二空间',
    icon: '🧥',
    subtitle: '可持续衣帽间 · 循环时尚',
    address: '荟聚LIVAT 橙二空间门店内',
    desc: '二手衣物、配饰、包包，每件都经过清洁整理。到店试穿挑选，积分直接抵扣。',
    heroColor: '#E07B5A'
  },
  tangmeng: {
    name: '中华唐梦',
    icon: '🏮',
    subtitle: '文创好物 · 国风美学',
    address: '中华唐梦门店内',
    desc: '国风文创、手工饰品、艺术周边。支持积分抵扣，把喜欢的文创带回家。',
    heroColor: '#C44536'
  },
  kaola: {
    name: '考拉音乐工作室',
    icon: '🎵',
    subtitle: '音乐好物 · 黑胶与乐器',
    address: '榕城江上图 考拉音乐工作室内',
    desc: '二手乐器、黑胶唱片、音乐周边。到店体验挑选，积分直接抵扣。',
    heroColor: '#5B7F95'
  }
}

module.exports = { PARTNERS }
