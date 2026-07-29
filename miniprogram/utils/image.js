// utils/image.js
// 云存储 fileID → 可被 <image> 渲染的 https 临时 URL
// 统一处理：本地路径 / http(s) / cloud:// fileID

const CACHE = new Map()
const CACHE_TTL = 1000 * 60 * 50 // 50 分钟（微信临时 URL 默认 2 小时，保守一点）

/**
 * 把任意图片字段解析为可直接喂给 <image src> 的 URL
 * @param {string} src  可能是 '' / 本地路径 / http(s) / cloud://fileID
 * @param {string} fallback 兜底图（本地路径）
 * @returns {Promise<string>}
 */
function resolveImage(src, fallback = '/images/default-reward.png') {
  return new Promise((resolve) => {
    if (!src) return resolve(fallback)
    // 本地路径或 http(s) 直接返回
    if (src.startsWith('/') || src.startsWith('http://') || src.startsWith('https://') || src.startsWith('data:')) {
      return resolve(src)
    }
    // cloud:// fileID → 查缓存
    const cached = CACHE.get(src)
    if (cached && Date.now() - cached.ts < CACHE_TTL) {
      return resolve(cached.url)
    }
    // 调用云函数批量转（支持单/多）
    wx.cloud.getTempFileURL({
      fileList: [src],
      success: (res) => {
        const item = res.fileList && res.fileList[0]
        if (item && item.tempFileURL) {
          CACHE.set(src, { url: item.tempFileURL, ts: Date.now() })
          resolve(item.tempFileURL)
        } else {
          console.warn('[image] getTempFileURL 失败:', item)
          resolve(fallback)
        }
      },
      fail: (err) => {
        console.error('[image] getTempFileURL 出错:', err)
        resolve(fallback)
      }
    })
  })
}

/**
 * 批量解析一组 fileID
 * @param {Array<string>} srcs
 * @returns {Promise<string[]>}  按入参顺序返回
 */
function resolveImages(srcs) {
  if (!Array.isArray(srcs) || srcs.length === 0) return Promise.resolve([])
  const fileIds = srcs.filter((s) => s && s.startsWith('cloud://'))
  if (fileIds.length === 0) {
    return Promise.resolve(srcs.map((s) => s || ''))
  }
  return new Promise((resolve) => {
    wx.cloud.getTempFileURL({
      fileList: fileIds,
      success: (res) => {
        const map = {}
        res.fileList.forEach((it) => {
          if (it.fileID && it.tempFileURL) map[it.fileID] = it.tempFileURL
        })
        resolve(srcs.map((s) => (s && s.startsWith('cloud://') ? (map[s] || s) : (s || ''))))
      },
      fail: (err) => {
        console.error('[image] 批量 getTempFileURL 出错:', err)
        resolve(srcs.map((s) => s || ''))
      }
    })
  })
}

/**
 * 清除缓存（图片更新后调用）
 */
function clearImageCache(fileId) {
  if (fileId) CACHE.delete(fileId)
  else CACHE.clear()
}

module.exports = {
  resolveImage,
  resolveImages,
  clearImageCache
}
