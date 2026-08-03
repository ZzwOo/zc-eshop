// web-admin/admin.js
// 转厝积分商城网页端管理后台
// 通过 admin-api HTTP 触发云函数调用后端

// ⚠️ 部署后需要替换为实际的 admin-api HTTP 触发 URL
// 在云开发控制台 → 云函数 → admin-api → 触发方式/HTTP 触发中获取
const API_BASE_URL = 'https://cloud1-d2g0j7edn1cb8083f-1436400836.service.tcloudbase.com/admin-api'

const ACTION = {
  ADMIN_LOGIN: 'login',
  ADMIN_LOGOUT: 'logout',
  ADMIN_VERIFY: 'verify',
  ADMIN_STATS: 'stats',
  ADMIN_EXPORT: 'export',
  ADMIN_SET_PASSWORD: 'setPassword',
  REWARDS_LIST: 'rewardsList',
  REWARDS_CREATE: 'rewardsCreate',
  REWARDS_BATCH_IMPORT: 'rewardsBatchImport',
  BANNERS_MANAGE: 'bannersManage',
  ORDER_VERIFY: 'orderVerify',
  SHOP_USE: 'shopUse',
  POINTS_EARN: 'pointsEarn',
  USER_INFO: 'userInfo'
}

let currentToken = localStorage.getItem('admin_token') || ''

// ===== API 调用 =====

async function callApi(action, data = {}) {
  const res = await fetch(API_BASE_URL, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json'
    },
    body: JSON.stringify({ action, data })
  })

  let result
  try {
    result = await res.json()
  } catch (e) {
    throw new Error('服务器返回格式错误')
  }

  if (!res.ok || result.code !== 0) {
    throw new Error(result.msg || `请求失败 (${res.status})`)
  }

  return result.data
}

// ===== 通用工具 =====

function formatDate(value, type = 'short') {
  if (!value) return '-'
  try {
    const date = new Date(value)
    if (isNaN(date.getTime())) return '-'
    if (type === 'full') {
      return date.toLocaleString('zh-CN')
    }
    return date.toLocaleDateString('zh-CN')
  } catch (e) {
    return '-'
  }
}

function escapeHtml(str) {
  if (!str) return ''
  return String(str)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
}

function showToast(message, type = 'success') {
  const toast = document.createElement('div')
  toast.className = `toast toast-${type}`
  toast.textContent = message
  document.body.appendChild(toast)
  setTimeout(() => {
    toast.remove()
  }, 3000)
}

function showLoading(container) {
  container.innerHTML = '<div class="loading">加载中...</div>'
}

function showEmpty(container, message = '暂无数据') {
  container.innerHTML = `<div class="empty-state">${message}</div>`
}

// ===== 认证模块 =====

async function login(password) {
  const data = await callApi(ACTION.ADMIN_LOGIN, { password })
  currentToken = data.token
  localStorage.setItem('admin_token', currentToken)
  return currentToken
}

async function logout() {
  try {
    await callApi(ACTION.ADMIN_LOGOUT, { adminToken: currentToken })
  } catch (e) {
    console.error('注销失败:', e)
  }
  currentToken = ''
  localStorage.removeItem('admin_token')
  renderLogin()
}

async function verifyToken() {
  if (!currentToken) return false
  try {
    await callApi(ACTION.ADMIN_VERIFY, { adminToken: currentToken })
    return true
  } catch (e) {
    return false
  }
}

// ===== 路由与渲染 =====

let currentView = 'dashboard'

const VIEWS = {
  dashboard: { label: '概览', render: renderDashboard },
  rewards: { label: '权益管理', render: renderRewards },
  banners: { label: 'Banner管理', render: renderBanners },
  orders: { label: '订单核销', render: renderOrders },
  points: { label: '积分管理', render: renderPoints },
  settings: { label: '系统设置', render: renderSettings }
}

function renderLayout() {
  const appEl = document.getElementById('app')
  appEl.innerHTML = `
    <div class="admin-layout">
      <aside class="sidebar">
        <div class="sidebar-header">
          <h2>转厝管理后台</h2>
          <p>Web Admin</p>
        </div>
        <nav class="nav-menu" id="navMenu"></nav>
      </aside>
      <main class="main-content" id="mainContent"></main>
    </div>
  `
  renderNav()
  switchView(currentView)
}

