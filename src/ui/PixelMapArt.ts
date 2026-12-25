import { BLOCK_COUNT, isStop, type GameEngine } from '../core/GameEngine.js'

const INK = '#0a0d16'
const r = (x: number, y: number, w: number, h: number, f: string, o?: number) =>
  `<rect x="${Math.round(x)}" y="${Math.round(y)}" width="${Math.round(w)}" height="${Math.round(h)}" fill="${f}"${o !== undefined ? ` opacity="${o}"` : ''}/>`

function moonDisk(cx: number, cy: number, rad: number, night: boolean) {
  let s = ''
  const col = night ? '#d5e2f2' : '#f5dea6'
  const hi = night ? '#edf5ff' : '#fff4d4'
  const shade = night ? '#a8b9d1' : '#e0b872'
  // Yumuşak küçük atmosferik hale (abartısız)
  s += r(cx - rad - 3, cy - rad - 2, (rad + 3) * 2, (rad + 2) * 2, night ? '#8fb2de' : '#ebb063', 0.10)
  for (let dy = -rad; dy <= rad; dy++) {
    const span = Math.round(Math.sqrt(Math.max(0, rad * rad - dy * dy)))
    if (span <= 0) continue
    s += r(cx - span, cy + dy, span * 2, 1, col)
    s += r(cx - span, cy + dy, Math.max(1, Math.round(span * 0.85)), 1, hi)
  }
  if (night && rad >= 4) {
    s += r(cx - 2, cy - 2, 2, 2, shade) + r(cx + 1, cy, 2, 2, shade) + r(cx - 1, cy + 2, 2, 1, shade)
  }
  return s
}

function pixelCloud(x: number, y: number, w: number, dark: string, mid: string, rim: string) {
  const h = Math.max(4, Math.round(w * 0.24))
  let s = r(x + 2, y + h - 2, w - 4, 2, dark, 0.82)
  s += r(x, y + Math.round(h * 0.4), w, Math.max(2, Math.round(h * 0.45)), dark, 0.85)
  s += r(x + Math.round(w * 0.16), y + 1, Math.round(w * 0.62), Math.max(2, h - 2), mid, 0.88)
  s += r(x + Math.round(w * 0.28), y, Math.round(w * 0.38), 2, rim, 0.82)
  for (let k = x + 4; k < x + w - 4; k += 4) s += r(k, y + h - 2, 2, 1, mid, 0.5)
  return s
}

/**
 * 360×82 El Yapımı Gerçekçi İstanbul Semt & Otobüs Güzergâh Haritası.
 * 6 mahalle silüeti (Galata, Çarşı, Süleymaniye, Atölyeler, Cumbalı Yokuş, Boğaz Köprüsü),
 * kraterli ay, yakamozlu Boğaz suyu ve eskitilmiş pirinç 30 blokluk transit hattı.
 */
