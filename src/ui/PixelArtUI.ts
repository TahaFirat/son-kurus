// Son Kuruş — El Yapımı Çok Tonlu HD Piksel Sanatı Arayüz İkonları, Başlık Arması ve Karakter Kartları
// Tüm SVG'ler shape-rendering="crispEdges" ile her DPI'da keskin piksel olarak çizilir.

const r = (x: number, y: number, w: number, h: number, fill: string, op?: number) =>
  `<rect x="${x}" y="${y}" width="${w}" height="${h}" fill="${fill}"${op !== undefined ? ` opacity="${op}"` : ''}/>`

const INK = '#0e1120'

// 16×16 çok tonlu gölgeli piksel art ikonlar (Stardew / Eastward / Sea of Stars kalitesinde)
const pixelSprites = {
  // Altın madeni para
  coin:
    r(5, 2, 6, 12, INK) + r(3, 4, 10, 8, INK) + r(4, 3, 8, 10, INK) +
    r(5, 3, 6, 10, '#d98a2b') + r(4, 4, 8, 8, '#f5be58') +
    r(5, 4, 4, 2, '#fff1b8') + r(5, 6, 2, 4, '#ffe18c') +
    r(7, 5, 2, 6, '#b8681c') + r(9, 7, 2, 4, '#c77422'),

  // Konuşma balonu
  chat:
    r(2, 2, 12, 9, INK) + r(1, 3, 14, 7, INK) + r(3, 11, 4, 3, INK) + r(2, 13, 3, 2, INK) +
    r(3, 3, 10, 7, '#64d4b8') + r(2, 4, 12, 5, '#8af0d4') +
    r(4, 10, 2, 3, '#64d4b8') + r(3, 12, 1, 2, '#4ba893') +
    r(4, 5, 2, 2, '#17383d') + r(7, 5, 2, 2, '#17383d') + r(10, 5, 2, 2, '#17383d'),

  // Ev / Ana menü
  home:
    r(7, 1, 2, 2, INK) + r(5, 2, 6, 3, INK) + r(3, 4, 10, 3, INK) + r(1, 6, 14, 3, INK) +
    r(3, 8, 10, 7, INK) +
    r(7, 2, 2, 1, '#e87354') + r(5, 3, 6, 2, '#c9533c') + r(3, 5, 10, 2, '#b04230') +
    r(4, 7, 8, 7, '#e8d8be') + r(4, 7, 8, 1, '#c4b095') +
    r(6, 10, 4, 4, '#6e422c') + r(7, 10, 2, 4, '#8f593b') + r(9, 12, 1, 1, '#ffd97a'),

  // Geri ok (piksel ok)
  back:
    r(6, 2, 3, 12, INK) + r(4, 4, 4, 8, INK) + r(2, 6, 4, 4, INK) + r(8, 5, 6, 6, INK) +
    r(7, 3, 1, 10, '#fff2d6') + r(5, 5, 2, 6, '#f6c268') + r(3, 7, 2, 2, '#fff2d6') +
    r(8, 6, 5, 4, '#f6c268') + r(8, 6, 5, 1, '#fff2d6'),

  // İleri ok (altın/koyu kontrastlı — altın butonlarda da net görünür!)
  arrow:
    r(7, 2, 3, 12, INK) + r(9, 4, 4, 8, INK) + r(11, 6, 3, 4, INK) + r(2, 5, 6, 6, INK) +
    r(8, 3, 1, 10, '#fff4de') + r(9, 5, 2, 6, '#f6c268') + r(11, 7, 2, 2, '#fff4de') +
    r(3, 6, 5, 4, '#f6c268') + r(3, 6, 5, 1, '#fff4de'),

  // Hilal Ay (Gece / Barınak)
  moon:
    r(5, 2, 7, 12, INK) + r(3, 4, 10, 8, INK) +
    r(6, 3, 5, 10, '#f5c76e') + r(4, 5, 6, 6, '#ffe59c') +
    r(8, 4, 4, 8, '#171d36') + r(9, 5, 4, 6, '#171d36') +
    r(5, 4, 2, 2, '#fff7d6'),

  // Gündüz Güneşi (Saat & Gündüz Göstergesi)
  sun:
    r(7, 1, 2, 2, '#f5c268') + r(7, 13, 2, 2, '#f5c268') +
    r(1, 7, 2, 2, '#f5c268') + r(13, 7, 2, 2, '#f5c268') +
    r(3, 3, 2, 2, '#e09a43') + r(11, 3, 2, 2, '#e09a43') +
    r(3, 11, 2, 2, '#e09a43') + r(11, 11, 2, 2, '#e09a43') +
    r(5, 4, 6, 8, INK) + r(4, 5, 8, 6, INK) +
    r(5, 5, 6, 6, '#f5be58') + r(6, 5, 4, 2, '#fff2ba') + r(5, 6, 2, 3, '#ffe18c'),

  // Anahtar (Zula / Oda)
  key:
    r(2, 4, 7, 7, INK) + r(8, 6, 7, 4, INK) + r(11, 9, 4, 4, INK) +
    r(3, 5, 5, 5, '#f5be58') + r(4, 6, 3, 3, '#171d36') + r(4, 5, 3, 1, '#fff0b3') +
    r(8, 7, 6, 2, '#f5be58') + r(8, 7, 6, 1, '#fff0b3') +
    r(11, 9, 1, 3, '#d98a2b') + r(13, 9, 1, 2, '#d98a2b'),

  // Müzik notası
  music:
    r(6, 2, 9, 4, INK) + r(6, 5, 3, 8, INK) + r(12, 4, 3, 7, INK) +
    r(3, 10, 6, 5, INK) + r(9, 9, 6, 5, INK) +
    r(7, 3, 7, 2, '#8af0d4') + r(7, 5, 1, 7, '#64d4b8') + r(13, 5, 1, 5, '#64d4b8') +
    r(4, 11, 4, 3, '#8af0d4') + r(5, 11, 2, 1, '#e8fff8') +
    r(10, 10, 4, 3, '#8af0d4') + r(11, 10, 2, 1, '#e8fff8'),

  // İngiliz anahtarı (Tamir)
  tool:
    r(8, 1, 6, 6, INK) + r(6, 5, 5, 5, INK) + r(3, 8, 5, 5, INK) + r(1, 11, 5, 4, INK) +
    r(9, 2, 4, 4, '#b8c8db') + r(11, 2, 2, 2, '#171d36') +
    r(7, 6, 3, 3, '#97abc2') + r(5, 8, 3, 3, '#b8c8db') + r(3, 10, 3, 3, '#7b90ab') +
    r(2, 12, 2, 2, '#d9e6f5'),

  // Oynat üçgeni
  play:
    r(4, 2, 3, 12, INK) + r(7, 4, 3, 8, INK) + r(10, 6, 3, 4, INK) +
    r(5, 3, 2, 10, '#fff4de') + r(7, 5, 2, 6, '#f6c268') + r(9, 6, 2, 4, '#ffe59c') + r(11, 7, 1, 2, '#fff4de'),

  // Duraklat
  pause:
    r(3, 2, 5, 12, INK) + r(8, 2, 5, 12, INK) +
    r(4, 3, 3, 10, '#f5be58') + r(4, 3, 1, 10, '#fff0b3') +
    r(9, 3, 3, 10, '#f5be58') + r(9, 3, 1, 10, '#fff0b3'),

  // Kapat X (piksel çarpı)
  close:
    r(2, 2, 4, 4, INK) + r(10, 2, 4, 4, INK) + r(4, 4, 8, 8, INK) + r(2, 10, 4, 4, INK) + r(10, 10, 4, 4, INK) +
    r(3, 3, 2, 2, '#ffd6c7') + r(5, 5, 2, 2, '#ff9c8a') + r(7, 7, 2, 2, '#ff9c8a') +
    r(9, 9, 2, 2, '#ff9c8a') + r(11, 11, 2, 2, '#e07264') +
    r(11, 3, 2, 2, '#ffd6c7') + r(9, 5, 2, 2, '#ff9c8a') + r(5, 9, 2, 2, '#ff9c8a') + r(3, 11, 2, 2, '#e07264'),

  // Sırt çantası
  bag:
    r(5, 1, 6, 3, INK) + r(2, 4, 12, 11, INK) +
    r(6, 2, 4, 2, '#d9a066') + r(7, 3, 2, 1, '#171d36') +
    r(3, 5, 10, 9, '#a8653c') + r(3, 5, 10, 4, '#c77f4e') + r(4, 5, 8, 1, '#e8a874') +
    r(6, 8, 4, 3, '#f5be58') + r(7, 9, 2, 1, '#fff0b3') +
    r(4, 11, 8, 2, '#82492b'),

  // Mahalle Haritası
  map:
    r(1, 3, 14, 11, INK) + r(2, 2, 12, 11, INK) +
    r(2, 4, 4, 9, '#e8d5ae') + r(6, 3, 4, 9, '#d4bc8e') + r(10, 4, 4, 9, '#e8d5ae') +
    r(3, 5, 2, 2, '#5ba888') + r(7, 5, 2, 4, '#4c82a8') + r(11, 7, 2, 3, '#5ba888') +
    r(10, 5, 2, 2, '#e65b4c'),

  // Günlük / Defter
  book:
    r(2, 2, 12, 13, INK) +
    r(3, 3, 10, 11, '#8c4438') + r(3, 3, 2, 11, '#5e2924') + r(5, 3, 8, 9, '#b55c47') +
    r(7, 5, 4, 2, '#f5be58') + r(5, 12, 8, 2, '#f2e4c9') + r(5, 13, 8, 1, '#cbb99b'),

  // Yetenek Yıldızı
  skill:
    r(6, 1, 4, 4, INK) + r(1, 5, 14, 4, INK) + r(3, 8, 10, 4, INK) + r(2, 11, 5, 4, INK) + r(9, 11, 5, 4, INK) +
    r(7, 2, 2, 4, '#fff0b3') + r(2, 6, 12, 2, '#f5be58') + r(4, 8, 8, 3, '#f5be58') +
    r(3, 11, 3, 3, '#d98a2b') + r(10, 11, 3, 3, '#d98a2b') + r(6, 6, 3, 2, '#fff5cc'),

  // Kariyer & Zirve (Altın yükseliş grafiği + taç parıltısı)
  career:
    r(1, 10, 5, 5, INK) + r(5, 7, 5, 8, INK) + r(9, 3, 6, 12, INK) +
    r(2, 11, 3, 3, '#5ba888') + r(6, 8, 3, 6, '#7ce6c4') + r(10, 4, 4, 10, '#f5be58') +
    r(10, 4, 2, 10, '#fff0b3') + r(11, 2, 2, 2, '#fff5cc'),

  // Umut Kalbi
  heart:
    r(2, 3, 5, 5, INK) + r(9, 3, 5, 5, INK) + r(1, 4, 14, 5, INK) + r(3, 8, 10, 3, INK) + r(5, 11, 6, 2, INK) + r(7, 13, 2, 2, INK) +
    r(3, 4, 4, 4, '#f06472') + r(9, 4, 4, 4, '#f06472') + r(2, 5, 12, 3, '#f06472') +
    r(4, 8, 8, 2, '#d94859') + r(6, 10, 4, 2, '#d94859') + r(7, 12, 2, 1, '#b83546') +
    r(3, 5, 2, 2, '#ffb8c2'),

  // Dayanıklılık Şimşeği
  bolt:
    r(7, 1, 5, 5, INK) + r(3, 5, 10, 5, INK) + r(5, 9, 6, 5, INK) + r(4, 13, 4, 2, INK) +
    r(8, 2, 3, 4, '#9df5be') + r(4, 6, 8, 3, '#6bd99b') + r(6, 9, 4, 4, '#47b87d') +
    r(5, 13, 2, 1, '#6bd99b') + r(7, 3, 2, 3, '#e8fff0'),

  // Sıcaklık Alevi
  heat:
    r(7, 1, 3, 4, INK) + r(4, 4, 8, 5, INK) + r(3, 7, 10, 6, INK) + r(5, 13, 6, 2, INK) +
    r(7, 2, 2, 3, '#ff9842') + r(5, 5, 6, 7, '#f26a36') + r(4, 8, 8, 4, '#ff9842') +
    r(6, 7, 4, 5, '#ffd466') + r(7, 9, 2, 3, '#fff5cc'),

  // Hijyen Su Damlası
  water:
    r(7, 1, 2, 3, INK) + r(5, 4, 6, 4, INK) + r(3, 7, 10, 6, INK) + r(5, 13, 6, 2, INK) +
    r(7, 2, 2, 3, '#8be2ff') + r(6, 5, 4, 3, '#58b8e8') + r(4, 8, 8, 4, '#48a4db') +
    r(6, 12, 4, 2, '#3483b8') + r(5, 8, 2, 3, '#c7f2ff'),

  // Açlık Sıcak Çorba Kasesi
  food:
    r(5, 1, 2, 3, '#fff0c4', 0.8) + r(9, 1, 2, 3, '#fff0c4', 0.8) +
    r(1, 6, 14, 4, INK) + r(2, 9, 12, 4, INK) + r(4, 13, 8, 2, INK) +
    r(2, 7, 12, 2, '#f5aa53') + r(3, 9, 10, 3, '#c76838') + r(4, 9, 3, 2, '#e88d56') +
    r(5, 13, 6, 1, '#8c4427'),

  // Ses Açık
  sound:
    r(2, 5, 4, 6, INK) + r(5, 3, 5, 10, INK) + r(11, 4, 2, 8, INK) + r(13, 3, 2, 10, INK) +
    r(3, 6, 3, 4, '#b8c8db') + r(6, 4, 3, 8, '#dce8f5') + r(6, 4, 1, 8, '#8fa3ba') +
    r(11, 6, 1, 4, '#7ce6c4') + r(13, 4, 1, 8, '#7ce6c4'),

  // Ses Kapalı
  mute:
    r(2, 5, 4, 6, INK) + r(5, 3, 5, 10, INK) + r(10, 5, 5, 6, INK) +
    r(3, 6, 3, 4, '#8fa3ba') + r(6, 4, 3, 8, '#a6b7cc') +
    r(11, 6, 1, 1, '#ff9c8a') + r(13, 6, 1, 1, '#ff9c8a') + r(12, 7, 1, 2, '#ff9c8a') +
    r(11, 9, 1, 1, '#ff9c8a') + r(13, 9, 1, 1, '#ff9c8a'),

  // Ayarlar Dişlisi
  settings:
    r(6, 1, 4, 14, INK) + r(1, 6, 14, 4, INK) + r(3, 3, 10, 10, INK) +
    r(7, 2, 2, 12, '#9db2c9') + r(2, 7, 12, 2, '#9db2c9') + r(4, 4, 8, 8, '#b8cbe0') +
    r(5, 5, 6, 6, '#7f95ad') + r(6, 6, 4, 4, '#14192e') + r(5, 4, 3, 1, '#e6f0fa'),

  // Kartonla Uyuma (Z z + karton)
  sleep:
    r(1, 9, 14, 6, INK) + r(2, 10, 12, 4, '#b88556') + r(2, 10, 12, 1, '#e0b182') + r(4, 12, 8, 1, '#7a5234') +
    r(3, 2, 6, 5, INK) + r(4, 3, 4, 1, '#ffe69c') + r(6, 4, 1, 1, '#ffe69c') + r(5, 5, 1, 1, '#ffe69c') + r(4, 6, 4, 1, '#ffe69c') +
    r(9, 4, 5, 4, INK) + r(10, 5, 3, 1, '#9cf0d6') + r(11, 6, 1, 1, '#9cf0d6') + r(10, 7, 3, 1, '#9cf0d6'),

  // Çöp Kutusu (Karıştır)
  trash:
    r(2, 3, 12, 3, INK) + r(5, 1, 6, 3, INK) + r(3, 5, 10, 10, INK) +
    r(6, 2, 4, 1, '#8ca8b5') + r(3, 4, 10, 1, '#6d8a96') +
    r(4, 6, 8, 8, '#466470') + r(5, 7, 1, 6, '#273a42') + r(7, 7, 2, 6, '#273a42') + r(10, 7, 1, 6, '#273a42') +
    r(4, 6, 8, 1, '#7ea0ad'),

  // Diyalog Göz / Metin
  eye:
    r(3, 3, 10, 10, INK) + r(1, 5, 14, 6, INK) +
    r(2, 6, 12, 4, '#f2e8d5') + r(4, 4, 8, 8, '#f2e8d5') +
    r(6, 6, 4, 4, '#3a6e8c') + r(7, 7, 2, 2, '#14192e') + r(6, 6, 1, 1, '#ffffff'),

  // Palto
  coat:
    r(4, 2, 8, 13, INK) + r(1, 4, 14, 8, INK) +
    r(5, 3, 6, 11, '#2f727a') + r(2, 5, 3, 6, '#235961') + r(11, 5, 3, 6, '#235961') +
    r(6, 3, 4, 3, '#f2b85c') + r(7, 7, 2, 6, '#1a424a') + r(8, 7, 1, 1, '#f5c268') + r(8, 10, 1, 1, '#f5c268'),

  // Ayakkabı / Bot
  boots:
    r(4, 2, 6, 12, INK) + r(3, 9, 11, 6, INK) +
    r(5, 3, 4, 8, '#8c5338') + r(5, 3, 4, 2, '#b87650') + r(4, 10, 9, 3, '#75432c') +
    r(4, 13, 9, 1, '#261e24') + r(9, 10, 3, 2, '#a86948'),

  // Bere
  beanie:
    r(5, 2, 6, 3, INK) + r(3, 4, 10, 7, INK) + r(2, 9, 12, 5, INK) +
    r(6, 3, 4, 2, '#eb7242') + r(4, 5, 8, 5, '#c44238') + r(5, 5, 4, 2, '#eb7242') +
    r(3, 10, 10, 3, '#f07443') + r(5, 10, 1, 3, '#b83d35') + r(8, 10, 1, 3, '#b83d35') + r(11, 10, 1, 3, '#b83d35'),

  // Battaniye
  blanket:
    r(2, 3, 12, 11, INK) +
    r(3, 4, 10, 9, '#4c758a') + r(3, 4, 10, 3, '#6e9bb0') +
    r(3, 7, 10, 2, '#d99848') + r(3, 10, 10, 2, '#345466') +
    r(4, 13, 2, 1, '#f2e0c4') + r(7, 13, 2, 1, '#f2e0c4') + r(10, 13, 2, 1, '#f2e0c4'),

  // Radyo (hava tahmini / bildirim — ham emoji yerine!)
  radio:
    r(11, 1, 2, 4, INK) + r(12, 1, 1, 3, '#b8cadb') +
    r(2, 4, 12, 10, INK) + r(3, 5, 10, 8, '#54463e') + r(3, 5, 10, 2, '#7d685c') +
    r(4, 8, 5, 4, '#1b2230') + r(5, 9, 3, 2, '#4c5c75') + r(10, 8, 2, 2, '#e0b35e') + r(10, 11, 2, 1, '#6ec4b0'),

  // Uyarı üçgeni (ham ⚠ yerine)
  warn:
    r(7, 1, 2, 3, INK) + r(5, 3, 6, 4, INK) + r(3, 6, 10, 4, INK) + r(1, 9, 14, 5, INK) +
    r(7, 2, 2, 2, '#f0b854') + r(5, 4, 6, 3, '#e89d3c') + r(3, 7, 10, 3, '#d97834') + r(2, 10, 12, 3, '#c75832') +
    r(7, 5, 2, 4, '#120e17') + r(7, 10, 2, 2, '#120e17'),

  // Onay işareti (ham ✓ yerine)
  check:
    r(11, 3, 4, 4, INK) + r(9, 5, 4, 4, INK) + r(7, 7, 4, 4, INK) + r(5, 9, 4, 4, INK) + r(2, 7, 4, 4, INK) +
    r(12, 4, 2, 2, '#9cf0d4') + r(10, 6, 2, 2, '#6ec9ad') + r(8, 8, 2, 2, '#6ec9ad') + r(6, 10, 2, 2, '#4ba38b') + r(3, 8, 3, 2, '#6ec9ad')
} as const