function renderNav() {
  const nav = document.getElementById('navMenu')
  nav.innerHTML = Object.keys(VIEWS).map(key => `
    <div class="nav-item ${key === currentView ? 'active' : ''}" data-view="${key}">
      ${VIEWS[key].label}
    </div>
  `).join('')

  nav.querySelectorAll('.nav-item').forEach(item => {
    item.addEventListener('click', () => {
      currentView = item.dataset.view
      renderNav()
      switchView(currentView)
    })
  })
}

function switchView(view) {
  currentView = view
  const main = document.getElementById('mainContent')
  if (!main) return
  main.innerHTML = ''
  VIEWS[view].render(main)
}

function renderLogin() {
  const appEl = document.getElementById('app')
  appEl.innerHTML = `
    <div class="login-page">
      <div class="login-card">
        <h1>转厝管理后台</h1>
        <p>请输入管理员密码登录</p>
        <div class="form-group">
          <label>密码</label>
          <input type="password" id="loginPassword" placeholder="请输入密码" autofocus>
        </div>
        <button class="btn btn-primary login-btn" id="loginBtn">登录</button>
      </div>
    </div>
  `

  document.getElementById('loginBtn').addEventListener('click', async () => {
    const password = document.getElementById('loginPassword').value.trim()
    if (!password) {
      showToast('请输入密码', 'error')
      return
    }
    try {
      await login(password)
      showToast('登录成功')
      renderLayout()
    } catch (err) {
      showToast(err.message || '登录失败', 'error')
    }
  })

  document.getElementById('loginPassword').addEventListener('keypress', (e) => {
    if (e.key === 'Enter') {
      document.getElementById('loginBtn').click()
    }
  })
}

// ===== 初始化 =====

async function init() {
  if (currentToken) {
    const valid = await verifyToken()
    if (valid) {
      renderLayout()
    } else {
      currentToken = ''
      localStorage.removeItem('admin_token')
      renderLogin()
    }
  } else {
    renderLogin()
  }
}

init()

// ===== 视图：概览 =====

async function renderDashboard(container) {
  container.innerHTML = `
    <div class="page-header">
      <h1>数据概览</h1>
      <div class="filter-bar">
        <select id="statsRange">
          <option value="today">今日</option>
          <option value="week">本周</option>
          <option value="month">本月</option>
        </select>
        <button class="btn btn-secondary btn-sm" id="refreshStats">刷新</button>
      </div>
    </div>
    <div class="stats-grid" id="statsGrid"></div>
  `

  const load = async () => {
    const range = document.getElementById('statsRange').value
    showLoading(document.getElementById('statsGrid'))
    try {
      const data = await callApi(ACTION.ADMIN_STATS, { range, adminToken: currentToken })
      renderStatsGrid(document.getElementById('statsGrid'), data)
    } catch (err) {
      document.getElementById('statsGrid').innerHTML = `<div class="empty-state">加载失败: ${err.message}</div>`
    }
  }

  document.getElementById('statsRange').addEventListener('change', load)
  document.getElementById('refreshStats').addEventListener('click', load)

  await load()
}

function renderStatsGrid(container, data) {
  const rangeText = { today: '今日', week: '本周', month: '本月' }[data.range || 'today']
  container.innerHTML = `
    <div class="stat-card">
      <div class="stat-value">${data.pointsIssued || 0}</div>
      <div class="stat-label">${rangeText}发放积分</div>
    </div>
    <div class="stat-card">
      <div class="stat-value">${data.ordersCreated || 0}</div>
      <div class="stat-label">${rangeText}创建订单</div>
    </div>
    <div class="stat-card">
      <div class="stat-value">${data.ordersVerified || 0}</div>
      <div class="stat-label">${rangeText}已核销</div>
    </div>
    <div class="stat-card">
      <div class="stat-value">${data.totalUsers || 0}</div>
      <div class="stat-label">总用户数</div>
    </div>
    <div class="stat-card">
      <div class="stat-value">${data.totalRewards || 0}</div>
      <div class="stat-label">权益总数</div>
    </div>
    <div class="stat-card">
      <div class="stat-value">${data.totalOrders || 0}</div>
      <div class="stat-label">订单总数</div>
    </div>
    <div class="stat-card">
      <div class="stat-value">${data.totalPointsBalance || 0}</div>
      <div class="stat-label">用户积分余额总和</div>
    </div>
  `
}

