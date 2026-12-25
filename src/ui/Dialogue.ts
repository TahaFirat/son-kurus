import { districts, type GameEngine } from '../core/GameEngine.js'
import { buildings } from '../data/GameContent.js'

const districtFlavor = [
  'İskele vapur rüzgârı sert ama yolcu trafiği canlı.',
  'Çarşı tezgâhları sabah erkenden açılır, hareket hiç bitmez.',
  'Hanlar ticaretin kalbidir; burada vardiya primleri daha dolgun olur.',
  'Atölyeler sanayi semtidir; hurda deposu burada +%15 daha iyi fiyat verir.',
  'Yokuş sakin mahalle arasıdır; fırın erzakları biraz daha hesaplıdır.',
  'Son Durak merkeze uzaktır ama fırın fiyatları uygun, hurda alımı cömerttir.'
]

const locals = [
  ['Nermin', 'Barınak sorumlusu', 'Yatakları beşte açıyoruz. Dokuzu geçirme, kapıyı kapatmam gerekiyor.'],
  ['Arda', 'Kütüphaneci', 'Arka masayı sana ayırdım. Biraz çalışırsan başvuru dosyanı birlikte toparlarız.'],
  ['Feride', 'Fırıncı', 'Tepsiler ağır ama ücretini hemen veririm. Sokakta satmak için su, mendil veya tabela da alabilirsin.'],
  ['Cem', 'Depo ustası', 'Hurdaları tartarım. İstersen bir hurdayı bant ve telle takas edebilirsin.'],
  ['Suna', 'Hemşire', 'Önce ellerini ısıtalım. Lavaboyu ücretsiz kullanabilirsin.'],
  ['Deniz', 'İş & Banka danışmanı', 'Önce bir yevmiye al, paranı bankada güvende tut. Düzenli iş ve iyi bir giyimle kapılar açılır.'],
  ['Orhan', 'Emlak & Yatırım danışmanı', 'Pansiyondan kiralık daireye, kendi dükkânından Boğaz rezidansına kadar her basamak burada başlar.']
]
const parcels = ['battaniyeler', 'kitaplar', 'ekmekler', 'yedek parçalar', 'ilk yardım çantası', 'başvuru dosyaları', 'anahtarlar']

type PortraitPalette = {
  bg1: string; bg2: string; bg3: string; glow: string
  coat: string; coatDark: string; coatHi: string
  scarf: string; scarfDark: string
  hair: string; hairHi: string; hairDark: string
  skin: string; skinHi: string; skinShade: string; blush: string
  eye: string
  style: 'bun' | 'glasses' | 'baker' | 'cap' | 'clinic' | 'waves' | 'suit' | 'florist'
}