// 20 eşyanın tamamı için benzersiz 16×16 çok tonlu piksel art sprite'lar (0..19)
const itemSprites: readonly string[] = [
  // 0 Simit (altın halka + susam)
  r(4, 2, 8, 12, INK) + r(2, 4, 12, 8, INK) +
  r(5, 3, 6, 10, '#c97228') + r(3, 5, 10, 6, '#e08e36') +
  r(6, 6, 4, 4, INK) + r(7, 7, 2, 2, '#14192e') +
  r(5, 4, 1, 1, '#fff0c4') + r(9, 4, 1, 1, '#fff0c4') + r(4, 8, 1, 1, '#fff0c4') + r(11, 7, 1, 1, '#fff0c4') + r(8, 11, 1, 1, '#fff0c4'),

  // 1 Ekmek (taze somun)
  r(2, 5, 12, 8, INK) + r(4, 3, 8, 3, INK) +
  r(3, 6, 10, 6, '#c77a38') + r(5, 4, 6, 3, '#e8a254') + r(4, 6, 8, 2, '#e8a254') +
  r(5, 5, 2, 2, '#fff0c4') + r(8, 5, 2, 2, '#fff0c4') + r(3, 10, 10, 2, '#915022'),

  // 2 Çorba
  pixelSprites.food,

  // 3 Metal hurda (çelik plaka + perçinler)
  r(2, 3, 12, 10, INK) +
  r(3, 4, 10, 8, '#7e93a8') + r(3, 4, 10, 2, '#b8cadb') + r(3, 10, 10, 2, '#4e6073') +
  r(4, 5, 1, 1, '#e8f3ff') + r(11, 5, 1, 1, '#e8f3ff') + r(4, 10, 1, 1, '#26303d') + r(11, 10, 1, 1, '#26303d') +
  r(6, 7, 4, 2, '#5a6f85'),

  // 4 Kâğıt (gazete / kâğıt destesi)
  r(2, 3, 12, 11, INK) +
  r(3, 4, 10, 9, '#d4c9b2') + r(3, 4, 10, 7, '#f0e6d2') +
  r(5, 5, 6, 1, '#5a687a') + r(5, 7, 4, 1, '#8591a1') + r(5, 9, 6, 1, '#8591a1') + r(3, 12, 10, 1, '#a89d88'),

  // 5 Elektronik hurda (yeşil devre kartı + altın pinler)
  r(2, 2, 12, 12, INK) +
  r(3, 3, 10, 10, '#2a6e54') + r(3, 3, 10, 2, '#449c79') +
  r(5, 5, 4, 4, '#1b2230') + r(10, 5, 2, 2, '#f5c268') + r(10, 9, 2, 2, '#d95448') +
  r(4, 11, 2, 2, '#f5c268') + r(7, 11, 2, 2, '#f5c268') + r(10, 11, 2, 2, '#f5c268'),

  // 6 Ahşap (kereste tahta)
  r(1, 5, 14, 7, INK) +
  r(2, 6, 12, 5, '#9e6238') + r(2, 6, 12, 2, '#c78550') + r(2, 10, 12, 1, '#6e4023') +
  r(4, 8, 4, 1, '#784828') + r(10, 7, 3, 1, '#784828'),

  // 7 Bant (gümüş koli/tamir bandı rulosu!)
  r(4, 2, 8, 12, INK) + r(2, 4, 12, 8, INK) +
  r(5, 3, 6, 10, '#a6b8cc') + r(3, 5, 10, 6, '#ccd9e8') + r(5, 3, 4, 2, '#ffffff') +
  r(6, 6, 4, 4, '#7a5234') + r(7, 7, 2, 2, '#14192e'),

  // 8 Tel (sarılmış bakır tel kangalı!)
  r(3, 2, 10, 12, INK) + r(2, 4, 12, 8, INK) +
  r(4, 3, 8, 10, '#cf763c') + r(3, 5, 10, 6, '#e89554') + r(5, 4, 6, 8, '#9e5026') +
  r(6, 5, 4, 6, '#14192e') + r(11, 10, 3, 2, '#e89554') + r(13, 11, 2, 2, '#ffbe7d'),

  // 9 Şemsiye (kırmızı katlanır şemsiye)
  r(6, 1, 4, 3, INK) + r(3, 3, 10, 5, INK) + r(1, 5, 14, 4, INK) + r(7, 8, 2, 7, INK) + r(5, 13, 4, 2, INK) +
  r(4, 4, 8, 4, '#c7404e') + r(2, 6, 12, 2, '#a32e3c') + r(5, 4, 4, 2, '#eb6a74') +
  r(7, 9, 1, 5, '#d4c2a3') + r(6, 13, 2, 1, '#8c5332'),

  // 10 El radyosu (retro hoparlör + anten)
  r(11, 1, 2, 5, INK) + r(12, 1, 1, 4, '#b8cadb') +
  r(2, 5, 12, 9, INK) + r(3, 6, 10, 7, '#5c4a3e') + r(3, 6, 10, 2, '#87705e') +
  r(4, 8, 5, 4, '#242938') + r(5, 9, 3, 2, '#4e5b73') + r(10, 8, 2, 2, '#f5c268') + r(10, 11, 2, 1, '#7ce6c4'),

  // 11 Gitar (akustik gitar)
  r(10, 1, 5, 5, INK) + r(7, 4, 5, 5, INK) + r(2, 7, 9, 8, INK) +
  r(11, 2, 3, 2, '#7a4526') + r(8, 5, 3, 3, '#a66538') +
  r(3, 8, 7, 6, '#cf7d38') + r(4, 8, 5, 2, '#eba057') + r(5, 10, 3, 3, '#2b160e') + r(6, 11, 1, 1, '#f5c268'),

  // 12 Isıtıcı soba (kızgın rezistanslı piksel soba)
  r(2, 3, 12, 11, INK) +
  r(3, 4, 10, 9, '#4a5568') + r(3, 4, 10, 2, '#74849c') +
  r(4, 6, 8, 5, '#291514') + r(5, 7, 6, 1, '#ff7733') + r(5, 9, 6, 1, '#ffbf47') +
  r(4, 12, 2, 1, '#ff594a'),

  // 13 Alet çantası (kırmızı çelik usta çantası!)
  r(5, 2, 6, 3, INK) + r(1, 4, 14, 10, INK) +
  r(6, 3, 4, 1, '#b8cadb') + r(2, 5, 12, 8, '#b83c38') + r(2, 5, 12, 3, '#db5a4c') +
  r(2, 8, 12, 1, '#6e2124') + r(6, 7, 4, 3, '#f5c268') + r(7, 8, 2, 1, '#fff0b3'),

  // 14 Kırık gitar
  r(9, 1, 5, 5, INK) + r(2, 7, 9, 8, INK) +
  r(10, 2, 3, 3, '#7a4526') + r(3, 8, 7, 6, '#9c5c30') + r(5, 9, 2, 4, '#14192e') + r(6, 8, 1, 5, '#ff9c8a'),

  // 15 Termos (çelik sıcak çay termosu)
  r(5, 1, 6, 14, INK) +
  r(6, 2, 4, 3, '#c7463e') + r(6, 5, 4, 9, '#93a9bf') + r(6, 5, 2, 9, '#d6e5f2') + r(6, 8, 4, 2, '#2d3c4d'),

  // 16 Su şişesi (parlak mavi pet şişe)
  r(6, 1, 4, 3, INK) + r(4, 4, 8, 11, INK) +
  r(7, 2, 2, 2, '#3a88c7') + r(5, 5, 6, 9, '#5cb9eb') + r(6, 5, 2, 8, '#b8ebff') + r(5, 8, 6, 3, '#f0f7fc'),

  // 17 Mendil paketi (temiz beyaz mendil paketi)
  r(2, 4, 12, 9, INK) +
  r(3, 5, 10, 7, '#dceaf5') + r(3, 5, 10, 3, '#ffffff') + r(5, 7, 6, 3, '#63b4d9') + r(6, 8, 4, 1, '#ffffff'),

  // 18 Karton tabela (el yazılı sokak tabelası)
  r(1, 3, 14, 10, INK) +
  r(2, 4, 12, 8, '#ba895b') + r(2, 4, 12, 1, '#e0b384') +
  r(4, 6, 8, 1, '#3b2416') + r(4, 8, 6, 1, '#3b2416') + r(4, 10, 7, 1, '#593824'),

  // 19 Karton (katlı oluklu karton kutu — yatak & yakıt!)
  r(1, 3, 14, 11, INK) +
  r(2, 4, 12, 9, '#a67449') + r(2, 4, 12, 3, '#cc9866') + r(2, 7, 12, 1, '#6e492b') +
  r(7, 4, 2, 6, '#e0c699') + r(3, 10, 10, 1, '#7d5434'),

  // 20 Bayat yemek (kâğıda sarılı bayat poğaça/ekmek — yeşilimsi uyarı tonu)
  r(2, 5, 12, 8, INK) + r(4, 3, 8, 3, INK) +
  r(3, 6, 10, 6, '#9e845c') + r(5, 4, 6, 3, '#b8a074') +
  r(4, 7, 2, 2, '#698a56') + r(9, 8, 2, 2, '#698a56') + r(3, 10, 10, 2, '#6b563c'),

  // 21 Muşamba örtü (su geçirmez mavi branda rulosu)
  r(2, 3, 12, 10, INK) +
  r(3, 4, 10, 8, '#2c6d99') + r(3, 4, 10, 2, '#62b3e3') + r(3, 9, 10, 3, '#1d4c6e') +
  r(5, 6, 2, 2, '#a3dcff') + r(10, 6, 2, 2, '#a3dcff'),

  // 22 İş eldiveni (kalın deri/sarı koruyucu iş eldiveni)
  r(3, 3, 10, 11, INK) + r(2, 6, 3, 5, INK) +
  r(4, 4, 8, 9, '#d98f32') + r(3, 7, 2, 3, '#d98f32') + r(4, 4, 8, 2, '#f7be5e') +
  r(4, 11, 8, 2, '#3c4c63') + r(6, 4, 1, 4, INK) + r(9, 4, 1, 4, INK),

  // 23 Kömür torbası (ağır siyah-korlu kömür çuvalı)
  r(4, 2, 8, 3, INK) + r(2, 4, 12, 10, INK) +
  r(5, 3, 6, 1, '#8c694c') + r(3, 5, 10, 8, '#303442') + r(4, 5, 4, 7, '#495063') +
  r(6, 8, 3, 3, '#171924') + r(9, 9, 2, 2, '#ff7733') + r(5, 5, 6, 1, '#c79256'),

  // 24 Uyku tulumu (sıcak rulo kamp uyku tulumu)
  r(2, 3, 12, 10, INK) +
  r(3, 4, 10, 8, '#2f6e59') + r(3, 4, 10, 3, '#4fa887') + r(3, 10, 10, 2, '#1c473b') +
  r(5, 4, 2, 8, '#1a2033') + r(9, 4, 2, 8, '#1a2033') + r(5, 6, 2, 2, '#f5c268') + r(9, 6, 2, 2, '#f5c268'),

  // 25 Çekçek arabası (hurdacı el arabası — yüksek taşıma kapasitesi!)
  r(1, 2, 3, 9, INK) + r(3, 4, 11, 7, INK) + r(4, 11, 4, 4, INK) + r(10, 11, 4, 4, INK) +
  r(2, 3, 1, 7, '#a6b8cc') + r(4, 5, 9, 5, '#46647a') + r(5, 6, 3, 3, '#cc9866') + r(9, 6, 3, 3, '#7ea89c') +
  r(5, 12, 2, 2, '#f5c268') + r(11, 12, 2, 2, '#f5c268')
]