// ===== 视图：权益管理 =====

const CATEGORIES = {
  cycle_goods: '循环好物',
  quality_life: '品质生活',
  social_vitality: '社交活力',
  mind_explore: '身心探索'
}

const REDEEM_TYPES = {
  in_store: '到转厝门店核销',
  brand_store: '到品牌门店使用'
}

async function renderRewards(container) {
  container.innerHTML = `
    <div class="page-header">
      <h1>权益管理</h1>
      <button class="btn btn-primary btn-sm" id="addRewardBtn">新增权益</button>
    </div>
    <div id="rewardsContent"></div>
  `

  document.getElementById('addRewardBtn').addEventListener('click', () => openRewardModal())
  await loadRewardsList(document.getElementById('rewardsContent'))
}

async function loadRewardsList(container) {
  showLoading(container)
  try {
    const data = await callApi(ACTION.REWARDS_LIST, { admin: true, pageSize: 100, adminToken: currentToken })
    const list = data.list || []
    if (list.length === 0) {
      showEmpty(container, '暂无权益，点击右上角新增')
      return
    }

    container.innerHTML = `
      <table class="table">
        <thead>
          <tr>
            <th>名称</th>
            <th>分类</th>
            <th>积分</th>
            <th>现金</th>
            <th>库存</th>
            <th>状态</th>
            <th>操作</th>
          </tr>
        </thead>
        <tbody>
          ${list.map(r => `
            <tr>
              <td>${escapeHtml(r.name)}</td>
              <td>${CATEGORIES[r.category] || r.category}</td>
              <td>${r.points_price || 0}</td>
              <td>${r.cash_price ? (r.cash_price / 100).toFixed(2) : '-'}</td>
              <td>${r.stock === -1 ? '无限' : r.stock}</td>
              <td><span class="badge ${r.status === 'active' ? 'badge-success' : 'badge-secondary'}">${r.status === 'active' ? '上架' : '下架'}</span></td>
              <td>
                <button class="btn btn-sm btn-secondary" data-action="edit" data-id="${r._id}">编辑</button>
                <button class="btn btn-sm ${r.status === 'active' ? 'btn-secondary' : 'btn-primary'}" data-action="toggle" data-id="${r._id}">${r.status === 'active' ? '下架' : '上架'}</button>
                <button class="btn btn-sm btn-danger" data-action="delete" data-id="${r._id}" data-name="${escapeHtml(r.name)}">删除</button>
              </td>
            </tr>
          `).join('')}
        </tbody>
      </table>
    `

    container.querySelectorAll('button[data-action]').forEach(btn => {
      btn.addEventListener('click', async (e) => {
        const action = e.target.dataset.action
        const id = e.target.dataset.id
        if (action === 'edit') {
          const data = await callApi(ACTION.REWARDS_LIST, { action: 'detail', id, admin: true, adminToken: currentToken })
          openRewardModal(data)
        } else if (action === 'toggle') {
          await callApi(ACTION.REWARDS_CREATE, { action: 'toggle', rewardId: id, adminToken: currentToken })
          showToast('状态已更新')
          await loadRewardsList(container)
        } else if (action === 'delete') {
          const name = e.target.dataset.name
          if (!confirm(`确定删除「${name}」？`)) return
          await callApi(ACTION.REWARDS_CREATE, { action: 'delete', rewardId: id, adminToken: currentToken })
          showToast('删除成功')
          await loadRewardsList(container)
        }
      })
    })
  } catch (err) {
    container.innerHTML = `<div class="empty-state">加载失败: ${err.message}</div>`
  }
}