export function istanbulTransitMap(g: GameEngine, activeDistrict: number) {
  const p = g.p
  const night = p.time >= 1140 || p.time < 390
  const weather = g.weather
  const sky1 = night ? '#0c1121' : weather >= 2 ? '#1e2c42' : weather === 1 ? '#1a273d' : '#1f3b5c'
  const sky2 = night ? '#18213a' : weather >= 2 ? '#344761' : weather === 1 ? '#2d3d57' : '#53526e'
  const sky3 = night ? '#2b324f' : weather >= 2 ? '#52657d' : weather === 1 ? '#47556e' : '#a87259'
  const sky4 = night ? '#3c3b59' : weather >= 2 ? '#687a91' : weather === 1 ? '#5c6980' : '#cc946a'

  let s = ''
  // 1. 4-bantlı Bayer-ditherli İstanbul gökyüzü
  s += r(0, 0, 360, 15, sky1) + r(0, 15, 360, 14, sky2) + r(0, 29, 360, 13, sky3) + r(0, 42, 360, 10, sky4)
  for (let x = 0; x < 360; x += 4) {
    s += r(x, 14, 2, 1, sky2) + r(x + 2, 15, 2, 1, sky1)
    s += r(x, 28, 2, 1, sky3) + r(x + 2, 29, 2, 1, sky2)
    s += r(x, 41, 2, 1, sky4) + r(x + 2, 42, 2, 1, sky3)
  }

  // Yıldızlar + kraterli dolunay/güneş + dither bulutlar
  if (night) {
    for (const [sx, sy] of [[16, 6], [42, 10], [76, 5], [116, 8], [156, 4], [198, 9], [238, 6], [274, 11], [336, 6], [350, 12]]) {
      s += r(sx, sy, 1, 1, '#f2deb3', 0.78)
    }
  }
  s += moonDisk(304, 13, 5, night)
  s += pixelCloud(62, 11, 28, night ? '#1b2238' : '#3a4661', night ? '#2b3552' : '#586782', night ? '#59698c' : '#9eb0c9')
  s += pixelCloud(208, 8, 32, night ? '#1b2238' : '#3a4661', night ? '#2b3552' : '#586782', night ? '#59698c' : '#9eb0c9')

  // 2. Uzak arka tepe & silüet katmanı (derinlik hissi)
  const farHill = night ? '#141a2e' : '#2b314a'
  for (let x = 0; x < 360; x += 12) {
    const hh = 7 + Math.round(Math.sin(x * 0.045) * 4 + Math.cos(x * 0.11) * 3)
    s += r(x, 52 - hh, 13, hh, farHill)
  }

  // 3. 6 Semtin İkonik Kıyı Silüetleri (her semt 60px genişlik)
  const silDark = night ? '#101524' : '#1f2438'
  const silMid = night ? '#1c243b' : '#323a54'
  const silRim = night ? '#364466' : '#596380'
  const win = '#e8bd6b'
  const winWarm = '#d68f4d'

  // 0 İskele (0..60): Galata Kulesi + taş iskele + Şehir Hatları vapuru
  s += r(8, 34, 48, 18, silDark) + r(10, 31, 16, 21, silMid) + r(38, 33, 18, 19, silMid)
  s += r(10, 31, 16, 1, silRim) + r(38, 33, 18, 1, silRim)
  // Galata Kulesi
  s += r(24, 16, 9, 36, silDark) + r(25, 16, 5, 36, silMid) + r(25, 16, 1, 36, silRim)
  s += r(23, 14, 11, 3, silDark) + r(24, 15, 2, 2, win) + r(28, 15, 2, 2, win) + r(31, 15, 2, 2, win)
  s += r(25, 11, 7, 3, silDark) + r(26, 8, 5, 3, silMid) + r(28, 5, 1, 3, silRim)
  s += r(13, 36, 2, 3, win) + r(18, 36, 2, 3, winWarm) + r(42, 38, 2, 3, win) + r(48, 38, 2, 3, win)

  // 1 Çarşı (60..120): Kubbeli Kapalıçarşı + kiremitli çatılar + sıcak fenerler
  s += r(64, 34, 52, 18, silDark)
  s += r(72, 28, 20, 8, silMid) + r(76, 24, 12, 5, silMid) + r(79, 22, 6, 2, silRim)
  s += r(96, 30, 18, 8, silMid) + r(99, 27, 12, 3, '#6e3a38')
  for (let k = 0; k < 6; k++) {
    s += r(68 + k * 8, 39, 4, 4, k % 2 ? win : winWarm)
    s += r(67 + k * 8, 37, 6, 2, k % 2 ? '#8f3d33' : '#d6c4a8')
  }

  // 2 Hanlar (120..180): Süleymaniye tarzı büyük cami kubbesi + çift şerefeli minareler + kemerli taş han
  s += r(124, 32, 52, 20, silDark) + r(128, 28, 42, 10, silMid)
  // Ana kubbe & yarım kubbe
  s += r(138, 23, 22, 6, silMid) + r(142, 19, 14, 5, silMid) + r(145, 17, 8, 2, silRim) + r(149, 14, 1, 3, win)
  // Çift ince minare
  for (const mx of [127, 169]) {
    s += r(mx, 13, 3, 39, silDark) + r(mx, 13, 1, 39, silRim) + r(mx + 1, 9, 1, 4, silDark)
    s += r(mx - 1, 21, 5, 1, win) + r(mx - 1, 29, 5, 1, winWarm)
  }
  for (let k = 0; k < 6; k++) s += r(132 + k * 6, 38, 3, 5, k % 2 ? win : winWarm)

  // 3 Atölyeler (180..240): Testere çatılı sanayi blokları + tuğla baca & duman
  s += r(184, 34, 52, 18, silDark)
  for (let k = 0; k < 4; k++) {
    const bx = 186 + k * 12
    s += r(bx, 28, 11, 7, silMid) + r(bx + 2, 25, 7, 3, silMid) + r(bx + 3, 25, 4, 1, silRim)
    s += r(bx + 2, 38, 6, 3, k === 2 ? '#6cc4b4' : winWarm)
  }
  s += r(227, 16, 4, 20, '#54353c') + r(228, 16, 1, 20, '#855359')
  s += r(226, 12, 5, 2, '#9ca8ba', 0.35) + r(230, 9, 6, 2, '#9ca8ba', 0.22)

  // 4 Yokuş (240..300): Basamaklı yükselen cumbalı tarihi İstanbul evleri & selvi ağacı
  for (let k = 0; k < 4; k++) {
    const hx = 244 + k * 13
    const hh = 18 + k * 5
    s += r(hx, 52 - hh, 12, hh, k % 2 ? silDark : silMid)
    s += r(hx - 1, 52 - hh, 14, 2, '#7a453c')
    s += r(hx - 1, 52 - hh + 5, 14, 7, k % 2 ? silMid : silDark) // cumba çıkması
    s += r(hx + 2, 52 - hh + 7, 2, 3, win) + r(hx + 7, 52 - hh + 7, 2, 3, k % 2 ? winWarm : win)
  }
  // Selvi ağacı silüeti
  s += r(296, 27, 3, 25, '#132426') + r(297, 23, 1, 4, '#132426')

  // 5 Son Durak (300..360): Boğaz Asma Köprüsü + yüksek finans kuleleri
  s += r(302, 24, 12, 28, silDark) + r(303, 24, 5, 28, silMid)
  s += r(305, 28, 2, 3, win) + r(309, 28, 2, 3, '#6cc4b4') + r(305, 34, 2, 3, win) + r(309, 34, 2, 3, win)
  // Asma Köprü kuleleri, parabolik halat ve güverte
  for (const tx of [321, 347]) {
    s += r(tx, 16, 3, 36, silDark) + r(tx, 16, 1, 36, silRim)
    s += r(tx - 1, 24, 5, 1, silMid) + r(tx - 1, 33, 5, 1, silMid)
    s += r(tx + 1, 14, 1, 2, '#e84a42')
  }
  s += r(312, 39, 46, 2, silMid)
  for (let i = 0; i <= 26; i += 2) {
    const f = Math.abs(i - 13) / 13
    const cy = 37 - Math.round(18 * f * f)
    s += r(322 + i, cy, 2, 1, silRim)
    if (i % 4 === 0) s += r(322 + i, cy, 1, 39 - cy, silMid, 0.7) + r(322 + i, 38, 1, 1, win)
  }

  // 4. Boğaz Suyu, Vapur ve Yakamoz (y = 52..82)
  s += r(0, 52, 360, 30, night ? '#0e1d2e' : '#18334a')
  s += r(0, 52, 360, 2, night ? '#274863' : '#3a6680')
  // İskele önü küçük vapur
  s += r(36, 51, 16, 3, '#ebe0c9') + r(39, 48, 9, 3, '#ebe0c9') + r(35, 54, 18, 1, '#993634')
  s += r(42, 46, 2, 2, '#cfa055') + r(38, 52, 2, 1, win) + r(43, 52, 2, 1, win) + r(48, 52, 2, 1, win)
  s += r(24, 54, 10, 1, '#9cc2d9', 0.45)
  // Ay yakamozu ve kıyı su parıltıları
  for (let j = 0; j < 7; j++) {
    s += r(298 - j * 2, 54 + j * 3, 12 + j * 2, 1, night ? '#a8c2e0' : '#f2c87d', 0.34 - j * 0.03)
  }
  for (let x = 10; x < 350; x += 18) {
    s += r(x, 56 + (x % 3) * 5, 7, 1, '#689ab8', 0.28)
    if (x % 36 === 10) s += r(x + 4, 72, 9, 1, '#e8bd6b', 0.22)
  }

  // 5. Seçili mahalle vurgusu (yalnızca ince pirinç üst/alt çerçeve ve çok hafif ışıltı — sanatı boğmaz!)
  const segW = 340 / 6
  const actX = Math.round(10 + activeDistrict * segW)
  s += r(actX, 1, Math.round(segW), 80, '#e8c47c', 0.07)
  s += r(actX, 1, Math.round(segW), 2, '#d9aa59')
  s += r(actX, 79, Math.round(segW), 2, '#d9aa59')
  s += r(actX, 1, 1, 80, '#d9aa59', 0.35) + r(actX + Math.round(segW) - 1, 1, 1, 80, '#d9aa59', 0.35)

  // 6. 30 Blokluk Eskitilmiş Pirinç İstanbul Transit Güzergâh Çizgisi (y = 65)
  const lineY = 65
  s += r(13, lineY - 1, 334, 4, INK)
  s += r(14, lineY, 332, 2, '#6e5229')
  for (let i = 0; i < BLOCK_COUNT; i++) {
    const bx = Math.round(16 + (i / (BLOCK_COUNT - 1)) * 328)
    const visited = p.visited[i]
    const stop = isStop(i)
    if (visited) s += r(bx - 4, lineY, 9, 2, '#cfa055')
    if (stop) {
      s += r(bx - 2, lineY - 3, 5, 8, INK)
      s += r(bx - 1, lineY - 2, 3, 6, visited ? '#4b92cc' : '#324259')
      s += r(bx, lineY - 1, 1, 2, '#edf5ff')
    } else {
      s += r(bx - 1, lineY - 1, 2, 4, visited ? '#ebd08c' : '#40485e')
    }
    // Hedef bayrağı (kiremit-altın)
    if (p.target === i) {
      s += r(bx, lineY - 13, 1, 11, INK)
      s += r(bx + 1, lineY - 13, 7, 5, INK)
      s += r(bx + 1, lineY - 12, 6, 3, '#e0584c')
      s += r(bx + 2, lineY - 12, 2, 1, '#f2d088')
    }
    // Oyuncu konumu (Boğaz zümrütü elmas işaretçisi)
    if (i === g.zone) {
      s += r(bx - 4, lineY - 5, 9, 11, INK)
      s += r(bx - 3, lineY - 4, 7, 9, '#269473')
      s += r(bx - 2, lineY - 3, 5, 7, '#6bd4b4')
      s += r(bx - 1, lineY - 1, 3, 3, '#f2fffb')
    }
  }

  // 7. Canlı yağış tanecikleri
  if (weather >= 1) {
    const col = weather >= 2 ? '#edf5ff' : '#9cc4e8'
    for (let k = 0; k < 28; k++) {
      const rx = (k * 41 + 9) % 356
      const ry = (k * 23 + 4) % 48
      s += r(rx, ry, weather >= 2 ? 2 : 1, weather >= 2 ? 2 : 4, col, 0.45)
    }
  }

  // 8. İç pirinç & mürekkep çerçeve
  s += r(0, 0, 360, 1, '#cfa055', 0.45) + r(0, 81, 360, 1, INK, 0.9)

  return `<svg class="pixelTransitMap" viewBox="0 0 360 82" shape-rendering="crispEdges" aria-hidden="true">${s}</svg>`
}