// Yüksek detaylı 48×48 piksel PNG envanter & ekipman eşleştirmeleri
const hiResItemPng: Partial<Record<number, string>> = {
  1: 'ekmek.png',
  2: 'sicak_corba.png',
  3: 'hurda_metal.png',
  4: 'gazete_kagidi.png',
  16: 'su_sisesi.png',
  19: 'karton_kutu.png'
}

export function itemIcon(index: number) {
  const png = hiResItemPng[index]
  if (png) {
    return `<img class="uiIcon pixelArtIcon itemSprite itemPng" src="./assets/sprites/items/${png}" alt="" decoding="async" aria-hidden="true">`
  }
  const body = itemSprites[index] ?? pixelSprites.bag
  return `<svg class="uiIcon pixelArtIcon itemSprite" viewBox="0 0 16 16" shape-rendering="crispEdges" aria-hidden="true">${body}</svg>`
}

export function gearIcon(index: number) {
  if (index === 0) {
    return `<img class="uiIcon pixelArtIcon itemPng" src="./assets/sprites/items/kislik_mont.png" alt="" decoding="async" aria-hidden="true">`
  }
  const key = (['coat', 'boots', 'beanie', 'blanket'] as const)[index] ?? 'coat'
  return pixelIcon(key)
}

/** 16×16 Canlı Hava Durumu Piksel İkonları (0 Bulutlu, 1 Sağanak, 2 Sulusepken, 3 Kar Fırtınası) */
export function weatherIcon(kind: number) {
  const cloud =
    r(4, 3, 7, 5, INK) + r(2, 5, 12, 5, INK) +
    r(5, 4, 5, 4, '#b8cadb') + r(3, 6, 10, 3, '#8fa3b8') + r(5, 4, 4, 1, '#e8f3ff')
  let extra = ''
  if (kind === 1) {
    extra = r(4, 11, 1, 3, '#7cc8ff') + r(8, 12, 1, 3, '#7cc8ff') + r(11, 11, 1, 3, '#a8dcff')
  } else if (kind === 2) {
    extra = r(4, 11, 1, 3, '#7cc8ff') + r(8, 11, 2, 2, '#ffffff') + r(12, 12, 1, 2, '#a8dcff')
  } else if (kind >= 3) {
    extra = r(4, 11, 2, 2, '#ffffff') + r(8, 13, 2, 2, '#d8f0ff') + r(11, 11, 2, 2, '#ffffff')
  }
  return `<svg class="uiIcon pixelArtIcon weatherMini" viewBox="0 0 16 16" shape-rendering="crispEdges" aria-hidden="true">${cloud}${extra}</svg>`
}

