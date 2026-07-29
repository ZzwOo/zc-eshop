// cloudfunctions/common/partners.js
// 门店好物合作方配置，云函数端使用

const PARTNERS = {
  tangmeng: { name: '中华唐梦', location: '文儒坊16号' },
  huiju: { name: '荟聚LIVAT', location: '门店点位' },
  chenger: { name: '橙二空间', location: '华润万象1期' },
  jiangshang: { name: '江上图', location: '江上图店' },
  comfufu: { name: 'COMFUFU', location: '五四路门店' },
  kaola: { name: '考拉音乐', location: '台江区延平路82号' }
}

function getPartner(key) {
  return PARTNERS[key] || null
}

function getPartnerNames() {
  return Object.keys(PARTNERS).map(k => ({
    key: k,
    name: PARTNERS[k].name,
    location: PARTNERS[k].location
  }))
}

module.exports = { PARTNERS, getPartner, getPartnerNames }
