/**
 * qrcode.js — 微信小程序 Canvas QR 码生成器
 *
 * 生成 Version 2 (25×25)、纠错级别 M 的二维码
 * 支持字母数字编码，适合 16 位核销码
 */

// ============================================================
//  Galois Field GF(256) — 原始多项式 x^8 + x^4 + x^3 + x^2 + 1
// ============================================================

const EXP_TABLE = new Uint8Array(512)
const LOG_TABLE = new Uint8Array(256)

;(function initGaloisField() {
  let x = 1
  for (let i = 0; i < 255; i++) {
    EXP_TABLE[i] = x
    LOG_TABLE[x] = i
    x <<= 1
    if (x & 0x100) x ^= 0x11D
  }
  // 复制 exp 表到 255-510 范围，方便乘法
  for (let i = 255; i < 512; i++) {
    EXP_TABLE[i] = EXP_TABLE[i - 255]
  }
})()

function gfMul(a, b) {
  if (a === 0 || b === 0) return 0
  return EXP_TABLE[LOG_TABLE[a] + LOG_TABLE[b]]
}

// ============================================================
//  字母数字编码
// ============================================================

const ALPHA_MAP = {}
'0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZ $%*+-./:'.split('').forEach((c, i) => {
  ALPHA_MAP[c] = i
})

function encodeAlphanumeric(text) {
  const bits = []
  // mode indicator: 0010 (alphanumeric)
  bits.push(0, 0, 1, 0)
  // character count: 9 bits for version 2
  const len = text.length
  for (let i = 8; i >= 0; i--) bits.push((len >> i) & 1)

  for (let i = 0; i < len; i += 2) {
    if (i + 1 < len) {
      const v = ALPHA_MAP[text[i]] * 45 + ALPHA_MAP[text[i + 1]]
      for (let j = 10; j >= 0; j--) bits.push((v >> j) & 1)
    } else {
      const v = ALPHA_MAP[text[i]]
      for (let j = 5; j >= 0; j--) bits.push((v >> j) & 1)
    }
  }

  // terminator: 0000 (up to 4 bits, but stop when byte-aligned)
  const termLen = Math.min(4, 8 - (bits.length % 8))
  for (let i = 0; i < termLen; i++) bits.push(0)

  // pad to byte boundary
  while (bits.length % 8 !== 0) bits.push(0)

  // pad bytes: 11101100, 00010001 alternately
  const PAD_BYTES = [0xEC, 0x11]
  const totalBytes = 28 // version 2, error level M: 28 data bytes
  let padIdx = 0
  while (bits.length / 8 < totalBytes) {
    const pb = PAD_BYTES[padIdx % 2]
    for (let j = 7; j >= 0; j--) bits.push((pb >> j) & 1)
    padIdx++
  }

  // convert to bytes
  const bytes = []
  for (let i = 0; i < bits.length; i += 8) {
    let b = 0
    for (let j = 0; j < 8; j++) {
      b = (b << 1) | bits[i + j]
    }
    bytes.push(b)
  }
  return bytes
}

// ============================================================
//  Reed-Solomon 纠错码生成
// ============================================================

// 生成 (x-α^0)(x-α^1)...(x-α^(n-1)) 的多项式系数
function rsGeneratorPoly(n) {
  let poly = [1]
  for (let i = 0; i < n; i++) {
    // multiply by (x - α^i)
    const term = [1, EXP_TABLE[i]]
    const newPoly = new Array(poly.length + 1).fill(0)
    for (let j = 0; j < poly.length; j++) {
      for (let k = 0; k < term.length; k++) {
        newPoly[j + k] ^= gfMul(poly[j], term[k])
      }
    }
    poly = newPoly
  }
  return poly
}

function generateEC(dataBytes, ecCount) {
  const genPoly = rsGeneratorPoly(ecCount)
  // message polynomial = dataBytes padded with ecCount zeros
  const msg = new Array(dataBytes.length + ecCount).fill(0)
  for (let i = 0; i < dataBytes.length; i++) msg[i] = dataBytes[i]

  // polynomial division
  for (let i = 0; i < dataBytes.length; i++) {
    const coef = msg[i]
    if (coef !== 0) {
      for (let j = 0; j < genPoly.length; j++) {
        msg[i + j] ^= gfMul(genPoly[j], coef)
      }
    }
  }

  // remainder = EC codewords
  return msg.slice(dataBytes.length)
}

// ============================================================
//  模块矩阵构建 (Version 2, 25×25)
// ============================================================

const VERSION = 2
const SIZE = 25 // 17 + 4 * VERSION