function openRewardModal(reward = null) {
  const isEdit = !!reward
  const modal = document.createElement('div')
  modal.className = 'modal-overlay'
  modal.innerHTML = `
    <div class="modal">
      <div class="modal-header">
        <h3>${isEdit ? '编辑权益' : '新增权益'}</h3>
        <button class="modal-close" id="modalClose">&times;</button>
      </div>
      <div class="modal-body">
        <div class="form-group">
          <label>名称</label>
          <input type="text" id="rName" value="${escapeHtml(reward ? reward.name : '')}">
        </div>
        <div class="form-group">
          <label>分类</label>
          <select id="rCategory">
            ${Object.keys(CATEGORIES).map(k => `
              <option value="${k}" ${reward && reward.category === k ? 'selected' : ''}>${CATEGORIES[k]}</option>
            `).join('')}
          </select>
        </div>
        <div class="form-group">
          <label>图片 fileID</label>
          <input type="text" id="rImage" value="${escapeHtml(reward ? reward.image : '')}" placeholder="cloud://...">
        </div>
        <div class="form-group">
          <label>积分价格</label>
          <input type="number" id="rPoints" value="${reward ? reward.points_price || '' : ''}">
        </div>
        <div class="form-group">
          <label>现金价格（元）</label>
          <input type="number" step="0.01" id="rCash" value="${reward && reward.cash_price ? (reward.cash_price / 100).toFixed(2) : ''}">
        </div>
        <div class="form-group">
          <label>库存</label>
          <input type="number" id="rStock" value="${reward ? (reward.stock === -1 ? '-1' : reward.stock) : '-1'}" placeholder="-1 表示无限">
        </div>
        <div class="form-group">
          <label>核销方式</label>
          <select id="rRedeemType">
            ${Object.keys(REDEEM_TYPES).map(k => `
              <option value="${k}" ${reward && reward.redeem_type === k ? 'selected' : ''}>${REDEEM_TYPES[k]}</option>
            `).join('')}
          </select>
        </div>
        <div class="form-group">
          <label>品牌信息</label>
          <input type="text" id="rBrandInfo" value="${escapeHtml(reward ? reward.brand_info || '' : '')}">
        </div>
        <div class="form-group">
          <label>描述</label>
          <textarea id="rDescription" rows="3">${escapeHtml(reward ? reward.description || '' : '')}</textarea>
        </div>
      </div>
      <div class="modal-footer">
        <button class="btn btn-secondary" id="modalCancel">取消</button>
        <button class="btn btn-primary" id="modalSave">保存</button>
      </div>
    </div>
  `
  document.body.appendChild(modal)

  const close = () => modal.remove()
  document.getElementById('modalClose').addEventListener('click', close)
  document.getElementById('modalCancel').addEventListener('click', close)

  document.getElementById('modalSave').addEventListener('click', async () => {
    const params = {
      action: isEdit ? 'update' : 'create',
      adminToken: currentToken,
      name: document.getElementById('rName').value.trim(),
      category: document.getElementById('rCategory').value,
      image: document.getElementById('rImage').value.trim(),
      pointsPrice: Number(document.getElementById('rPoints').value),
      cashPrice: document.getElementById('rCash').value ? Math.round(Number(document.getElementById('rCash').value) * 100) : null,
      stock: Number(document.getElementById('rStock').value),
      redeemType: document.getElementById('rRedeemType').value,
      brandInfo: document.getElementById('rBrandInfo').value.trim(),
      description: document.getElementById('rDescription').value.trim()
    }

    if (!params.name || !params.pointsPrice) {
      showToast('请填写名称和积分价格', 'error')
      return
    }

    if (isEdit) {
      params.rewardId = reward._id
    }

    try {
      await callApi(ACTION.REWARDS_CREATE, params)
      showToast('保存成功')
      close()
      await switchView('rewards')
    } catch (err) {
      showToast(err.message, 'error')
    }
  })
}

// ===== 视图：Banner管理 =====

async function renderBanners(container) {
  container.innerHTML = `
    <div class="page-header">
      <h1>Banner 管理</h1>
      <button class="btn btn-primary btn-sm" id="addBannerBtn">新增 Banner</button>
    </div>
    <div id="bannersContent"></div>
  `

  document.getElementById('addBannerBtn').addEventListener('click', () => openBannerModal())
  await loadBannersList(document.getElementById('bannersContent'))
}

