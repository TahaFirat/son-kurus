// Five columns, seven rows. Dots and cedillas occupy their own rows outside the cap height.
const letters: Record<string, number[]> = {
  A: [14, 17, 17, 31, 17, 17, 17], B: [30, 17, 17, 30, 17, 17, 30], C: [15, 16, 16, 16, 16, 16, 15],
  D: [30, 17, 17, 17, 17, 17, 30], E: [31, 16, 16, 30, 16, 16, 31], F: [31, 16, 16, 30, 16, 16, 16],
  G: [15, 16, 16, 23, 17, 17, 15], H: [17, 17, 17, 31, 17, 17, 17], I: [14, 4, 4, 4, 4, 4, 14],
  J: [7, 2, 2, 2, 2, 18, 12], K: [17, 18, 20, 24, 20, 18, 17], L: [16, 16, 16, 16, 16, 16, 31],
  M: [17, 27, 21, 21, 17, 17, 17], N: [17, 25, 25, 21, 19, 19, 17], O: [14, 17, 17, 17, 17, 17, 14],
  P: [30, 17, 17, 30, 16, 16, 16], Q: [14, 17, 17, 17, 21, 18, 13], R: [30, 17, 17, 30, 20, 18, 17],
  S: [15, 16, 16, 14, 1, 1, 30], T: [31, 4, 4, 4, 4, 4, 4], U: [17, 17, 17, 17, 17, 17, 14],
  V: [17, 17, 17, 17, 17, 10, 4], W: [17, 17, 17, 21, 21, 27, 17], X: [17, 17, 10, 4, 10, 17, 17],
  Y: [17, 17, 10, 4, 4, 4, 4], Z: [31, 1, 2, 4, 8, 16, 31],
  '0': [14, 17, 19, 21, 25, 17, 14], '1': [4, 12, 4, 4, 4, 4, 14], '2': [14, 17, 1, 6, 8, 16, 31],
  '3': [30, 1, 1, 14, 1, 1, 30], '4': [2, 6, 10, 18, 31, 2, 2], '5': [31, 16, 30, 1, 1, 17, 14],
  '6': [14, 16, 30, 17, 17, 17, 14], '7': [31, 1, 2, 4, 8, 8, 8], '8': [14, 17, 17, 14, 17, 17, 14],
  '9': [14, 17, 17, 15, 1, 1, 14],
  '&': [12, 18, 20, 8, 21, 18, 13], '.': [0, 0, 0, 0, 0, 12, 12], ',': [0, 0, 0, 0, 0, 4, 8],
  ':': [0, 4, 4, 0, 4, 4, 0], '!': [4, 4, 4, 4, 4, 0, 4], '?': [14, 17, 1, 6, 4, 0, 4],
  '-': [0, 0, 0, 14, 0, 0, 0], '+': [0, 4, 4, 31, 4, 4, 0], '%': [25, 26, 2, 4, 8, 11, 19],
  '·': [0, 0, 0, 12, 12, 0, 0], '/': [1, 2, 2, 4, 8, 8, 16], '₺': [8, 8, 30, 8, 30, 9, 14],
  '’': [4, 4, 8, 0, 0, 0, 0], "'": [4, 4, 0, 0, 0, 0, 0]
}

// Kompakt 3×5 piksel mikro font (sokak konuşma balonları ve etkileşim etiketleri için sıfır bulanık piksel yazı!)
const micro: Record<string, number[]> = {
  A: [2, 5, 7, 5, 5], B: [6, 5, 6, 5, 6], C: [3, 4, 4, 4, 3], D: [6, 5, 5, 5, 6],
  E: [7, 4, 6, 4, 7], F: [7, 4, 6, 4, 4], G: [3, 4, 5, 5, 3], H: [5, 5, 7, 5, 5],
  I: [2, 2, 2, 2, 2], J: [1, 1, 1, 5, 2], K: [5, 5, 6, 5, 5], L: [4, 4, 4, 4, 7],
  M: [5, 7, 5, 5, 5], N: [6, 5, 5, 5, 5], O: [2, 5, 5, 5, 2], P: [6, 5, 6, 4, 4],
  Q: [2, 5, 5, 7, 3], R: [6, 5, 6, 5, 5], S: [3, 4, 2, 1, 6], T: [7, 2, 2, 2, 2],
  U: [5, 5, 5, 5, 7], V: [5, 5, 5, 5, 2], W: [5, 5, 5, 7, 5], X: [5, 5, 2, 5, 5],
  Y: [5, 5, 2, 2, 2], Z: [7, 1, 2, 4, 7],
  '0': [7, 5, 5, 5, 7], '1': [2, 6, 2, 2, 7], '2': [7, 1, 7, 4, 7], '3': [7, 1, 7, 1, 7],
  '4': [5, 5, 7, 1, 1], '5': [7, 4, 7, 1, 7], '6': [7, 4, 7, 5, 7], '7': [7, 1, 1, 2, 2],
  '8': [7, 5, 7, 5, 7], '9': [7, 5, 7, 1, 7],
  '!': [2, 2, 2, 0, 2], '?': [6, 1, 2, 0, 2], '.': [0, 0, 0, 0, 2], ',': [0, 0, 0, 2, 4],
  ':': [0, 2, 0, 2, 0], '·': [0, 0, 2, 0, 0], '-': [0, 0, 7, 0, 0], '+': [0, 2, 7, 2, 0],
  '₺': [4, 7, 4, 7, 3], '&': [2, 5, 2, 5, 3], '/': [1, 1, 2, 4, 4], '%': [5, 1, 2, 4, 5],
  '’': [2, 4, 0, 0, 0], "'": [2, 2, 0, 0, 0]
}