export type PixelIcon = keyof typeof pixelSprites

export function pixelIcon(k: PixelIcon) {
  return `<svg class="uiIcon pixelArtIcon" viewBox="0 0 16 16" shape-rendering="crispEdges" aria-hidden="true">${pixelSprites[k]}</svg>`
}

/** Ana Menü "SON KURUŞ" için el yapımı chunky piksel Galata Kulesi & Boğaz pirinç arması */
export function titleCrest() {
  return `<svg class="titleCrest" viewBox="0 0 180 22" shape-rendering="crispEdges" aria-hidden="true">
    ${r(0, 10, 62, 4, '#0b0c15')}${r(118, 10, 62, 4, '#0b0c15')}
    ${r(2, 11, 58, 2, '#de9f44')}${r(120, 11, 58, 2, '#de9f44')}
    ${r(4, 11, 54, 1, '#f9dc94')}${r(122, 11, 54, 1, '#f9dc94')}
    ${r(54, 8, 8, 8, '#0b0c15')}${r(118, 8, 8, 8, '#0b0c15')}
    ${r(56, 10, 4, 4, '#3d8b87')}${r(120, 10, 4, 4, '#3d8b87')}
    ${r(56, 10, 2, 2, '#82ded0')}${r(120, 10, 2, 2, '#82ded0')}
    ${r(64, 4, 52, 16, '#0b0c15')}
    ${r(66, 6, 48, 12, '#1e2236')}
    ${r(66, 6, 48, 1, '#f5ce78')}${r(66, 17, 48, 1, '#7a4419')}
    ${r(68, 13, 44, 3, '#1e4652')}${r(70, 14, 12, 1, '#55a6a6')}${r(98, 14, 12, 1, '#55a6a6')}
    ${r(70, 10, 10, 3, '#2d3452')}${r(73, 8, 4, 2, '#2d3452')}${r(74, 11, 2, 1, '#f5ce78')}
    ${r(100, 10, 10, 3, '#2d3452')}${r(103, 8, 4, 2, '#2d3452')}${r(104, 11, 2, 1, '#f5ce78')}
    ${r(84, 1, 12, 19, '#0b0c15')}${r(86, 5, 8, 13, '#d9963b')}${r(86, 5, 3, 13, '#f0be67')}
    ${r(87, 3, 6, 2, '#7a4118')}${r(88, 2, 4, 1, '#f9dc94')}${r(89, 1, 2, 1, '#fff5d1')}
    ${r(88, 7, 4, 3, '#0b0c15')}${r(89, 7, 2, 3, '#fff0b8')}
    ${r(88, 12, 4, 2, '#7a4118')}${r(89, 12, 2, 2, '#ffdf85')}
  </svg>`
}