function buildMatrix(dataBytes, ecBytes) {
  // create empty matrix
  const matrix = []
  for (let r = 0; r < SIZE; r++) {
    matrix[r] = new Array(SIZE).fill(-1)
  }

  // place finder patterns (top-left, top-right, bottom-left)
  placeFinder(matrix, 0, 0)
  placeFinder(matrix, 0, SIZE - 7)
  placeFinder(matrix, SIZE - 7, 0)

  // place separators
  for (let i = 0; i < 8; i++) {
    matrix[7][i] = matrix[i][7] = 0
    matrix[7][SIZE - 1 - i] = matrix[i][SIZE - 8] = 0
    matrix[SIZE - 8][i] = matrix[SIZE - 1 - i][7] = 0
  }

  // place timing patterns
  for (let i = 8; i < SIZE - 8; i++) {
    matrix[6][i] = matrix[i][6] = (i % 2 === 0 ? 1 : 0)
  }

  // place alignment pattern for version 2 (center at (18, 18))
  placeAlignment(matrix, 18, 18)

  // place dark module (version 2: at (4*VERSION+9, 8) = (17, 8))
  matrix[4 * VERSION + 9][8] = 1

  // reserve format info area
  for (let i = 0; i < 9; i++) {
    if (matrix[i][8] === -1) matrix[i][8] = -2
    if (matrix[8][i] === -1) matrix[8][i] = -2
  }
  for (let i = 0; i < 8; i++) {
    if (matrix[SIZE - 1 - i][8] === -1) matrix[SIZE - 1 - i][8] = -2
    if (matrix[8][SIZE - 1 - i] === -1) matrix[8][SIZE - 1 - i] = -2
  }

  // interleave data and EC codewords into a bit stream
  const allBytes = [...dataBytes, ...ecBytes]
  const dataBits = []
  for (const b of allBytes) {
    for (let j = 7; j >= 0; j--) {
      dataBits.push((b >> j) & 1)
    }
  }

  // place data bits in zigzag pattern
  let bitIdx = 0
  let up = true
  for (let col = SIZE - 1; col >= 0; col -= 2) {
    if (col === 6) col = 5 // skip timing pattern column
    const cols = [col, col - 1]
    for (const c of cols) {
      if (c < 0) continue
      for (let r = up ? SIZE - 1 : 0; up ? r >= 0 : r < SIZE; r += up ? -1 : 1) {
        if (matrix[r][c] === -1 && bitIdx < dataBits.length) {
          matrix[r][c] = dataBits[bitIdx++]
        }
      }
    }
    up = !up
  }

  // apply mask and select best
  return applyBestMask(matrix)
}

function placeFinder(matrix, row, col) {
  // 7x7 finder pattern: black frame with white center
  for (let r = 0; r < 7; r++) {
    for (let c = 0; c < 7; c++) {
      const isFrame = (r === 0 || r === 6 || c === 0 || c === 6)
      const isInner = (r >= 2 && r <= 4 && c >= 2 && c <= 4)
      matrix[row + r][col + c] = (isFrame || isInner) ? 1 : 0
    }
  }
}

function placeAlignment(matrix, centerRow, centerCol) {
  // 5x5 alignment pattern
  for (let r = -2; r <= 2; r++) {
    for (let c = -2; c <= 2; c++) {
      const isFrame = (r === -2 || r === 2 || c === -2 || c === 2)
      const isCenter = (r === 0 && c === 0)
      matrix[centerRow + r][centerCol + c] = (isFrame || isCenter) ? 1 : 0
    }
  }
}

// ============================================================
//  掩码模式评估
// ============================================================

const MASK_PATTERNS = [
  (r, c) => ((r + c) % 2 === 0),
  (r) => (r % 2 === 0),
  (c) => (c % 3 === 0),
  (r, c) => ((r + c) % 3 === 0),
  (r, c) => ((Math.floor(r / 2) + Math.floor(c / 3)) % 2 === 0),
  (r, c) => ((r * c) % 2 + (r * c) % 3 === 0),
  (r, c) => (((r * c) % 2 + (r * c) % 3) % 2 === 0),
  (r, c) => (((r + c) % 2 + (r * c) % 3) % 2 === 0)
]

function applyMask(matrix, maskFn) {
  const masked = matrix.map(row => [...row])
  for (let r = 0; r < SIZE; r++) {
    for (let c = 0; c < SIZE; c++) {
      if (masked[r][c] >= 0) {
        masked[r][c] ^= maskFn(r, c) ? 1 : 0
      }
    }
  }
  return masked
}

function evaluateMask(matrix) {
  let penalty = 0

  // 1. consecutive same-color modules in rows
  for (let r = 0; r < SIZE; r++) {
    let count = 0
    let last = -1
    for (let c = 0; c < SIZE; c++) {
      if (matrix[r][c] === last) {
        count++
      } else {
        if (count >= 5) penalty += count - 2
        count = 1
        last = matrix[r][c]
      }
    }
    if (count >= 5) penalty += count - 2
  }

  // 2. consecutive same-color modules in columns
  for (let c = 0; c < SIZE; c++) {
    let count = 0
    let last = -1
    for (let r = 0; r < SIZE; r++) {
      if (matrix[r][c] === last) {
        count++
      } else {
        if (count >= 5) penalty += count - 2
        count = 1
        last = matrix[r][c]
      }
    }
    if (count >= 5) penalty += count - 2
  }

  // 3. 2x2 blocks of same color
  for (let r = 0; r < SIZE - 1; r++) {
    for (let c = 0; c < SIZE - 1; c++) {
      const v = matrix[r][c]
      if (v === matrix[r][c + 1] && v === matrix[r + 1][c] && v === matrix[r + 1][c + 1]) {
        penalty += 3
      }
    }
  }

  // 4. ratio of dark modules
  let darkCount = 0
  for (let r = 0; r < SIZE; r++) {
    for (let c = 0; c < SIZE; c++) {
      if (matrix[r][c] >= 0 && matrix[r][c] > 0) darkCount++
    }
  }
  const ratio = darkCount / (SIZE * SIZE)
  const deviation = Math.abs(ratio * 100 - 50)
  penalty += Math.floor(deviation / 5) * 10

  return penalty
}