const palettes: PortraitPalette[] = [
  // 0 Nermin — Barınak sorumlusu (sıcak petrol hırka, gümüş kır saçlı topuz)
  {
    bg1: '#121d29', bg2: '#1a2c3a', bg3: '#243c4a', glow: '#e0a958',
    coat: '#2b5e63', coatDark: '#193b40', coatHi: '#4a8587',
    scarf: '#cfa06b', scarfDark: '#966b3d',
    hair: '#968f94', hairHi: '#c4bebe', hairDark: '#5b5661',
    skin: '#e6b28c', skinHi: '#f5ccab', skinShade: '#bd8562', blush: '#cf8270',
    eye: '#261e22', style: 'bun'
  },
  // 1 Arda — Kütüphaneci (gözlüklü, lacivert-kahve süveter, kitaplık fonu)
  {
    bg1: '#121729', bg2: '#1b2238', bg3: '#262f4a', glow: '#d9a45b',
    coat: '#3c4f70', coatDark: '#23314a', coatHi: '#5b7399',
    scarf: '#bd8146', scarfDark: '#855528',
    hair: '#362228', hairHi: '#593b40', hairDark: '#1e1217',
    skin: '#d99e77', skinHi: '#ebb894', skinShade: '#ad7250', blush: '#c27964',
    eye: '#211c24', style: 'glasses'
  },
  // 2 Feride — Fırıncı (sıcak kiremit önlük, fırıncı bandanası, taş fırın kemeri)
  {
    bg1: '#241418', bg2: '#381d20', bg3: '#4c2625', glow: '#eba84d',
    coat: '#993f2f', coatDark: '#63261f', coatHi: '#c46247',
    scarf: '#ebd6ab', scarfDark: '#ba996a',
    hair: '#542525', hairHi: '#7d3f37', hairDark: '#301315',
    skin: '#ebb894', skinHi: '#fad7ba', skinShade: '#c28c68', blush: '#d68270',
    eye: '#291b1d', style: 'baker'
  },
  // 3 Cem — Depo ustası (işçi kasketi, kirli sakal, zeytin yeşili iş montu)
  {
    bg1: '#121f21', bg2: '#1a2e2d', bg3: '#243d38', glow: '#d69747',
    coat: '#395c49', coatDark: '#213b31', coatHi: '#568066',
    scarf: '#cc8f3d', scarfDark: '#916122',
    hair: '#26232e', hairHi: '#454052', hairDark: '#15131c',
    skin: '#cf916a', skinHi: '#e6ab83', skinShade: '#a16847', blush: '#b56e58',
    eye: '#1c1a21', style: 'cap'
  },
  // 4 Suna — Hemşire (küt saç, deniz yeşili klinik önlüğü & stetoskop)
  {
    bg1: '#10212b', bg2: '#173440', bg3: '#204552', glow: '#75c9be',
    coat: '#34707a', coatDark: '#1f4954', coatHi: '#599ba3',
    scarf: '#e3ebed', scarfDark: '#aebec4',
    hair: '#331c29', hairHi: '#573145', hairDark: '#1c0f17',
    skin: '#c98c68', skinHi: '#dea683', skinShade: '#9e6547', blush: '#bd7260',
    eye: '#1f1a21', style: 'clinic'
  },
  // 5 Deniz — İş & Banka danışmanı (dalgalı kestane saç, bordo ceket, akşam ofis fonu)
  {
    bg1: '#1b1324', bg2: '#2b1d36', bg3: '#3c2847', glow: '#e0b06e',
    coat: '#693550', coatDark: '#421e33', coatHi: '#945473',
    scarf: '#e6cea4', scarfDark: '#b39466',
    hair: '#613323', hairHi: '#8a4f38', hairDark: '#361a12',
    skin: '#e6ad87', skinHi: '#f5c7a6', skinShade: '#bd825f', blush: '#d68474',
    eye: '#261b24', style: 'waves'
  },
  // 6 Orhan — Emlak & Yatırım danışmanı (kır bıyık, taba takım ceket, Boğaz fonu)
  {
    bg1: '#1f1817', bg2: '#33241f', bg3: '#473228', glow: '#e6ae5c',
    coat: '#70472f', coatDark: '#45291c', coatHi: '#996a4a',
    scarf: '#e8d09e', scarfDark: '#b0915c',
    hair: '#87766c', hairHi: '#b5a89e', hairDark: '#52453f',
    skin: '#db9f76', skinHi: '#edb791', skinShade: '#b07552', blush: '#c47b64',
    eye: '#211c1f', style: 'suit'
  },
  // 7 Lale — Çiçekçi (saçında pembe çiçek, adaçayı önlük, sıcak çiçekçi fonu)
  {
    bg1: '#1e1629', bg2: '#30213d', bg3: '#432e4f', glow: '#e695a8',
    coat: '#426e58', coatDark: '#27473a', coatHi: '#64967a',
    scarf: '#ebd6b7', scarfDark: '#bd9e79',
    hair: '#361d26', hairHi: '#5c3440', hairDark: '#1c0e14',
    skin: '#e8b590', skinHi: '#f7d1b5', skinShade: '#bf8865', blush: '#db8282',
    eye: '#261a1f', style: 'florist'
  }
]

const INK = '#0c0f1a'

