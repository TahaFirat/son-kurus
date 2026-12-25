import type { GameEngine } from './GameEngine.js'

export type PerkCategory = 'street' | 'survival' | 'career' | 'social'

export const PERK_CATEGORIES: Record<PerkCategory, string> = {
  street: 'Sokak Kurnazlığı',
  survival: 'Hayatta Kalma',
  career: 'Kariyer & Ticaret',
  social: 'Toplum & Yoldaş'
}

export const MAX_ACTIVE_PERKS = 4

export type PerkId =
  | 'guler_yuz'
  | 'ses_sanati'
  | 'hizli_el'
  | 'gece_kusu'
  | 'temiz_sicil'
  | 'barinak_mudavimi'
  | 'kis_kurdu'
  | 'demir_mide'
  | 'kuru_adim'
  | 'kriz_direnci'
  | 'azimli_ogrenci'
  | 'usta_tamirci'
  | 'hurda_sarrafi'
  | 'mahalle_esnafi'
  | 'hesap_uzmani'
  | 'sadik_yoldas'
  | 'mahalle_sevgisi'
  | 'comert_kalp'
  | 'ikamet_guvencesi'
  | 'istanbul_gezgin'

export interface PerkDef {
  readonly id: PerkId
  readonly category: PerkCategory
  readonly name: string
  readonly effect: string
  readonly unlockHint: string
  readonly check: (g: GameEngine) => boolean
}

