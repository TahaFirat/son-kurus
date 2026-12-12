/**
 * Aralık 2026 Türkiye gerçek sokak ekonomisi fiyatları, mahalle profilleri,
 * fizyolojik eşikler ve etkileşim noktaları.
 */

export type NeighborhoodId = 'meydan_cami' | 'esnaf_carsisi' | 'sanayi_hurda' | 'altgecit_barinak';

export type WeatherCondition = 'clear_cold' | 'overcast' | 'rain' | 'snow';

export interface ItemDefinition {
  id: string;
  name: string;
  priceTL: number;
  category: 'food' | 'drink' | 'clothing' | 'tool' | 'trade';
  caloriesKcal?: number;
  hydrationDelta?: number;
  tempBonusC?: number;
  moraleDelta?: number;
  cloBonus?: number;
  carryBonusKg?: number;
  grantsEmptyBottle?: boolean;
  description: string;
}

export interface StreetSpot {
  id: string;
  name: string;
  kind: 'halk_ekmek' | 'fountain' | 'bakery' | 'soup_shop' | 'dumpster' | 'scrap_yard' | 'hardware' | 'shelter' | 'tea_stall';
  x: number;
  z: number;
  openHour: number;
  closeHour: number;
  shelteredRoof: boolean;
  heatAuraC: number;
  signText: string;
  accentHex: number;
}

export interface Neighborhood {
  id: NeighborhoodId;
  index: number;
  name: string;
  subtitle: string;
  zabitaHourlyRisk: number;
  nightRobberyRisk: number;
  windExposure: number; // 0..1 (1 = açık rüzgar, 0.3 = korunaklı çarşı)
  baseFootTrafficPerHour: number;
  wealthMultiplier: number;
  skyTintHex: number;
  groundHex: number;
  spots: StreetSpot[];
}

export const REAL_WORLD_ECONOMY = {
  SCRAP_CARDBOARD_TL_PER_KG: 4.40,
  SCRAP_WHITE_PAPER_TL_PER_KG: 4.80,
  SCRAP_MIXED_PAPER_TL_PER_KG: 3.90,
  SCRAP_CAN_PET_TL_PER_KG: 8.50,
  TISSUE_PACK_WHOLESALE_TL: 45.0, // 10 adet mendil
  TISSUE_SINGLE_SALE_TL: 15.0,
  DISHWASHER_DAILY_WAGE_TL: 650.0,
  ROOM_DEPOSIT_GOAL_TL: 4500.0,
  MAX_HIDDEN_STASH_TL: 150.0,
  BASE_PANHANDLING_CONVERSION: 1 / 59, // ~0.01695 (Spears ampirik saha verisi)
  BMR_KCAL_PER_HOUR: 68.75 // 1650 kcal / 24 saat (Mifflin-St Jeor 70kg yetişkin)
} as const;