/** 48×48 el yapımı, yönlü ışıklı ve atmosferik iç mekân fonlu gerçekçi HD piksel karakter portresi */
export function portrait(i: number) {
  const p = palettes[Math.abs(i) % palettes.length]
  const px = (x: number, y: number, w: number, h: number, fill: string, op?: number) =>
    `<rect x="${x}" y="${y}" width="${w}" height="${h}" fill="${fill}"${op !== undefined ? ` opacity="${op}"` : ''}/>`

  let s = ''
  // 1) 3-bantlı Bayer-dither geçişli gerçekçi iç mekân arka planı
  s += px(0, 0, 48, 17, p.bg1) + px(0, 17, 48, 15, p.bg2) + px(0, 32, 48, 16, p.bg3)
  for (let x = 0; x < 48; x += 4) {
    s += px(x, 16, 2, 1, p.bg2) + px(x + 2, 17, 2, 1, p.bg1)
    s += px(x, 31, 2, 1, p.bg3) + px(x + 2, 32, 2, 1, p.bg2)
  }

  // Mekâna özgü ince mimari arka plan detayları
  if (p.style === 'glasses') {
    // Kütüphane kitap rafları & yeşil masa lambası parıltısı
    for (const ry of [12, 21, 30]) {
      s += px(2, ry, 11, 1, '#101424') + px(35, ry, 11, 1, '#101424')
      for (let k = 0; k < 4; k++) {
        const bc = ['#944e3d', '#4e7569', '#ba8948', '#53688c'][(k + ry) % 4]
        s += px(3 + k * 2, ry - 4 - (k % 2), 2, 4 + (k % 2), bc, 0.72)
        s += px(36 + k * 2, ry - 5 + (k % 2), 2, 5 - (k % 2), bc, 0.68)
      }
    }
    s += px(4, 5, 5, 4, p.glow, 0.18) + px(5, 6, 3, 2, p.glow, 0.52)
  } else if (p.style === 'baker') {
    // Fırın taş kemer tuğlaları & sıcak ocak parıltısı
    for (let row = 0; row < 4; row++) {
      const oy = 9 + row * 6
      s += px(2 + (row % 2) * 3, oy, 7, 3, '#632e26', 0.55)
      s += px(37 + (row % 2) * 2, oy, 7, 3, '#632e26', 0.55)
    }
    s += px(3, 26, 9, 10, '#cf6b2b', 0.22) + px(4, 28, 6, 6, '#f2b85c', 0.35)
  } else if (p.style === 'cap') {
    // Depo oluklu saç duvar & alet silüeti
    for (let x = 2; x < 46; x += 5) s += px(x, 0, 1, 36, '#0d1417', 0.32)
    s += px(38, 10, 2, 9, '#7a8a99', 0.45) + px(37, 9, 4, 2, '#9eb0bf', 0.45)
  } else if (p.style === 'clinic') {
    // Klinik fayansları & cam pencere yansıması
    for (let y = 8; y < 36; y += 7) s += px(0, y, 48, 1, '#0e1e26', 0.35)
    s += px(36, 9, 8, 8, '#9ce0d8', 0.14) + px(39, 10, 2, 6, '#cf4d56', 0.55) + px(37, 12, 6, 2, '#cf4d56', 0.55)
  } else if (p.style === 'suit') {
    // Emlak ofisi: çerçeveli Boğaz manzarası tablosu
    s += px(33, 8, 12, 9, '#1f1512') + px(34, 9, 10, 4, '#475c78') + px(34, 13, 10, 3, '#c7814c')
    s += px(36, 11, 2, 4, '#1a2233') + px(41, 11, 2, 4, '#1a2233')
  } else if (p.style === 'florist') {
    // Çiçekçi rafları & taze çiçek noktaları
    s += px(4, 17, 3, 3, '#e87d99', 0.65) + px(8, 19, 3, 2, '#f2cc66', 0.65) + px(5, 20, 4, 4, '#4a8560', 0.55)
    s += px(38, 15, 3, 3, '#f2a2b8', 0.62) + px(41, 18, 3, 3, '#ffd875', 0.58) + px(39, 19, 4, 4, '#4a8560', 0.52)
  } else {
    // Barınak & Ofis: pencere çerçevesi + sıcak sokak lambası bokeh noktaları
    s += px(4, 6, 9, 14, '#0d1421', 0.45) + px(5, 7, 7, 12, p.glow, 0.14)
    s += px(36, 8, 8, 12, '#0d1421', 0.38)
  }
  // Ölçülü sıcak arka plan ışık noktaları (bokeh)
  s += px(5, 7, 4, 4, p.glow, 0.14) + px(6, 8, 2, 2, p.glow, 0.38)
  s += px(38, 9, 4, 4, p.glow, 0.12) + px(39, 10, 2, 2, p.glow, 0.32)

  // 2) Arka saç katmanı (doğal omuz düşüşü)
  if (p.style === 'bun') {
    s += px(19, 3, 10, 6, INK) + px(20, 4, 8, 5, p.hairDark) + px(21, 4, 6, 3, p.hair) + px(21, 4, 3, 1, p.hairHi)
    s += px(13, 10, 22, 20, INK) + px(14, 11, 20, 18, p.hairDark) + px(15, 11, 18, 16, p.hair)
  } else if (p.style === 'waves' || p.style === 'florist' || p.style === 'baker') {
    s += px(11, 10, 26, 28, INK) + px(12, 11, 24, 26, p.hairDark) + px(13, 11, 22, 24, p.hair)
    s += px(12, 25, 5, 11, p.hairDark) + px(31, 25, 5, 11, p.hairDark)
    s += px(13, 22, 4, 10, p.hair) + px(31, 22, 4, 10, p.hair)
    s += px(13, 21, 2, 6, p.hairHi, 0.65)
  } else if (p.style === 'clinic') {
    s += px(13, 10, 22, 22, INK) + px(14, 11, 20, 20, p.hairDark) + px(15, 11, 18, 18, p.hair)
  }

  // 3) Omuzlar, ceket / önlük ve yönlü kumaş kıvrımları
  s += px(6, 36, 36, 12, INK)
  s += px(8, 34, 32, 14, INK)
  s += px(7, 37, 34, 11, p.coatDark)
  s += px(9, 35, 30, 13, p.coat)
  // Sol omuz sıcak ışık kenarı + sağ omuz gölgesi
  s += px(9, 35, 11, 3, p.coatHi) + px(8, 37, 4, 9, p.coatHi, 0.55)
  s += px(28, 36, 11, 12, p.coatDark)
  // Ceket kıvrım çizgileri
  s += px(13, 40, 2, 8, p.coatDark, 0.65) + px(33, 40, 2, 8, INK, 0.45)

  // İç yaka / atkı / kravat / stetoskop / önlük askıları
  s += px(18, 34, 12, 8, p.scarfDark) + px(18, 34, 9, 6, p.scarf)
  if (p.style === 'suit') {
    s += px(19, 35, 10, 9, '#ebe2d0') + px(22, 37, 4, 11, '#c98e30') + px(22, 37, 2, 4, '#f2cf7e')
    s += px(17, 36, 3, 8, p.coatHi) + px(28, 36, 3, 8, p.coatDark)
  } else if (p.style === 'clinic') {
    s += px(16, 35, 2, 11, '#1b2430') + px(30, 35, 2, 11, '#1b2430')
    s += px(29, 43, 4, 4, '#9eb3bd') + px(30, 44, 2, 2, '#dce8ed')
  } else if (p.style === 'baker' || p.style === 'florist') {
    s += px(15, 35, 3, 13, p.coatHi) + px(30, 35, 3, 13, p.coatDark)
    s += px(18, 41, 12, 7, p.coat) + px(18, 41, 12, 1, p.coatHi)
  }

  // 4) Boyun + çene altı döküm gölgesi
  s += px(20, 29, 8, 7, INK)
  s += px(21, 30, 6, 6, p.skinShade) + px(21, 31, 4, 4, p.skin)
  s += px(21, 30, 6, 2, '#1a121c', 0.35)

  // 5) Gerçekçi anatomik yüz (çene daralması, elmacık ışığı, kulaklar, yönlü gölgeleme)
  s += px(15, 13, 18, 17, INK)
  s += px(14, 16, 20, 11, INK)
  s += px(17, 29, 14, 3, INK)
  // Ana ten
  s += px(16, 14, 16, 15, p.skin)
  s += px(15, 16, 18, 10, p.skin)
  s += px(18, 28, 12, 3, p.skin)
  // Sol alın & elmacık sıcak ışık vurgusu
  s += px(16, 15, 6, 4, p.skinHi) + px(16, 20, 4, 5, p.skinHi) + px(17, 26, 3, 2, p.skinHi, 0.7)
  // Sağ yanak & çene gölgesi
  s += px(28, 16, 5, 11, p.skinShade) + px(26, 26, 4, 4, p.skinShade) + px(19, 29, 10, 2, p.skinShade)
  // Kulaklar
  s += px(13, 20, 2, 5, INK) + px(14, 21, 1, 3, p.skin)
  s += px(33, 20, 2, 5, INK) + px(33, 21, 1, 3, p.skinShade)
  // Doğal yanak sıcaklığı
  s += px(17, 24, 3, 2, p.blush, 0.42) + px(28, 24, 3, 2, p.blush, 0.34)

  // 6) İfadeli kaşlar, detaylı gözler, burun köprüsü ve karakteristik ağız/bıyık/sakal
  // Kaşlar
  s += px(17, 18, 5, 1, p.hairDark) + px(18, 19, 3, 1, p.hairDark, 0.45)
  s += px(26, 18, 5, 1, p.hairDark) + px(27, 19, 3, 1, p.hairDark, 0.45)
  // Göz kapağı gölgesi + göz akı + iris + ince parlama
  s += px(17, 20, 5, 1, p.skinShade) + px(26, 20, 5, 1, p.skinShade)
  s += px(17, 21, 5, 3, '#f2ede2') + px(26, 21, 5, 3, '#f2ede2')
  s += px(19, 21, 3, 3, p.eye) + px(26, 21, 3, 3, p.eye)
  s += px(19, 21, 1, 1, '#fff6e0') + px(26, 21, 1, 1, '#fff6e0')
  // Burun köprüsü ve gölgesi
  s += px(23, 21, 1, 4, p.skinHi, 0.65) + px(24, 21, 1, 4, p.skinShade)
  s += px(22, 25, 3, 1, p.skinShade)
  // Ağız / bıyık / sakal
  if (p.style === 'suit') {
    s += px(19, 26, 10, 2, p.hairDark) + px(20, 26, 8, 1, p.hairHi)
    s += px(21, 28, 6, 1, '#7d443d')
  } else if (p.style === 'cap') {
    s += px(16, 26, 16, 5, p.hairDark, 0.30) + px(18, 29, 12, 2, p.hairDark, 0.42)
    s += px(21, 27, 6, 1, '#754139')
  } else {
    s += px(21, 27, 6, 1, '#944d45') + px(20, 26, 1, 1, p.skinShade) + px(27, 26, 1, 1, p.skinShade)
    s += px(22, 28, 4, 1, p.skinShade, 0.55)
  }

  // 7) Ön saç, kasket, bandana, gözlük, çiçek & küpe
  if (p.style === 'cap') {
    s += px(13, 9, 22, 6, INK) + px(14, 10, 20, 4, '#24303d') + px(15, 10, 14, 2, '#3d5166')
    s += px(12, 13, 24, 3, INK) + px(13, 14, 18, 1, '#2f3f52')
  } else if (p.style === 'baker') {
    s += px(13, 9, 22, 6, INK) + px(14, 10, 20, 5, p.scarfDark) + px(15, 10, 17, 4, p.scarf)
    s += px(16, 10, 8, 1, '#fff5dc') + px(15, 14, 18, 2, p.hair)
    s += px(14, 15, 4, 4, p.hair) + px(30, 15, 4, 4, p.hairDark)
  } else {
    s += px(14, 9, 20, 6, INK) + px(15, 10, 18, 5, p.hairDark) + px(15, 11, 18, 4, p.hair)
    s += px(16, 11, 9, 2, p.hairHi)
    s += px(14, 14, 3, 5, p.hair) + px(31, 14, 3, 5, p.hairDark)
    if (p.style === 'suit' || p.style === 'glasses') {
      s += px(22, 11, 2, 2, p.skin)
    }
  }

  if (p.style === 'glasses') {
    s += px(16, 19, 7, 1, '#1c2336') + px(25, 19, 7, 1, '#1c2336')
    s += px(16, 24, 7, 1, '#1c2336') + px(25, 24, 7, 1, '#1c2336')
    s += px(16, 20, 1, 4, '#1c2336') + px(22, 20, 4, 1, '#1c2336') + px(31, 20, 1, 4, '#1c2336')
    s += px(17, 20, 2, 1, '#b8e3fa', 0.45) + px(29, 20, 2, 1, '#b8e3fa', 0.45)
  } else if (p.style === 'florist') {
    s += px(30, 14, 5, 5, INK) + px(31, 15, 3, 3, '#e8688c') + px(32, 16, 1, 1, '#ffe382')
    s += px(30, 19, 3, 2, '#5c9e6c')
  } else if (p.style === 'waves') {
    s += px(13, 25, 2, 2, '#e8c47c') + px(33, 25, 2, 2, '#bd9146')
  }

  // 8) İnce eskitilmiş pirinç iç çerçeve vurgusu
  s += px(0, 0, 48, 1, p.glow, 0.35) + px(0, 47, 48, 1, '#070912', 0.7)
  s += px(0, 0, 1, 48, p.glow, 0.16) + px(47, 0, 1, 48, '#070912', 0.5)

  return `<svg class="portrait" viewBox="0 0 48 48" shape-rendering="crispEdges" aria-hidden="true">${s}</svg>`
}