/**
 * Her 6 mahalle için benzersiz, el çizimi 300×60 atmosferik HD piksel İstanbul semt panoraması.
 */
export function districtPanorama(zone: number, weather: number, night: boolean) {
  const palettes: [string, string, string, string, string, string][] = [
    ['#13263d', '#244563', '#b37a52', '#121d2e', '#1e2f45', '#68bfb3'], // 0 İskele
    ['#2b1a2e', '#522c45', '#bf784c', '#1c1221', '#2e1e36', '#e0a958'], // 1 Çarşı
    ['#1b2c42', '#394f66', '#ba8c59', '#191724', '#292538', '#d9a466'], // 2 Hanlar
    ['#171e2b', '#2b3445', '#9e623d', '#131724', '#212738', '#cf8948'], // 3 Atölyeler
    ['#152e3b', '#264d59', '#b88e58', '#12222c', '#203845', '#82b37c'], // 4 Yokuş
    ['#121730', '#232a4f', '#7d6996', '#0e1224', '#1b213d', '#928ac4']  // 5 Son Durak
  ]
  const [sky1, sky2, horizon, bldDark, bldMid, accent] = palettes[zone] ?? palettes[0]
  const s1 = night ? '#0c1121' : sky1
  const s2 = night ? '#182038' : sky2
  const hor = night ? '#2e2b47' : horizon

  let s = ''
  s += r(0, 0, 300, 18, s1) + r(0, 18, 300, 18, s2) + r(0, 36, 300, 24, hor)
  for (let x = 0; x < 300; x += 4) {
    s += r(x, 17, 2, 1, s2) + r(x + 2, 18, 2, 1, s1)
    s += r(x, 35, 2, 1, hor) + r(x + 2, 36, 2, 1, s2)
  }

  // Yıldızlar + kraterli ay/güneş + dither bulut
  if (night) {
    for (const [sx, sy] of [[24, 6], [62, 11], [108, 5], [156, 9], [202, 6], [274, 8]]) {
      s += r(sx, sy, 1, 1, '#f2deb3', 0.72)
    }
  }
  s += moonDisk(240, 14, 5, night)
  s += pixelCloud(44, 10, 34, night ? '#1a2036' : '#35425c', night ? '#2a3350' : '#53627d', night ? '#59698c' : '#96a9c4')

  // Semte özgü 2 katmanlı İstanbul mimarisi
  const win = '#e8bd6b'
  if (zone === 0) {
    // İskele: Galata Kulesi, kiremitli kıyı binaları, Boğaz suyu & Şehir Hatları vapuru
    s += r(162, 14, 13, 30, bldDark) + r(163, 14, 6, 30, bldMid)
    s += r(160, 12, 17, 3, bldDark) + r(162, 8, 13, 4, bldMid) + r(165, 5, 7, 3, bldDark) + r(168, 2, 1, 3, accent)
    s += r(162, 13, 3, 2, win) + r(167, 13, 3, 2, win) + r(172, 13, 3, 2, win)
    // Sol & sağ kırma çatılı iskele evleri
    s += r(10, 26, 46, 18, bldDark) + r(14, 22, 38, 4, '#5e3236') + r(20, 20, 26, 2, '#7a4242')
    s += r(62, 29, 34, 15, bldMid) + r(64, 26, 30, 3, bldDark)
    s += r(184, 26, 52, 18, bldDark) + r(188, 22, 44, 4, bldMid) + r(194, 20, 32, 2, '#475775')
    s += r(242, 22, 48, 22, bldMid) + r(246, 18, 40, 4, '#5e3236') + r(254, 16, 24, 2, '#7a4242')
    // Boğaz suyu
    s += r(0, 44, 300, 16, '#102336') + r(0, 44, 300, 1, accent, 0.75)
    // Şehir Hatları vapuru
    s += r(102, 39, 44, 5, '#ebe0c9') + r(110, 34, 26, 5, '#ebe0c9') + r(101, 44, 46, 2, '#993634')
    s += r(116, 29, 4, 5, '#cfa055') + r(124, 29, 4, 5, '#cfa055')
    for (let x = 107; x < 140; x += 5) s += r(x, 41, 3, 2, win)
    for (let x = 18; x < 280; x += 22) s += r(x, 49 + (x % 3) * 3, 10, 1, '#689ab8', 0.32)
  } else if (zone === 1) {
    // Çarşı: Kubbeli tarihi çarşı, kiremit çatılar & çizgili esnaf tenteleri
    s += r(10, 26, 54, 34, bldDark) + r(72, 20, 62, 40, bldMid) + r(84, 14, 38, 7, bldMid) + r(92, 10, 22, 5, bldDark)
    s += r(144, 24, 58, 36, bldDark) + r(210, 20, 78, 40, bldMid)
    for (let x = 16; x < 280; x += 10) s += r(x, 44, 5, 5, x % 20 === 6 ? '#993d33' : '#e6d6bc')
  } else if (zone === 2) {
    // Hanlar: Kubbeli taş han, kırma kiremit çatılar, taş kornişler & çift minareli cami
    s += r(10, 26, 72, 34, bldDark) + r(14, 22, 64, 4, '#593338') + r(10, 26, 72, 1, accent, 0.45)
    s += r(92, 20, 92, 40, bldMid) + r(92, 20, 92, 2, '#453e59')
    s += r(192, 26, 96, 34, bldDark) + r(196, 22, 88, 4, '#593338') + r(192, 26, 96, 1, accent, 0.45)
    // Ana kubbe, yarım kubbeler & alem
    s += r(112, 14, 52, 7, bldMid) + r(120, 10, 36, 5, bldDark) + r(128, 7, 20, 3, bldMid) + r(137, 4, 2, 3, win)
    for (const mx of [94, 180]) {
      s += r(mx, 6, 4, 48, bldDark) + r(mx, 6, 1, 48, '#4f4866') + r(mx + 1, 3, 2, 3, bldMid) + r(mx - 1, 15, 6, 1, win) + r(mx - 1, 25, 6, 1, win)
    }
    for (let k = 0; k < 9; k++) {
      s += r(98 + k * 9, 43, 6, 11, '#0e0c17')
      s += r(99 + k * 9, 42, 4, 1, '#3e3852')
    }
  } else if (zone === 3) {
    // Atölyeler: Testere çatılı sanayi binaları & dumanlı fabrika bacası
    for (let k = 0; k < 6; k++) {
      const bx = 10 + k * 46
      s += r(bx, 28, 42, 32, k % 2 ? bldDark : bldMid) + r(bx + 4, 22, 22, 6, bldMid) + r(bx + 8, 18, 14, 4, bldDark)
    }
    s += r(244, 8, 7, 28, '#54323b') + r(245, 8, 2, 28, '#855359')
    s += r(248, 4, 8, 2, '#a8b6c9', 0.42) + r(254, 2, 10, 2, '#a8b6c9', 0.25)
  } else if (zone === 4) {
    // Yokuş: Basamaklı yükselen cumbalı ahşap evler & selvi ağaçları
    for (let k = 0; k < 7; k++) {
      const hh = 20 + k * 4
      const hx = 10 + k * 41
      s += r(hx, 60 - hh, 37, hh, k % 2 ? bldDark : bldMid)
      s += r(hx - 2, 60 - hh - 2, 41, 3, '#7d443a')
      s += r(hx - 1, 60 - hh + 6, 39, 9, k % 2 ? bldMid : bldDark)
    }
  } else {
    // Son Durak: Asma köprü & gece ışıklı gökdelenler
    s += r(16, 14, 28, 46, bldDark) + r(50, 22, 32, 38, bldMid) + r(206, 18, 30, 42, bldDark) + r(244, 12, 38, 48, bldMid)
    s += r(112, 10, 5, 50, '#232c4a') + r(176, 10, 5, 50, '#232c4a') + r(86, 40, 120, 3, '#445075')
    s += r(113, 8, 3, 2, '#e84a42') + r(177, 8, 3, 2, '#e84a42')
    for (let i = 0; i <= 64; i += 4) {
      const f = Math.abs(i - 32) / 32
      s += r(114 + i, 38 - Math.round(24 * f * f), 4, 1, accent)
    }
  }

  // Sıcak pencere ışıkları (doğal dağılım)
  for (let k = 0; k < 20; k++) {
    const wx = 18 + k * 14
    const wy = 30 + (k % 3) * 5
    if (wy < 43) s += r(wx, wy, 3, 4, k % 5 === 0 ? accent : win, 0.78)
  }

  // Canlı yağmur/kar katmanı
  if (weather >= 1) {
    const wc = weather >= 2 ? '#edf5ff' : '#9cc4e8'
    for (let k = 0; k < 22; k++) {
      s += r((k * 31 + 7) % 296, (k * 17 + 3) % 54, weather >= 2 ? 2 : 1, weather >= 2 ? 2 : 4, wc, 0.45)
    }
  }
  s += r(0, 58, 300, 2, INK)
  return `<svg class="districtArt" viewBox="0 0 300 60" preserveAspectRatio="xMidYMid slice" shape-rendering="crispEdges" aria-hidden="true">${s}</svg>`
}