export const ITEMS: Record<string, ItemDefinition> = {
  halk_ekmek: {
    id: 'halk_ekmek',
    name: 'Halk Ekmek (250 g)',
    priceTL: 12.5,
    category: 'food',
    caloriesKcal: 640,
    hydrationDelta: -3,
    moraleDelta: 1,
    description: 'En yüksek kalori/fiyat verimliliği (51.2 kcal/TL). Büfeler akşam erken kapanır.'
  },
  halk_simit: {
    id: 'halk_simit',
    name: 'Halk Ekmek Simidi (90 g)',
    priceTL: 14.0,
    category: 'food',
    caloriesKcal: 290,
    hydrationDelta: -2,
    moraleDelta: 2,
    description: 'Uygun fiyatlı sabah simidi.'
  },
  firin_ekmek: {
    id: 'firin_ekmek',
    name: 'Sıcak Fırın Ekmeği (200 g)',
    priceTL: 17.5,
    category: 'food',
    caloriesKcal: 510,
    hydrationDelta: -2,
    tempBonusC: 0.1,
    moraleDelta: 3,
    description: 'Halk Ekmek kapalıyken her mahalle fırınında bulunur.'
  },
  sokak_simidi: {
    id: 'sokak_simidi',
    name: 'Taze Sokak Simidi (100 g)',
    priceTL: 30.0,
    category: 'food',
    caloriesKcal: 320,
    moraleDelta: 4,
    description: 'Kavrulmuş susamlı simit; bazen yayalar para yerine doğrudan ikram eder.'
  },
  sicak_cay: {
    id: 'sicak_cay',
    name: 'İnce Belli Sıcak Çay',
    priceTL: 30.0,
    category: 'drink',
    caloriesKcal: 25,
    hydrationDelta: 12,
    tempBonusC: 0.38,
    moraleDelta: 6,
    description: 'Soğuk stresi ve hafif hipotermide çekirdek vücut ısısını hızla destekler.'
  },
  pet_su: {
    id: 'pet_su',
    name: 'Pet Su (0,5 L)',
    priceTL: 12.0,
    category: 'drink',
    hydrationDelta: 28,
    grantsEmptyBottle: true,
    description: 'İçtikten sonra boş şişeyi saklayıp Cami Şadırvanından ücretsiz doldurabilirsin.'
  },
  mercimek_corbasi: {
    id: 'mercimek_corbasi',
    name: 'Esnaf Mercimek Çorbası (Az + Ekmek)',
    priceTL: 100.0,
    category: 'food',
    caloriesKcal: 580,
    hydrationDelta: 18,
    tempBonusC: 0.75,
    moraleDelta: 12,
    description: 'Dondurucu gecede hem kalori açığını kapatır hem de iç ısıyı toparlar.'
  },
  hurda_cuvali: {
    id: 'hurda_cuvali',
    name: 'Büyük Boy Hurda Çuvalı',
    priceTL: 35.0,
    category: 'tool',
    carryBonusKg: 14,
    description: 'Hurda ve karton taşıma kapasitesini 8 kg’dan 22 kg’a çıkarır.'
  },
  el_arabasi: {
    id: 'el_arabasi',
    name: 'İkinci El Çekçekli Hurda Arabası',
    priceTL: 420.0,
    category: 'tool',
    carryBonusKg: 43,
    description: 'Profesyonel geri dönüşüm toplama aracı; kapasiteyi 65 kg seviyesine taşır.'
  },
  ikinci_el_kazak: {
    id: 'ikinci_el_kazak',
    name: 'İkinci El Yün Kazak',
    priceTL: 140.0,
    category: 'clothing',
    cloBonus: 0.38,
    moraleDelta: 5,
    description: 'Kıyafet yalıtımını (+0.38 clo) artırarak titreme ve kalori kaybını azaltır.'
  },
  kislik_mont: {
    id: 'kislik_mont',
    name: 'Kalın Su İtici Kışlık Mont',
    priceTL: 550.0,
    category: 'clothing',
    cloBonus: 0.85,
    moraleDelta: 15,
    description: 'Sıfırın altındaki kış gecelerinde hayatta kalmanın temel güvencesi (+0.85 clo).'
  },
  mendil_paketi_10lu: {
    id: 'mendil_paketi_10lu',
    name: '10’lu Toptan Kağıt Mendil Paketi',
    priceTL: 45.0,
    category: 'trade',
    description: 'Dilencilikten yarı-seyyar satıcılığa geçiş sermayesi. Tanesi 15 TL’den satılır.'
  }
};