export function dialogue(g: GameEngine) {
  const i = g.building, p = g.p, [name, role, greeting] = locals[i]
  let line = greeting
  if (g.panel === 'cat') {
    const memory = p.catDecision === 1 ? 'Tekir’i bulmama yardım ettiğin günü unutmadım. ' : 'Tekir gece kendi döndü. '
    const reply = p.laleTrust >= 0
      ? memory + (g.breakfastReady ? 'Kapının önündeki simit senin. ' : '') + [
        'Seni beklerken bütün mahalleye ilan astım. Birlikte toplar mıyız?',
        'Şu menekşeleri sulamama yardım eder misin?',
        'Sana güveniyorum. Ben çiçek haline gidene kadar tezgâha bakar mısın?',
        'Dünya kadar buket satmışsın! Tekir de senin taburede uyuyakaldı.'
      ][p.laleTrust]
      : [
        'Tekir sabah çiçek arabasından atladı. Sol kulağında küçük bir çentik var. Nerede saklandığını gördün mü?',
        'İyi ki durağı tarif ettin. Bak, bankın altından çıktı bile. Şimdi eve birlikte gideriz.',
        'Burada beklememi istemiştin. Kepengi açık bıraktım, belki kokumu alıp döner.'
      ][p.catDecision]
    return '<div class="speech">' + portrait(7) + '<div class="speakerMeta"><strong>Lale</strong><small class="speakerRole">Çiçekçi</small></div></div><p class="reply">' + reply + '</p>'
  }
  if (g.panel === 'delivery') {
    line = g.destination === i
      ? 'Tam zamanında geldin! Sana para, evrak desteği ya da erzak verebilirim. Hangisi işine yarar?'
      : 'Bu paketi ' + buildings[g.offer] + ' adresine götürür müsün? İçinde ' + parcels[i] + ' var. En geç 21.50’de orada ol. Teslim işlemi 10 dakika sürüyor.'
  } else if (g.panel === 'advice') {
    line = p.health === 'hypothermia' ? 'Vücut ısın kritik! Hemen yanan bir varil başına geç ya da sıcak çorba iç.' :
      p.sick ? 'Halk Kliniği’ne uğra. Hasta hâlde iş başvuruları reddedilir, yayalar da senden uzaklaşır.' :
      p.stats[0] > 70 ? 'Açlık sancısı yürüyüşünü yavaşlatıyor. Fırın’dan simit alabilir ya da güvenin varsa veresiye yazdırabilirsin.' :
      p.time >= 1020 && p.housing === 0 ? 'Kış gecesi barınak yatakları 19.30 sonrası dolabilir. Yetişemezsen 20.00’de Gece Çorbacısı veya Klinik acil bekleme salonuna uğra.' :
      p.docs < 20 ? 'Banka hesabı açmak için en az 20 evrak gerekir. Kütüphanede çalışıp dosyalarını tamamla.' :
      !p.job ? 'İtibar kazandıysan ve temiz giyindiysen iş ofisine uğra. Depo’dan çekçek veya kömür alıp gelirini hızlandırabilirsin.' :
      g.ownedBusinesses === 0 ? 'Emlak & Yatırım Ofisi’nden ilk işletmeni açıp eski bir sokak dostunu işe alabilirsin.' :
      'İşletmelerini büyütüp Boğaz Rezidansı’nı aldığında İstanbul’un Zirvesi’ne ulaşacaksın!'
  } else if (g.destination === i) line = 'Bana bir paket getirmişsin. Hadi, teslim fişini imzalayalım.'
  else if (p.delivery === -2) line = 'Bugünkü yardımın için sağ ol. ' + greeting
  else if (g.panel === 'door') {
    const trusted = p.relationships[i] >= 3
    const rising = g.tier >= 3 || p.wardrobe === 2
    if (trusted) {
      const warmByPlace = [
        'Hoş geldin dostum, senin yatağın her zaman hazır.',
        'Hoş geldin! Senin için sessiz köşeyi ayırdım.',
        'Hoş geldin, sana tepsinin en tazesinden ayırıyorum!',
        'Oo, işin ehli gelmiş! Bugünkü fiyatları hemen söyleyeyim.',
        'Hoş geldin, kendine iyi baktığını görmek sevindiriyor.',
        'Seni görmek güzel, temiz iş çıkarıyorsun. Yeni ilanlara göz at.',
        'Hoş geldin! Mahallede adın güvenle anılıyor, yatırım zamanı.'
      ]
      line = warmByPlace[i] ?? greeting
    } else if (rising) {
      line = 'Maşallah, yüzün gözün açılmış — artık mahallenin saygın esnaflarındansın! ' + greeting
    } else if (g.district > 0) {
      line = greeting + ' ' + districtFlavor[g.district]
    }
    if (g.cityMood !== 'normal' && p.day >= 2) {
      const moodTip: Record<string, string> = {
        market: ' Bugün semt pazarı var, sokakta satışlar çok canlı!',
        inflation: ' Bugün zam dalgası var ama Depo’da hurda fiyatları +%20 yüksek.',
        lodos: ' Sert lodos esiyor, rüzgâra karşı sıkı giyin.',
        inspection: ' Zabıta sıkı denetimde; temiz sicille vardiya ve ilanlarda +₺25 prim var.',
        solidarity: ' Bugün Dayanışma Günü — fırında indirim, klinikte ₺10 tedavi var.'
      }
      line += moodTip[g.cityMood] ?? ''
    }
  }
  const areaTag = districts[g.district]
  return `<div class="speech">${portrait(i)}<div class="speakerMeta"><strong>${name}</strong><small class="speakerRole">${role} · ${areaTag}</small></div></div><p class="reply" aria-live="polite">${line}</p>`
}