async function loadBannersList(container) {
  showLoading(container)
  try {
    const data = await callApi(ACTION.BANNERS_MANAGE, { action: 'admin_list', adminToken: currentToken })
    const list = data.list || []
    if (list.length === 0) {
      showEmpty(container, '暂无 Banner')
      return
    }

    container.innerHTML = `
      <table class="table">
        <thead>
          <tr>
            <th>标题</th>
            <th>副标题</th>
            <th>链接</th>
            <th>排序</th>
            <th>状态</th>
            <th>操作</th>
          </tr>
        </thead>
        <tbody>
          ${list.map(b => `
            <tr>
              <td>${escapeHtml(b.title)}</td>
              <td>${escapeHtml(b.subtitle || '')}</td>
              <td>${escapeHtml(b.link || '')}</td>
              <td>${b.sort || 0}</td>
              <td><span class="badge ${b.status === 'active' ? 'badge-success' : 'badge-secondary'}">${b.status === 'active' ? '上架' : '下架'}</span></td>
              <td>
                <button class="btn btn-sm btn-secondary" data-action="edit" data-id="${b._id}">编辑</button>
                <button class="btn btn-sm ${b.status === 'active' ? 'btn-secondary' : 'btn-primary'}" data-action="toggle" data-id="${b._id}">${b.status === 'active' ? '下架' : '上架'}</button>
                <button class="btn btn-sm btn-danger" data-action="delete" data-id="${b._id}" data-title="${escapeHtml(b.title)}">删除</button>
              </td>
            </tr>
          `).join('')}
        </tbody>
      </table>
    `

    container.querySelectorAll('button[data-action]').forEach(btn => {
      btn.addEventListener('click', async (e) => {
        const action = e.target.dataset.action
        const id = e.target.dataset.id
        if (action === 'edit') {
          const data = await callApi(ACTION.BANNERS_MANAGE, { action: 'admin_list', adminToken: currentToken })
          const banner = data.list.find(b => b._id === id)
          openBannerModal(banner)
        } else if (action === 'toggle') {
          await callApi(ACTION.BANNERS_MANAGE, { action: 'toggle', id, adminToken: currentToken })
          showToast('状态已更新')
          await loadBannersList(container)
        } else if (action === 'delete') {
          const title = e.target.dataset.title
          if (!confirm(`确定删除「${title}」？`)) return
          await callApi(ACTION.BANNERS_MANAGE, { action: 'delete', id, adminToken: currentToken })
          showToast('删除成功')
          await loadBannersList(container)
        }
      })
    })
  } catch (err) {
    container.innerHTML = `<div class="empty-state">加载失败: ${err.message}</div>`
  }
}

function openBannerModal(banner = null) {
  const isEdit = !!banner
  const modal = document.createElement('div')
  modal.className = 'modal-overlay'
  modal.innerHTML = `
    <div class="modal">
      <div class="modal-header">
        <h3>${isEdit ? '编辑 Banner' : '新增 Banner'}</h3>
        <button class="modal-close" id="modalClose">&times;</button>
      </div>
      <div class="modal-body">
        <div class="form-group">
          <label>标题</label>
          <input type="text" id="bTitle" value="${escapeHtml(banner ? banner.title : '')}">
        </div>
        <div class="form-group">
          <label>副标题</label>
          <input type="text" id="bSubtitle" value="${escapeHtml(banner ? banner.subtitle || '' : '')}">
        </div>
        <div class="form-group">
          <label>图片 fileID</label>
          <input type="text" id="bImage" value="${escapeHtml(banner ? banner.image || '' : '')}" placeholder="cloud://...">
        </div>
        <div class="form-group">
          <label>链接</label>
          <input type="text" id="bLink" value="${escapeHtml(banner ? banner.link || '' : '')}">
        </div>
        <div class="form-group">
          <label>排序</label>
          <input type="number" id="bSort" value="${banner ? banner.sort || 0 : 0}">
        </div>
      </div>
      <div class="modal-footer">
        <button class="btn btn-secondary" id="modalCancel">取消</button>
        <button class="btn btn-primary" id="modalSave">保存</button>
      </div>
    </div>
  `
  document.body.appendChild(modal)

  const close = () => modal.remove()
  document.getElementById('modalClose').addEventListener('click', close)
  document.getElementById('modalCancel').addEventListener('click', close)

  document.getElementById('modalSave').addEventListener('click', async () => {
    const params = {
      action: isEdit ? 'update' : 'create',
      adminToken: currentToken,
      title: document.getElementById('bTitle').value.trim(),
      subtitle: document.getElementById('bSubtitle').value.trim(),
      image: document.getElementById('bImage').value.trim(),
      link: document.getElementById('bLink').value.trim(),
      sort: Number(document.getElementById('bSort').value) || 0
    }

    if (!params.title || !params.image) {
      showToast('请填写标题和图片', 'error')
      return
    }

    if (isEdit) {
      params.id = banner._id
    }

    try {
      await callApi(ACTION.BANNERS_MANAGE, params)
      showToast('保存成功')
      close()
      await switchView('banners')
    } catch (err) {
      showToast(err.message, 'error')
    }
  })
}

