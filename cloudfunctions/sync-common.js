// cloudfunctions/sync-common.js
// 将 cloudfunctions/common/ 下的公共模块同步到每个云函数目录下
// 运行方式：node cloudfunctions/sync-common.js
// 注意：生成的副本已被 .gitignore 忽略，不会提交到 git

const fs = require('fs')
const path = require('path')

const ROOT = __dirname
const COMMON_DIR = path.join(ROOT, 'common')

function getFunctionDirs() {
  return fs.readdirSync(ROOT)
    .filter(name => {
      if (name === 'common') return false
      const fullPath = path.join(ROOT, name)
      if (!fs.statSync(fullPath).isDirectory()) return false
      // 只处理包含 index.js 的云函数目录
      return fs.existsSync(path.join(fullPath, 'index.js'))
    })
    .sort()
}

function copyDir(src, dest) {
  if (!fs.existsSync(dest)) {
    fs.mkdirSync(dest, { recursive: true })
  }

  // 先清理目标目录中旧文件
  for (const item of fs.readdirSync(dest)) {
    const itemPath = path.join(dest, item)
    const stat = fs.statSync(itemPath)
    if (stat.isFile()) {
      fs.unlinkSync(itemPath)
    } else if (stat.isDirectory()) {
      fs.rmSync(itemPath, { recursive: true, force: true })
    }
  }

  // 复制源目录文件
  for (const item of fs.readdirSync(src)) {
    const srcPath = path.join(src, item)
    const destPath = path.join(dest, item)
    const stat = fs.statSync(srcPath)
    if (stat.isFile()) {
      fs.copyFileSync(srcPath, destPath)
    } else if (stat.isDirectory()) {
      copyDir(srcPath, destPath)
    }
  }
}

function main() {
  if (!fs.existsSync(COMMON_DIR)) {
    console.error('common 目录不存在:', COMMON_DIR)
    process.exit(1)
  }

  const functions = getFunctionDirs()
  console.log(`发现 ${functions.length} 个云函数：`)
  console.log(functions.join('\n'))
  console.log('')

  for (const fn of functions) {
    const targetDir = path.join(ROOT, fn, 'common')
    copyDir(COMMON_DIR, targetDir)
    console.log(`✓ 已同步到 ${fn}/common/`)
  }

  console.log('\n同步完成，请在微信开发者工具中重新上传部署云函数。')
}

main()