/**
 * Harita blok kartları için 16×16 minyatür piksel bina & keşfedilmemiş blok ikonu.
 */
export function buildingMiniSprite(kind: number, visited: boolean) {
  let s = ''
  if (!visited) {
    s = r(2, 3, 12, 11, INK) + r(3, 4, 10, 9, '#1b2233') + r(3, 4, 10, 2, '#2d3752') +
      r(6, 6, 4, 1, '#cfa055') + r(9, 7, 1, 2, '#cfa055') + r(7, 9, 2, 1, '#cfa055') + r(7, 11, 2, 1, '#cfa055')
  } else {
    const roof = ['#28595e', '#354766', '#963c2e', '#2d614b', '#26666e', '#61344f', '#7d4d2f'][kind] ?? '#434b63'
    const hi = ['#4b918e', '#607da8', '#c9684b', '#4d9e75', '#55abb0', '#96597a', '#b57e4c'][kind] ?? '#6e7894'
    s = r(2, 2, 12, 12, INK) + r(1, 4, 14, 4, INK) +
      r(3, 7, 10, 6, '#1f2638') + r(2, 5, 12, 2, roof) + r(3, 3, 10, 2, hi) +
      r(6, 9, 4, 4, '#e8bd6b') + r(4, 9, 1, 2, '#e8bd6b') + r(11, 9, 1, 2, '#e8bd6b')
    if (kind === 4) {
      s += r(6, 4, 4, 2, '#edf2f7') + r(7, 3, 2, 4, '#cf404a')
    } else if (kind === 2) {
      s += r(3, 5, 2, 2, '#ede0c8') + r(7, 5, 2, 2, '#ede0c8') + r(11, 5, 2, 2, '#ede0c8')
    } else if (kind === 6) {
      s += r(6, 2, 4, 1, '#e8c47c')
    }
  }
  return `<svg class="uiIcon pixelArtIcon mapBldIcon" viewBox="0 0 16 16" shape-rendering="crispEdges" aria-hidden="true">${s}</svg>`
}

export function busStopBadge() {
  const s = r(2, 1, 12, 14, INK) + r(3, 2, 10, 8, '#1e4c82') + r(3, 10, 10, 4, '#d9a44c') +
    r(5, 4, 6, 4, '#f0e6d2') + r(6, 5, 4, 2, '#1e4c82')
  return `<svg class="uiIcon pixelArtIcon busMiniIcon" viewBox="0 0 16 16" shape-rendering="crispEdges" aria-hidden="true">${s}</svg>`
}