// ===== 视图：订单核销 =====

const ORDER_STATUS_LABELS = {
  pending: '待使用',
  pending_confirmation: '待确认',
  used: '已使用',
  expired: '已过期',
  cancelled: '已取消'
}

async function renderOrders(container) {
  container.innerHTML = `
    <div class="page-header">
      <h1>订单管理</h1>
      <div class="filter-bar">
        <input type="text" id="verifyCodeInput" placeholder="输入兑换码核销" maxlength="16">
        <button class="btn btn-primary btn-sm" id="verifyCodeBtn">核销</button>
      </div>
    </div>
    <div class="card">
      <h3>待核销订单</h3>
      <div id="pendingOrders"></div>
    </div>
    <div class="card">
      <h3>已核销订单</h3>
      <div id="verifiedOrders"></div>
    </div>
  `

  document.getElementById('verifyCodeBtn').addEventListener('click', () => verifyByCode())
  document.getElementById('verifyCodeInput').addEventListener('keypress', (e) => {
    if (e.key === 'Enter') verifyByCode()
  })

  await loadOrdersList(document.getElementById('pendingOrders'), 'listPending')
  await loadOrdersList(document.getElementById('verifiedOrders'), 'listVerified')
}

async function loadOrdersList(container, action) {
  showLoading(container)
  try {
    const data = await callApi(ACTION.ORDER_VERIFY, { action, adminToken: currentToken })
    const list = data.list || []
    if (list.length === 0) {
      showEmpty(container, action === 'listPending' ? '暂无待核销订单' : '暂无已核销订单')
      return
    }

    container.innerHTML = `
      <table class="table">
        <thead>
          <tr>
            <th>订单ID</th>
            <th>权益/门店</th>
            <th>用户</th>
            <th>积分</th>
            <th>状态</th>
            <th>兑换码</th>
            <th>创建时间</th>
            <th>操作</th>
          </tr>
        </thead>
        <tbody>
          ${list.map(o => `
            <tr>
              <td>${o._id}</td>
              <td>${escapeHtml(o.reward_name || (o.partner_info && o.partner_info.name) || '门店好物')}</td>
              <td>${escapeHtml(o.openid || o.user_id || '').substring(0, 12)}...</td>
              <td>${o.points_amount || o.points_deduction || 0}</td>
              <td><span class="badge ${getOrderStatusBadge(o.status)}">${ORDER_STATUS_LABELS[o.status] || o.status}</span></td>
              <td>${escapeHtml(o.redeem_code || o.verification_code || '')}</td>
              <td>${formatDate(o.created_at)}</td>
              <td>
                ${action === 'listPending' ? `
                  <button class="btn btn-sm btn-primary" data-action="verify" data-id="${o._id}">核销</button>
                  <button class="btn btn-sm btn-danger" data-action="refund" data-id="${o._id}">退款</button>
                ` : '<span>-</span>'}
              </td>
            </tr>
          `).join('')}
        </tbody>
      </table>
    `

    container.querySelectorAll('button[data-action]').forEach(btn => {
      btn.addEventListener('click', async (e) => {
        const actionType = e.target.dataset.action
        const id = e.target.dataset.id
        if (actionType === 'verify') {
          if (!confirm('确认核销该订单？')) return
          try {
            await callApi(ACTION.ORDER_VERIFY, { action: 'verifyById', orderId: id, adminToken: currentToken })
            showToast('核销成功')
            await renderOrders(document.getElementById('mainContent'))
          } catch (err) {
            showToast(err.message, 'error')
          }
        } else if (actionType === 'refund') {
          if (!confirm('确认退回该订单积分？')) return
          try {
            await callApi(ACTION.ORDER_VERIFY, { action: 'refund', orderId: id, adminToken: currentToken })
            showToast('退款成功')
            await renderOrders(document.getElementById('mainContent'))
          } catch (err) {
            showToast(err.message, 'error')
          }
        }
      })
    })
  } catch (err) {
    container.innerHTML = `<div class="empty-state">加载失败: ${err.message}</div>`
  }
}

