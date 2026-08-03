// scripts/generate-admin-password.js
// 生成管理员初始密码的 bcrypt 哈希
// 用法：
//   1. cd scripts && npm install
//   2. node generate-admin-password.js
// 然后手动把输出的 JSON 复制到云数据库 admin_config 集合中

const bcrypt = require('bcryptjs')

const password = process.argv[2] || 'admin123'
const hash = bcrypt.hashSync(password, 10)

const doc = {
  key: 'password',
  password_hash: hash,
  created_at: new Date(),
  updated_at: new Date()
}

console.log('密码明文:', password)
console.log('bcrypt 哈希:', hash)
console.log('')
console.log('请把下面 JSON 添加到云数据库 admin_config 集合：')
console.log(JSON.stringify(doc, null, 2))