/** "Nereden başlıyorsun?" onay ekranı için 192×56 yüksek detaylı HD piksel İstanbul gece iskelesi panoraması */
export function journeyVignette() {
  let s = ''
  // 1) Çok bantlı İstanbul gece gökyüzü + yıldızlar + dolunay halesi
  s += r(0, 0, 192, 12, '#0d1229') + r(0, 12, 192, 10, '#1b1d3d') + r(0, 22, 192, 10, '#36274a') + r(0, 32, 192, 5, '#593652')
  // Dither şeritleri
  for (let x = 0; x < 192; x += 4) {
    s += r(x, 11, 2, 1, '#1b1d3d') + r(x + 2, 21, 2, 1, '#36274a') + r(x, 31, 2, 1, '#593652')
  }
  // Yıldızlar
  for (const [sx, sy] of [[14, 5], [32, 9], [52, 4], [74, 8], [118, 6], [144, 4], [168, 9], [182, 5]]) {
    s += r(sx, sy, 1, 1, '#ffe7b3', 0.85)
  }
  // Kraterli dolunay (kare kutu hale yok!) + dither kümülüs bulutlar
  s += r(137, 8, 6, 8, '#dce8f5') + r(136, 9, 8, 6, '#dce8f5') + r(137, 8, 4, 5, '#f2f7ff')
  s += r(139, 10, 2, 2, '#b3c4db') + r(137, 13, 2, 1, '#b3c4db')
  s += r(112, 12, 18, 4, '#242942') + r(115, 10, 12, 3, '#3c4466') + r(117, 10, 8, 1, '#7c89ad')
  s += r(148, 14, 20, 4, '#242942') + r(152, 12, 12, 3, '#3c4466') + r(154, 12, 7, 1, '#a89eb0')

  // 2) Karşı kıyı: Süleymaniye Camii, Boğaz Köprüsü & Galata Kulesi silüeti
  // Boğaz Köprüsü (sol)
  s += r(18, 18, 2, 18, '#171933') + r(46, 18, 2, 18, '#171933')
  s += r(18, 17, 2, 1, '#ff594a') + r(46, 17, 2, 1, '#ff594a')
  s += r(6, 30, 54, 1, '#171933')
  for (let x = 8; x <= 58; x += 4) s += r(x, 29, 1, 1, '#ffd07a')
  // Cami silüeti (orta-sol)
  s += r(68, 26, 22, 10, '#181a33') + r(73, 21, 12, 6, '#232542') + r(76, 19, 6, 3, '#2d2f52') + r(79, 17, 1, 2, '#f5be58')
  s += r(65, 15, 2, 21, '#181a33') + r(91, 15, 2, 21, '#181a33') + r(65, 20, 2, 1, '#ffcf78') + r(91, 20, 2, 1, '#ffcf78')
  // Galata Kulesi (orta-sağ)
  s += r(158, 16, 10, 20, '#1d1e38') + r(159, 16, 4, 20, '#2c2e4f')
  s += r(157, 14, 12, 2, '#17182e') + r(159, 10, 8, 4, '#1d1e38') + r(161, 7, 4, 3, '#2c2e4f') + r(162, 5, 2, 2, '#f5be58')
  s += r(159, 14, 2, 2, '#ffcf78') + r(163, 14, 2, 2, '#fff0b3') + r(166, 14, 2, 2, '#ffcf78')

  // 3) Boğaz suyu & altın yakamoz + Şehir Hatları vapuru
  s += r(0, 35, 192, 10, '#162c42') + r(0, 35, 192, 2, '#22425e')
  for (let i = 0; i < 6; i++) s += r(134 - i * 2, 36 + i, 12 + i * 3, 1, i % 2 ? '#ffd985' : '#e09a4c', 0.65)
  // Vapur
  s += r(106, 34, 22, 3, '#f2e8d2') + r(108, 37, 18, 1, '#a63c38') + r(112, 31, 10, 3, '#f2e8d2')
  s += r(114, 29, 2, 3, '#e09838') + r(118, 29, 2, 3, '#e09838')
  s += r(109, 35, 2, 1, '#ffd066') + r(114, 35, 2, 1, '#ffd066') + r(119, 35, 2, 1, '#ffd066')

  // 4) İskele korkuluğu, Arnavut kaldırımı, sıcak ferforje sokak lambası & Tekir kedi
  s += r(0, 44, 192, 12, '#1d2238') + r(0, 44, 192, 2, '#4c5775')
  for (let x = 4; x < 192; x += 14) {
    s += r(x, 39, 2, 6, '#0b0e1c') + r(x, 39, 2, 1, '#f5be58')
  }
  s += r(0, 40, 192, 1, '#0b0e1c') + r(0, 43, 192, 1, '#0b0e1c')

  // Sol kıyı binası sıcak fırıncı pencereleri
  s += r(0, 22, 30, 23, '#101426') + r(1, 23, 28, 21, '#2d3f54')
  s += r(4, 27, 8, 9, '#ffbf5e') + r(5, 28, 6, 5, '#fff0bf') + r(16, 27, 8, 9, '#ffbf5e') + r(17, 28, 6, 5, '#fff0bf')
  s += r(0, 39, 30, 5, '#8c3d30')

  // Orta ferforje İstanbul sokak lambası + kademeli üçgen düşüşlü ölçülü sodyum ışığı
  for (let row = 0; row < 5; row++) {
    const sw = 10 + row * 5
    s += r(96 - Math.floor(sw / 2), 18 + row * 5, sw, 5, '#e8bd6b', Number((0.08 - row * 0.012).toFixed(3)))
  }
  s += r(95, 17, 2, 29, '#0b0e1c') + r(96, 17, 1, 28, '#5a6b87')
  s += r(93, 43, 6, 4, '#0b0e1c')
  s += r(92, 11, 8, 7, '#0b0e1c') + r(93, 12, 6, 5, '#ffdf8c') + r(94, 13, 4, 3, '#fff9de')
  s += r(91, 10, 10, 2, '#0b0e1c') + r(94, 9, 4, 1, '#f5be58')

  // Lamba altında oturan küçük turuncu Tekir kedi
  s += r(103, 41, 5, 4, '#0b0e1c') + r(104, 42, 3, 3, '#d98448') + r(105, 40, 3, 2, '#d98448') + r(107, 41, 1, 1, '#fff0c4')
  s += r(101, 42, 2, 1, '#b56335')

  // Islak taş yansımaları ve ince yağmur damlaları
  s += r(6, 48, 20, 1, '#ffcf78', 0.45) + r(10, 51, 14, 1, '#ffcf78', 0.3)
  s += r(88, 48, 16, 1, '#ffe59c', 0.65) + r(85, 51, 22, 1, '#ffcf78', 0.4) + r(91, 53, 10, 1, '#ffe59c', 0.3)
  for (const [rx, ry] of [[24, 14], [48, 26], [70, 12], [110, 20], [128, 28], [150, 18], [176, 24]]) {
    s += r(rx, ry, 1, 4, '#cfe6ff', 0.42)
  }

  return `<svg class="journeyArt" viewBox="0 0 192 56" shape-rendering="crispEdges" aria-hidden="true">${s}</svg>`
}