function applyBestMask(matrix) {
  let bestMatrix = null
  let bestPenalty = Infinity
  let bestMask = 0

  for (let maskIdx = 0; maskIdx < MASK_PATTERNS.length; maskIdx++) {
    let masked = applyMask(matrix, MASK_PATTERNS[maskIdx])
    masked = applyFormatInfo(masked, maskIdx)
    const penalty = evaluateMask(masked)
    if (penalty < bestPenalty) {
      bestPenalty = penalty
      bestMatrix = masked
      bestMask = maskIdx
    }
  }

  // re-apply format info on the best (in case last one was not best)
  return applyFormatInfo(bestMatrix, bestMask)
}

// ============================================================
//  格式信息 (15 bits: 5 EC + 2 level + 3 mask, masked with 101010000010010)
// ============================================================

// Error correction level M = 00, mask pattern = varies
// Format info = EC(bits 14-10) | Level(bits 9-8) | Mask(bits 7-5) = 00011xxx
// For level M: generator 10100110111

function applyFormatInfo(matrix, maskIdx) {
  // Level M indicator: 00
  const levelBits = 0
  // Format data: level(2) | mask(3) = 5 bits → BCH encode to 15 bits
  const data = (levelBits << 3) | maskIdx
  let encoded = data << 10 // shift left 10 for BCH

  // BCH(15,5) encoding
  const generator = 0b10100110111
  for (let i = 4; i >= 0; i--) {
    if (encoded & (1 << (i + 10))) {
      encoded ^= generator << i
    }
  }
  // encoded = data<<10 | remainder
  encoded = (data << 10) | (encoded & 0x3FF)

  // XOR with mask 101010000010010
  encoded ^= 0x5412

  // Place format info bits
  const result = matrix.map(row => [...row])
  const bits = []
  for (let i = 14; i >= 0; i--) bits.push((encoded >> i) & 1)

  // Top-left format info (around finder)
  // bits 0-5: row 8, col 0-5 (below finder)
  // bits 6-7: row 0-1, col 8 (right of finder)
  // bit 8: row 7, col 8
  // bits 9-14: row 0-5, col 8
  for (let i = 0; i < 6; i++) result[8][i] = bits[i]
  result[8][7] = bits[6]
  result[8][8] = bits[7]
  result[7][8] = bits[8]
  for (let i = 0; i < 6; i++) result[5 - i][8] = bits[9 + i]

  // Dark module at (4*VERSION+9, 8) = (17, 8)
  result[4 * VERSION + 9][8] = 1

  return result
}

// ============================================================
//  公开接口：生成并绘制二维码
// ============================================================

/**
 * 在微信小程序 Canvas 2D 上绘制二维码
 * @param {CanvasRenderingContext2D} ctx - canvas 2d 上下文
 * @param {string} text - 要编码的文字（建议16位以内字母数字）
 * @param {number} canvasW - canvas 逻辑宽度
 * @param {number} canvasH - canvas 逻辑高度
 * @param {number} quietZone - 外围留白模块数，默认 4
 */
function drawQRCode(ctx, text, canvasW, canvasH, quietZone = 4) {
  // 1. 编码数据
  const dataBytes = encodeAlphanumeric(text)

  // 2. 生成纠错码（Version 2, EC level M → 10 EC bytes per block, 1 block）
  const ecBytes = generateEC(dataBytes, 10)

  // 3. 构建模块矩阵
  const matrix = buildMatrix(dataBytes, ecBytes)

  // 4. 绘制
  const totalModules = SIZE + 2 * quietZone
  const moduleSize = Math.min(canvasW, canvasH) / totalModules
  const offsetX = (canvasW - totalModules * moduleSize) / 2
  const offsetY = (canvasH - totalModules * moduleSize) / 2

  // 白底
  ctx.fillStyle = '#FFFFFF'
  ctx.fillRect(0, 0, canvasW, canvasH)

  // 绘制模块
  ctx.fillStyle = '#000000'
  for (let r = 0; r < SIZE; r++) {
    for (let c = 0; c < SIZE; c++) {
      if (matrix[r][c] > 0) {
        const x = offsetX + (c + quietZone) * moduleSize
        const y = offsetY + (r + quietZone) * moduleSize
        ctx.fillRect(Math.round(x), Math.round(y), Math.ceil(moduleSize), Math.ceil(moduleSize))
      }
    }
  }
}

module.exports = { drawQRCode }