export const NEIGHBORHOODS: Record<NeighborhoodId, Neighborhood> = {
  meydan_cami: {
    id: 'meydan_cami',
    index: 1,
    name: 'Cumhuriyet Meydanı ve Cami Önü',
    subtitle: 'Yüksek yaya akışı ve ücretsiz şadırvan; ancak zabıta devriyesi çok sık.',
    zabitaHourlyRisk: 0.28,
    nightRobberyRisk: 0.10,
    windExposure: 0.85,
    baseFootTrafficPerHour: 230,
    wealthMultiplier: 1.15,
    skyTintHex: 0x1b2838,
    groundHex: 0x3a4048,
    spots: [
      {
        id: 'spot_halk_ekmek',
        name: 'Halk Ekmek Büfesi',
        kind: 'halk_ekmek',
        x: -11,
        z: -1.8,
        openHour: 7,
        closeHour: 18,
        shelteredRoof: true,
        heatAuraC: 0.5,
        signText: 'HALK EKMEK',
        accentHex: 0xe09f3e
      },
      {
        id: 'spot_sadirvan',
        name: 'Merkez Cami Şadırvanı',
        kind: 'fountain',
        x: 0,
        z: -2.0,
        openHour: 5,
        closeHour: 23,
        shelteredRoof: true,
        heatAuraC: 0.0,
        signText: 'ŞADIRVAN',
        accentHex: 0x4ea8de
      },
      {
        id: 'spot_meydan_cop',
        name: 'Meydan Atık Konteyneri',
        kind: 'dumpster',
        x: 11.5,
        z: -1.6,
        openHour: 0,
        closeHour: 24,
        shelteredRoof: false,
        heatAuraC: 0,
        signText: 'ATIK',
        accentHex: 0x5c677d
      }
    ]
  },
  esnaf_carsisi: {
    id: 'esnaf_carsisi',
    index: 2,
    name: 'Esnaf Çarşısı ve Fırınlar Sokağı',
    subtitle: 'Sıcak fırın havası, akşam kuru karton bolluğu ve esnaf güveniyle yevmiye şansı.',
    zabitaHourlyRisk: 0.13,
    nightRobberyRisk: 0.07,
    windExposure: 0.40,
    baseFootTrafficPerHour: 165,
    wealthMultiplier: 1.05,
    skyTintHex: 0x202634,
    groundHex: 0x423d38,
    spots: [
      {
        id: 'spot_firin',
        name: 'Bereket Odun Fırını',
        kind: 'bakery',
        x: -10.5,
        z: -1.9,
        openHour: 6,
        closeHour: 22,
        shelteredRoof: true,
        heatAuraC: 2.8,
        signText: 'ODUN FIRINI',
        accentHex: 0xf4a261
      },
      {
        id: 'spot_corbaci',
        name: 'Kanaat Esnaf Çorbacısı',
        kind: 'soup_shop',
        x: 0.5,
        z: -1.9,
        openHour: 6,
        closeHour: 23,
        shelteredRoof: true,
        heatAuraC: 2.2,
        signText: 'ÇORBACI',
        accentHex: 0xe76f51
      },
      {
        id: 'spot_cay_ocagi',
        name: 'Çınar Çay Ocağı',
        kind: 'tea_stall',
        x: 9.5,
        z: -1.8,
        openHour: 7,
        closeHour: 21,
        shelteredRoof: true,
        heatAuraC: 1.8,
        signText: 'ÇAY OCAĞI',
        accentHex: 0xd62828
      },
      {
        id: 'spot_carsi_karton',
        name: 'Dükkan Arkası Karton İstifi',
        kind: 'dumpster',
        x: 15.0,
        z: -1.5,
        openHour: 0,
        closeHour: 24,
        shelteredRoof: true,
        heatAuraC: 0,
        signText: 'KARTON',
        accentHex: 0xb08968
      }
    ]
  },
  sanayi_hurda: {
    id: 'sanayi_hurda',
    index: 3,
    name: 'Eski Sanayi ve Hurdacılar Sitesi',
    subtitle: 'Dilencilik işlemez; topladığın karton, kağıt ve kutuları nakde çevirme merkezi.',
    zabitaHourlyRisk: 0.04,
    nightRobberyRisk: 0.14,
    windExposure: 0.75,
    baseFootTrafficPerHour: 48,
    wealthMultiplier: 0.8,
    skyTintHex: 0x1b2226,
    groundHex: 0x353738,
    spots: [
      {
        id: 'spot_hurdaci',
        name: 'Özdemir Hurda & Kağıt Kantar',
        kind: 'scrap_yard',
        x: -7.5,
        z: -1.9,
        openHour: 8,
        closeHour: 20,
        shelteredRoof: true,
        heatAuraC: 1.0,
        signText: 'HURDA TARTIM',
        accentHex: 0x90be6d
      },
      {
        id: 'spot_hirdavat',
        name: 'Spotçu & Hırdavat (Çuval / Kıyafet / Mendil)',
        kind: 'hardware',
        x: 4.5,
        z: -1.9,
        openHour: 8,
        closeHour: 20,
        shelteredRoof: true,
        heatAuraC: 1.2,
        signText: 'SPOT & TOPTAN',
        accentHex: 0xf9c74f
      },
      {
        id: 'spot_sanayi_konteyner',
        name: 'Matbaa ve Sanayi Atık Konteyneri',
        kind: 'dumpster',
        x: 13.5,
        z: -1.5,
        openHour: 0,
        closeHour: 24,
        shelteredRoof: false,
        heatAuraC: 0,
        signText: 'MATBAA ATIK',
        accentHex: 0x6d597a
      }
    ]
  },
  altgecit_barinak: {
    id: 'altgecit_barinak',
    index: 4,
    name: 'Yaya Altgeçidi ve Belediye Kış Barınağı',
    subtitle: 'Yağmurdan tam koruma ve saat 19:30–21:00 arası sıcak belediye barınağı.',
    zabitaHourlyRisk: 0.06,
    nightRobberyRisk: 0.18,
    windExposure: 0.95,
    baseFootTrafficPerHour: 95,
    wealthMultiplier: 0.9,
    skyTintHex: 0x141b24,
    groundHex: 0x2f353d,
    spots: [
      {
        id: 'spot_barinak',
        name: 'Belediye Geçici Kış Barınağı',
        kind: 'shelter',
        x: -6.0,
        z: -1.9,
        openHour: 19,
        closeHour: 21,
        shelteredRoof: true,
        heatAuraC: 3.5,
        signText: 'KIŞ BARINAĞI',
        accentHex: 0x43aa8b
      },
      {
        id: 'spot_altgecit_kose',
        name: 'Altgeçit Kuytu Köşe',
        kind: 'dumpster',
        x: 8.5,
        z: -1.6,
        openHour: 0,
        closeHour: 24,
        shelteredRoof: true,
        heatAuraC: 0.4,
        signText: 'ALTGEÇİT',
        accentHex: 0x577590
      }
    ]
  }
};