const signs = new Map<string, { path: Path2D; width: number }>()

export function streetLettering(ctx: CanvasRenderingContext2D, text: string, x: number, baseline: number, width: number) {
  if (typeof Path2D === 'undefined') {
    ctx.fillText(text, x, baseline, width)
    return
  }
  let sign = signs.get(text)
  if (!sign) {
    const path = new Path2D()
    let pen = 0
    const row = (bits: number, y: number) => {
      for (let i = 0; i < 5; i++) if (bits & (16 >> i)) path.rect(pen + i, y, 1, 1)
    }
    for (const raw of text) {
      const letter = raw.toLocaleUpperCase('tr-TR')
      if (letter === ' ') { pen += 3; continue }
      const glyph = letters[letter === 'İ' ? 'I' : letter.normalize('NFD')[0]] ?? letters[letter]
      if (!glyph) { ctx.fillText(text, x, baseline, width); return }
      if (letter === 'İ') row(4, -2)
      if (letter === 'Ü' || letter === 'Ö') row(10, -2)
      if (letter === 'Ğ') { row(17, -3); row(14, -2) }
      if (letter === 'Ş' || letter === 'Ç') { row(4, 7); row(8, 8) }
      glyph.forEach(row)
      pen += 6
    }
    sign = { path, width: Math.max(1, pen - 1) }
    signs.set(text, sign)
  }
  ctx.save()
  ctx.translate(Math.round(x - sign.width / 2), Math.round(baseline) - 7)
  ctx.fill(sign.path)
  ctx.restore()
}

export function measureMicroText(text: string) {
  let w = 0
  for (const ch of text) {
    w += ch === ' ' ? 3 : ch === '.' || ch === '!' || ch === '·' || ch === ':' || ch === '’' || ch === "'" ? 3 : 4
  }
  return Math.max(1, w - 1)
}

/**
 * %100 keskin piksel ızgaralı 3×5 mikro piksel yazı (konuşma balonları ve [E] GİR etiketleri için).
 * Hiçbir bulanık tarayıcı font yumuşatması kullanmaz; tüm Türkçe karakterleri tam çizer.
 */
export function microPixelText(ctx: CanvasRenderingContext2D, text: string, cx: number, topY: number, color: string) {
  const totalW = measureMicroText(text)
  let pen = Math.round(cx - totalW / 2)
  const y0 = Math.round(topY)
  ctx.fillStyle = color
  for (const raw of text) {
    const ch = raw.toLocaleUpperCase('tr-TR')
    if (ch === ' ') { pen += 3; continue }
    const base = ch === 'İ' ? 'I' : ch === 'I' ? 'I' : ch.normalize('NFD')[0]
    const glyph = micro[base] ?? micro[ch]
    const narrow = ch === '.' || ch === '!' || ch === '·' || ch === ':' || ch === '’' || ch === "'"
    if (!glyph) { pen += 4; continue }
    // Türkçe üst/alt aksan pikselleri
    if (ch === 'İ') ctx.fillRect(pen + 1, y0 - 2, 1, 1)
    if (ch === 'Ü' || ch === 'Ö') { ctx.fillRect(pen, y0 - 2, 1, 1); ctx.fillRect(pen + 2, y0 - 2, 1, 1) }
    if (ch === 'Ğ') ctx.fillRect(pen, y0 - 2, 3, 1)
    if (ch === 'Ş' || ch === 'Ç') ctx.fillRect(pen + 1, y0 + 5, 1, 1)
    for (let r = 0; r < 5; r++) {
      const bits = glyph[r]
      if (bits & 4) ctx.fillRect(pen, y0 + r, 1, 1)
      if (bits & 2) ctx.fillRect(pen + 1, y0 + r, 1, 1)
      if (bits & 1) ctx.fillRect(pen + 2, y0 + r, 1, 1)
    }
    pen += narrow ? 3 : 4
  }
}