export const PERKS: readonly PerkDef[] = [
  // 1. Sokak Kurnazlığı
  {
    id: 'guler_yuz',
    category: 'street',
    name: 'Güler Yüz',
    effect: 'Hijyen ≥ 70 iken dilencilik ve sokak satışında +%28 başarı.',
    unlockHint: 'Bir günde toplam ₺120 kazan',
    check: g => g.p.earned >= 120
  },
  {
    id: 'ses_sanati',
    category: 'street',
    name: 'Ses Sanatı',
    effect: '[E] Seslen bekleme süresi 2 sn’ye iner, zabıta ısısı −%35.',
    unlockHint: 'Sokakta 200+ nakit biriktir veya 2 itibar kazan',
    check: g => g.p.cash >= 200 || g.p.rep >= 2
  },
  {
    id: 'hizli_el',
    category: 'street',
    name: 'Hızlı El',
    effect: 'Derin çöpte kirlenme −%45 ve sürpriz buluntu ödülü +₺12.',
    unlockHint: 'Aynı gün 3 farklı çöp kutusu incele',
    check: g => g.p.searched.filter(Boolean).length >= 3
  },
  {
    id: 'gece_kusu',
    category: 'street',
    name: 'Gece Kuşu',
    effect: '19.00 sonrası tepsi, ilan ve sokak satışlarında +₺18 ek gelir.',
    unlockHint: 'En az 3. güne ulaş',
    check: g => g.p.day >= 3
  },
  {
    id: 'temiz_sicil',
    category: 'street',
    name: 'Sakin Tavır',
    effect: 'Zabıta ısısı −%35 yavaş artar ve sicil puanı yarı hızda birikir.',
    unlockHint: 'Sicilin temizken (0) 2. günü aş',
    check: g => g.p.day >= 2 && g.p.crime === 0
  },

  // 2. Hayatta Kalma
  {
    id: 'barinak_mudavimi',
    category: 'survival',
    name: 'Barınak Müdavimi',
    effect: 'Kış yoğunluğunda yer garantisi ve 21.30’a kadar esnek giriş.',
    unlockHint: 'Barınak güvenini 3’e çıkar (İkametgâh)',
    check: g => g.p.relationships[0] >= 3
  },
  {
    id: 'kis_kurdu',
    category: 'survival',
    name: 'Kış Kurdu',
    effect: 'Dışarıda soğuk ve kamp don kaybı −%30 azalır.',
    unlockHint: 'Kış günlerinden birinde (Gün 5+) hayatta kal',
    check: g => g.p.day >= 5 || g.meta.best >= 5
  },
  {
    id: 'demir_mide',
    category: 'survival',
    name: 'Demir Mide',
    effect: 'Açlık artışı −%18 yavaşlar, çiğ bayat yemekte zehirlenme yarıya iner.',
    unlockHint: 'Dayanıklılık 2. seviyeye ulaş',
    check: g => g.level(2) >= 2
  },
  {
    id: 'kuru_adim',
    category: 'survival',
    name: 'Kuru Adım',
    effect: 'Yağmur/karda ıslanma ve ayakkabı yıpranması −%35 azalır.',
    unlockHint: 'Muşamba örtü veya Şemsiye edin',
    check: g => g.p.bag[21] > 0 || g.p.bag[9] > 0
  },
  {
    id: 'kriz_direnci',
    category: 'survival',
    name: 'Kriz Direnci',
    effect: 'Umut 35’in altındayken umut kaybı −%45 azalır (umut sarmalı koruması).',
    unlockHint: 'Düşük umuttan (≤ 35) toparlan veya 4. güne ulaş',
    check: g => (g.p.stats[2] <= 35 && g.p.day >= 2) || g.p.day >= 4
  },

  // 3. Kariyer & Ticaret
  {
    id: 'azimli_ogrenci',
    category: 'career',
    name: 'Azimli Öğrenci',
    effect: 'Kütüphanede ders çalışma ve dosya eşleştirme +%25 fazla evrak verir.',
    unlockHint: '50 evraka ulaş',
    check: g => g.p.docs >= 50
  },
  {
    id: 'usta_tamirci',
    category: 'career',
    name: 'Usta Eller',
    effect: 'Tamir mini oyununda hedef +%18 genişler ve her ustalık isabeti +₺6 ekler.',
    unlockHint: 'Zanaat 2. seviyeye ulaş',
    check: g => g.level(0) >= 2
  },
  {
    id: 'hurda_sarrafi',
    category: 'career',
    name: 'Hurda Sarrafı',
    effect: 'Geri Dönüşüm Deposu’nda tüm hurdalar +%20 yüksek fiyattan satılır.',
    unlockHint: 'Depo güvenini 2’ye çıkar veya Çekçek arabası al',
    check: g => g.p.relationships[3] >= 2 || g.p.bag[25] > 0
  },
  {
    id: 'mahalle_esnafi',
    category: 'career',
    name: 'Mahalle Esnafı',
    effect: 'İşletme günlük kârı +%18 artar, fırın veresiye limiti ₺90 olur.',
    unlockHint: 'İlk işletmeni aç veya Fırın güvenini 3 yap',
    check: g => g.ownedBusinesses >= 1 || g.p.relationships[2] >= 3
  },
  {
    id: 'hesap_uzmani',
    category: 'career',
    name: 'Hesap Uzmanı',
    effect: 'Banka günlük faizi %3 → %4,5 yükselir; seyyar tezgâhta +₺3 bahşiş.',
    unlockHint: 'Bankada en az ₺300 biriktir',
    check: g => g.p.bank >= 300
  },

  // 4. Toplum & Yoldaş
  {
    id: 'sadik_yoldas',
    category: 'social',
    name: 'Sadık Yoldaş',
    effect: 'Köpeğin açlığı −%40 yavaşlar ve sokakta hazine koklama ödülü +%50 artar.',
    unlockHint: 'Sokak köpeğini sahiplen',
    check: g => g.p.dog || g.meta.dog
  },
  {
    id: 'mahalle_sevgisi',
    category: 'social',
    name: 'Mahalle Sevgisi',
    effect: 'Yayalardan yardım şansı +%18 artar ve sokak karşılaşmaları +2 ek umut verir.',
    unlockHint: '4 itibara ulaş',
    check: g => g.p.rep >= 4
  },
  {
    id: 'comert_kalp',
    category: 'social',
    name: 'Cömert Kalp',
    effect: 'Sokakta yiyecek paylaşınca +4 ek umut kazanırsın.',
    unlockHint: 'Toplam 2 kez yiyecek paylaş',
    check: g => g.p.meals >= 2 || (g.meta.mealsShared ?? 0) >= 2
  },
  {
    id: 'ikamet_guvencesi',
    category: 'social',
    name: 'İkamet Güvencesi',
    effect: 'İş ve terfi başvurularında ek −8 evrak indirimi sağlar.',
    unlockHint: 'Kiralık daireye taşın veya kendi odanı al',
    check: g => g.p.housing >= 2 || g.hasHome || g.meta.wins >= 1
  },
  {
    id: 'istanbul_gezgin',
    category: 'social',
    name: 'İstanbul Gezgini',
    effect: 'Otobüs bileti ₺6 → ₺3 iner ve yürüyüş hızı +%10 artar.',
    unlockHint: 'En az 4 İstanbul semtini keşfet',
    check: g => g.p.discovered.filter(Boolean).length >= 4
  }
] as const

export const PERK_IDS = new Set<string>(PERKS.map(p => p.id))

export function perkById(id: string): PerkDef | undefined {
  return PERKS.find(p => p.id === id)
}

export function sanitizePerkList(raw: unknown, max = PERKS.length): PerkId[] {
  if (!Array.isArray(raw)) return []
  const out: PerkId[] = []
  for (const item of raw) {
    if (typeof item === 'string' && PERK_IDS.has(item) && !out.includes(item as PerkId)) {
      out.push(item as PerkId)
      if (out.length >= max) break
    }
  }
  return out
}

/** Oyun sırasında yeni açılan kalıcı ayrıcalıkları denetler (oyuncu Yetenekler veya Yeni Oyun ekranından en fazla 4 ayrıcalık kuşanır) */
export function evaluatePerkUnlocks(g: GameEngine): PerkDef[] {
  const unlocked = sanitizePerkList(g.meta.perks)
  const newly: PerkDef[] = []
  for (const perk of PERKS) {
    if (unlocked.includes(perk.id)) continue
    if (perk.check(g)) {
      unlocked.push(perk.id)
      newly.push(perk)
    }
  }
  if (newly.length) {
    g.meta.perks = unlocked
  }
  return newly
}