/**
 * Günün saatine (0..23) göre gerçekçi şehir yaya yoğunluğu çarpanı.
 * Sabah işe gidiş (08:00), öğle/cuma (12:00-13:30) ve akşam iş çıkışı (17:00-19:00) zirve yapar.
 */
export function getHourlyFootTrafficMultiplier(hourFloat: number): number {
  const h = ((hourFloat % 24) + 24) % 24;
  if (h < 5.5) return 0.06;
  if (h < 7.0) return 0.30;
  if (h < 9.5) return 1.25;  // Sabah işe gidiş
  if (h < 12.0) return 0.85;
  if (h < 14.0) return 1.35; // Öğle molası & cami yoğunluğu
  if (h < 16.5) return 0.95;
  if (h < 19.5) return 1.45; // Akşam iş çıkışı zirvesi
  if (h < 22.0) return 0.55;
  return 0.15;
}

/**
 * Aralık ayı Türkiye iç kesim / büyükşehir gerçekçi saatlik hava sıcaklığı (°C).
 */
export function getAmbientTemperatureC(hourFloat: number, weather: WeatherCondition): number {
  const h = ((hourFloat % 24) + 24) % 24;
  // En soğuk saat 05:00 (-1.5°C baz), en sıcak saat 14:30 (+8.5°C baz)
  const diurnal = Math.sin(((h - 9.0) / 24) * Math.PI * 2);
  let baseC = 3.5 + diurnal * 4.8;
  if (weather === 'rain') baseC -= 1.2;
  if (weather === 'snow') baseC -= 4.2;
  if (weather === 'overcast') baseC -= 0.6;
  return Math.round(baseC * 10) / 10;
}