function getOrderStatusBadge(status) {
  if (status === 'pending') return 'badge-warning'
  if (status === 'used') return 'badge-success'
  if (status === 'expired') return 'badge-secondary'
  if (status === 'cancelled') return 'badge-danger'
  return 'badge-secondary'
}

async function verifyByCode() {
  const input = document.getElementById('verifyCodeInput')
  const code = input.value.trim().toUpperCase()
  if (!code) return

  try {
    await callApi(ACTION.ORDER_VERIFY, { action: 'verifyByCode', redeemCode: code, adminToken: currentToken })
    showToast('核销成功')
    input.value = ''
    await renderOrders(document.getElementById('mainContent'))
  } catch (err) {
    showToast(err.message, 'error')
  }
}

// ===== 视图：积分管理 =====

async function renderPoints(container) {
  container.innerHTML = `
    <div class="page-header">
      <h1>积分管理</h1>
    </div>
    <div class="card">
      <h3>发放 / 撤回积分</h3>
      <div class="filter-bar">
        <input type="text" id="pPhone" placeholder="用户手机号" maxlength="11">
        <input type="number" id="pAmount" placeholder="积分数量">
        <input type="text" id="pNote" placeholder="备注">
        <button class="btn btn-primary btn-sm" id="pIssueBtn">发放</button>
        <button class="btn btn-danger btn-sm" id="pRevokeBtn">撤回</button>
      </div>
    </div>
    <div class="card">
      <h3>最近发放记录</h3>
      <div id="pointsRecords"></div>
    </div>
  `

  document.getElementById('pIssueBtn').addEventListener('click', () => handlePoints('issue'))
  document.getElementById('pRevokeBtn').addEventListener('click', () => handlePoints('revoke'))

  await loadPointsRecords(document.getElementById('pointsRecords'))
}

async function handlePoints(type) {
  const phone = document.getElementById('pPhone').value.trim()
  const amount = Number(document.getElementById('pAmount').value)
  const note = document.getElementById('pNote').value.trim()

  if (!amount || amount <= 0) {
    showToast('请输入有效的积分数量', 'error')
    return
  }

  if (!phone) {
    showToast('请输入用户手机号', 'error')
    return
  }

  try {
    if (type === 'issue') {
      await callApi(ACTION.POINTS_EARN, { phone, amount, note: note || '网页端发放', adminToken: currentToken })
      showToast('积分发放成功')
    } else {
      await callApi(ACTION.POINTS_EARN, { action: 'revoke', phone, amount, note: note || '网页端撤回', adminToken: currentToken })
      showToast('积分撤回成功')
    }
    document.getElementById('pAmount').value = ''
    document.getElementById('pNote').value = ''
    await loadPointsRecords(document.getElementById('pointsRecords'))
  } catch (err) {
    showToast(err.message, 'error')
  }
}