/** 4 başlangıç geçmişi için 48×48 el yapımı, atmosferik HD piksel art sahne kartı */
export function originArt(index: number) {
  let s = ''
  if (index === 0) {
    // 0: İflas Eden Tamirci — kepenkli atölye, kaz boynu lamba, İngiliz anahtarı & yağmur
    s += r(0, 0, 48, 28, '#131a29') + r(0, 28, 48, 20, '#1c2233')
    s += r(4, 7, 40, 24, '#0b0f1a') + r(6, 9, 36, 20, '#2c394d')
    for (let y = 11; y <= 27; y += 3) s += r(6, y, 36, 1, '#1d2738') + r(6, y + 1, 36, 1, '#3b4b63', 0.45)
    // Kaz boynu sıcak atölye lambası
    s += r(20, 3, 8, 3, '#171d29') + r(21, 5, 6, 2, '#f0ca7d') + r(16, 6, 16, 9, '#e8a84a', 0.14)
    // Tamirci gövde, kasket & anahtar
    s += r(15, 25, 16, 21, INK) + r(16, 26, 14, 20, '#345746') + r(16, 26, 5, 18, '#4e7d65') + r(25, 27, 5, 19, '#223b30')
    s += r(18, 26, 10, 4, '#c78c3c')
    s += r(17, 14, 12, 12, INK) + r(18, 15, 10, 10, '#e0a57c') + r(18, 15, 4, 6, '#f2be96') + r(25, 16, 3, 8, '#b87d58')
    s += r(16, 12, 14, 4, '#243140') + r(15, 15, 16, 2, '#141c26')
    s += r(21, 19, 2, 2, INK) + r(25, 19, 2, 2, INK) + r(22, 22, 4, 1, '#854e40')
    // Çelik İngiliz anahtarı
    s += r(32, 25, 5, 13, INK) + r(33, 26, 3, 11, '#a8bacd') + r(30, 21, 9, 5, INK) + r(31, 22, 7, 3, '#d4e2f0') + r(33, 22, 3, 2, '#131a29')
  } else if (index === 1) {
    // 1: Sokak Müzisyeni — ferforje lamba altı, akustik gitar, akşam göğü & müzik notaları
    s += r(0, 0, 48, 29, '#191429') + r(0, 15, 48, 14, '#2b203b') + r(0, 29, 48, 19, '#151826')
    for (let x = 0; x < 48; x += 4) s += r(x, 14, 2, 1, '#2b203b') + r(x + 2, 28, 2, 1, '#151826')
    // Sokak lambası
    s += r(35, 6, 7, 7, INK) + r(36, 7, 5, 5, '#f2d38a') + r(33, 4, 11, 11, '#e6a84c', 0.16)
    s += r(38, 13, 2, 30, '#2a3045')
    // Gitarist & akustik gitar
    s += r(12, 25, 17, 21, INK) + r(13, 26, 15, 20, '#4f355e') + r(13, 26, 5, 16, '#704d82') + r(13, 26, 15, 3, '#cfa055')
    s += r(15, 14, 12, 12, INK) + r(16, 15, 10, 10, '#ebb58e') + r(16, 15, 4, 6, '#fad0af')
    s += r(14, 12, 14, 5, '#3b1f26') + r(14, 15, 3, 8, '#3b1f26')
    s += r(19, 19, 2, 2, INK) + r(23, 19, 2, 2, INK)
    // Akustik gitar gövdesi ve sapı
    s += r(16, 32, 15, 10, INK) + r(17, 33, 13, 8, '#bd6e33') + r(18, 34, 5, 4, '#de8d49') + r(22, 35, 3, 3, '#24120c')
    s += r(30, 30, 11, 3, INK) + r(31, 31, 9, 1, '#854c24')
    // Süzülen notalar
    s += r(6, 9, 2, 7, '#70ccb3') + r(4, 14, 4, 3, '#70ccb3') + r(8, 8, 6, 2, '#70ccb3')
    s += r(27, 10, 2, 5, '#e8c47c') + r(25, 13, 4, 2, '#e8c47c')
  } else if (index === 2) {
    // 2: Kentsel Dönüşümzede — yıkım/apartman silüeti, omuzda sıcak battaniye, çelik termos & evrak dosyası
    s += r(0, 0, 48, 22, '#131d33') + r(0, 22, 48, 12, '#1c2b42') + r(0, 34, 48, 14, '#131826')
    for (let x = 0; x < 48; x += 4) s += r(x, 21, 2, 1, '#1c2b42')
    // Eski mahalle apartmanı & akşam pencereleri
    s += r(2, 9, 14, 25, '#1b2236') + r(4, 13, 3, 3, '#e8be6b') + r(10, 13, 3, 3, '#d98a4a') + r(4, 20, 3, 3, '#e8be6b')
    s += r(34, 13, 12, 21, '#181f33') + r(36, 16, 3, 3, '#e8be6b') + r(41, 21, 3, 3, '#cfa055')
    // Karakter + omuzda mavi-altın battaniye
    s += r(15, 24, 17, 22, INK) + r(16, 25, 15, 21, '#2a5f66') + r(16, 25, 15, 7, '#4c758a') + r(16, 29, 15, 2, '#d99848')
    s += r(18, 13, 11, 12, INK) + r(19, 14, 9, 10, '#edb993') + r(19, 14, 4, 5, '#fad4b4')
    s += r(17, 10, 13, 5, '#b83d33') + r(18, 10, 7, 2, '#db654b')
    s += r(21, 18, 2, 2, INK) + r(25, 18, 2, 2, INK)
    // Çelik termos (sol) & evrak dosyası (sağ)
    s += r(7, 30, 6, 13, INK) + r(8, 31, 4, 2, '#c7463e') + r(8, 33, 4, 9, '#93a9bf') + r(8, 33, 2, 9, '#d6e5f2')
    s += r(33, 30, 10, 13, INK) + r(34, 31, 8, 11, '#d9c298') + r(35, 33, 6, 1, '#5a4332') + r(35, 36, 5, 1, '#5a4332') + r(35, 39, 6, 1, '#8c3c35')
  } else {
    // 3: Mevsimlik İşçi — şafak gökyüzü, şantiye vinci, reflektörlü iş yeleği, baret & taşıma kasası
    s += r(0, 0, 48, 16, '#221c33') + r(0, 16, 48, 14, '#593b4a') + r(0, 30, 48, 18, '#161b29')
    for (let x = 0; x < 48; x += 4) s += r(x, 15, 2, 1, '#593b4a') + r(x + 2, 29, 2, 1, '#161b29')
    s += r(32, 7, 8, 8, '#f0ca86') + r(30, 5, 12, 12, '#e8a84c', 0.16)
    // Vinç silüeti
    s += r(6, 7, 3, 23, '#101421') + r(3, 7, 22, 2, '#101421') + r(21, 9, 1, 9, '#101421')
    // İşçi
    s += r(14, 24, 17, 22, INK) + r(15, 25, 15, 21, '#32445c') + r(17, 26, 11, 16, '#cf6f2b')
    s += r(17, 32, 11, 2, '#e8dfb8') + r(17, 37, 11, 2, '#e8dfb8')
    s += r(16, 13, 12, 12, INK) + r(17, 14, 10, 10, '#d4946c') + r(17, 14, 4, 5, '#e8ad86')
    s += r(15, 10, 14, 5, INK) + r(16, 11, 12, 3, '#e0a938') + r(17, 11, 7, 1, '#fae08c')
    s += r(20, 18, 2, 2, INK) + r(24, 18, 2, 2, INK)
    // Ahşap yük kasası & kürek sapı (dayanıklılık simgesi)
    s += r(32, 31, 12, 12, INK) + r(33, 32, 10, 10, '#965d36') + r(33, 32, 10, 2, '#c78550')
    s += r(33, 36, 10, 1, '#5e361e') + r(33, 40, 10, 1, '#5e361e') + r(37, 32, 2, 10, '#734426')
  }
  s += r(0, 0, 48, 1, '#e8c47c', 0.30) + r(0, 47, 48, 1, '#070912', 0.65)
  return `<svg class="originArt" viewBox="0 0 48 48" shape-rendering="crispEdges" aria-hidden="true">${s}</svg>`
}