async function loadPointsRecords(container) {
  showLoading(container)
  try {
    const data = await callApi(ACTION.POINTS_EARN, { action: 'recent', adminToken: currentToken })
    const records = data || []
    if (records.length === 0) {
      showEmpty(container, '暂无记录')
      return
    }

    container.innerHTML = `
      <table class="table">
        <thead>
          <tr>
            <th>用户</th>
            <th>类型</th>
            <th>积分</th>
            <th>余额</th>
            <th>备注</th>
            <th>操作者</th>
            <th>时间</th>
          </tr>
        </thead>
        <tbody>
          ${records.map(r => `
            <tr>
              <td>${escapeHtml(r.phone || r.openid || '').substring(0, 20)}</td>
              <td><span class="badge ${r.type === 'earn' ? 'badge-success' : r.type === 'spend' ? 'badge-danger' : 'badge-secondary'}">${r.type}</span></td>
              <td>${r.amount || 0}</td>
              <td>${r.balance_after || 0}</td>
              <td>${escapeHtml(r.note || '')}</td>
              <td>${escapeHtml(r.operator || '').substring(0, 12)}</td>
              <td>${formatDate(r.created_at, 'full')}</td>
            </tr>
          `).join('')}
        </tbody>
      </table>
    `
  } catch (err) {
    container.innerHTML = `<div class="empty-state">加载失败: ${err.message}</div>`
  }
}

// ===== 视图：系统设置 =====

async function renderSettings(container) {
  container.innerHTML = `
    <div class="page-header">
      <h1>系统设置</h1>
    </div>

    <div class="card">
      <h3>修改管理员密码</h3>
      <div class="form-group">
        <label>旧密码</label>
        <input type="password" id="oldPassword">
      </div>
      <div class="form-group">
        <label>新密码</label>
        <input type="password" id="newPassword">
      </div>
      <div class="form-group">
        <label>确认新密码</label>
        <input type="password" id="confirmPassword">
      </div>
      <button class="btn btn-primary" id="changePasswordBtn">修改密码</button>
    </div>

    <div class="card">
      <h3>数据导出</h3>
      <div class="filter-bar">
        <select id="exportType">
          <option value="orders">订单记录</option>
          <option value="points">积分记录</option>
        </select>
        <button class="btn btn-secondary" id="exportBtn">导出 CSV</button>
      </div>
    </div>

    <div class="card">
      <h3>账号</h3>
      <button class="btn btn-danger" id="logoutBtn">退出登录</button>
    </div>
  `

  document.getElementById('changePasswordBtn').addEventListener('click', changePassword)
  document.getElementById('exportBtn').addEventListener('click', exportData)
  document.getElementById('logoutBtn').addEventListener('click', logout)
}

async function changePassword() {
  const oldPassword = document.getElementById('oldPassword').value
  const newPassword = document.getElementById('newPassword').value
  const confirmPassword = document.getElementById('confirmPassword').value

  if (!oldPassword || !newPassword) {
    showToast('请填写旧密码和新密码', 'error')
    return
  }

  if (newPassword !== confirmPassword) {
    showToast('两次输入的新密码不一致', 'error')
    return
  }

  if (newPassword.length < 6) {
    showToast('新密码长度不能少于6位', 'error')
    return
  }

  try {
    await callApi(ACTION.ADMIN_SET_PASSWORD, { oldPassword, newPassword, adminToken: currentToken })
    showToast('密码修改成功，请重新登录')
    logout()
  } catch (err) {
    showToast(err.message, 'error')
  }
}

async function exportData() {
  const type = document.getElementById('exportType').value
  try {
    const data = await callApi(ACTION.ADMIN_EXPORT, { type, limit: 500, adminToken: currentToken })
    const rows = data.rows || []
    if (rows.length === 0) {
      showToast('没有数据可导出', 'error')
      return
    }

    const headers = Object.keys(rows[0])
    const csv = [
      headers.join(','),
      ...rows.map(row => headers.map(h => {
        const value = row[h] === undefined || row[h] === null ? '' : String(row[h])
        return `"${value.replace(/"/g, '""')}"`
      }).join(','))
    ].join('\n')

    const blob = new Blob(['\uFEFF' + csv], { type: 'text/csv;charset=utf-8;' })
    const link = document.createElement('a')
    link.href = URL.createObjectURL(blob)
    link.download = `${type}_export_${new Date().toISOString().slice(0,10)}.csv`
    document.body.appendChild(link)
    link.click()
    document.body.removeChild(link)

    showToast(`已导出 ${rows.length} 条记录`)
  } catch (err) {
    showToast(err.message, 'error')
  }
}
