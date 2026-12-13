import {
  getAmbientTemperatureC,
  getHourlyFootTrafficMultiplier,
  ITEMS,
  NEIGHBORHOODS,
  type NeighborhoodId,
  REAL_WORLD_ECONOMY,
  type StreetSpot,
  type WeatherCondition
} from '../data/WorldData.js';

export type BeggingPosture = 'silent_sit' | 'cardboard_sign' | 'verbal_plea' | 'sell_tissues' | 'sell_water';

export type PasserbyDemographic = 'youth' | 'working_adult' | 'elder';

export interface PhysiologyState {
  coreTempC: number;
  caloriesKcal: number;
  hydrationPct: number;
  fatiguePct: number;
  hygienePct: number;
  wetnessPct: number;
  moralePct: number;
}

export interface EconomyState {
  pocketCashTL: number;
  hiddenCashTL: number;
  cardboardKg: number;
  scrapPaperKg: number;
  recyclableKg: number;
  maxCarryKg: number;
}

export interface InventoryState {
  clothingClo: number;
  hasEmptyBottle: boolean;
  filledWaterBottles: number;
  tissueUnits: number;
  hasSack: boolean;
  hasCart: boolean;
  hasSweater: boolean;
  hasWinterCoat: boolean;
}

export interface NotebookEntry {
  id: string;
  day: number;
  timeStr: string;
  text: string;
  category: 'survival' | 'economy' | 'social' | 'warning';
}

export interface GameState {
  day: number;
  hourFloat: number; // 0..24
  neighborhoodId: NeighborhoodId;
  weather: WeatherCondition;
  windKmh: number;
  playerX: number;
  playerZ: number;
  isBegging: boolean;
  beggingPosture: BeggingPosture;
  isShelteredUnderRoof: boolean;
  localHeatBonusC: number;
  isShivering: boolean;
  infection?: boolean;
  gameOverReason: string | null;
  escapedStreets: boolean;
  physiology: PhysiologyState;
  economy: EconomyState;
  inventory: InventoryState;
  social: {
    artisanTrust: number; // 0..100
    zabitaHeat: number;   // 0..100
    totalDonationsCount: number;
  };
  flags: {
    askedBakeryToday: boolean;
    askedSoupToday: boolean;
    workedShiftToday: boolean;
    helpedTeaStallToday: boolean;
  };
  notebook: NotebookEntry[];
}

export interface SimulationEvent {
  type: 'donation' | 'zabita' | 'warning' | 'info' | 'good';
  text: string;
  amountTL?: number;
}

export class GameEngine {
  private state: GameState;
  private eventQueue: SimulationEvent[] = [];
  private zabitaAccumulator = 0;

  constructor(initial?: GameState) {
    this.state = initial ? structuredClone(initial) : GameEngine.createFreshState();
  }

  public static createFreshState(): GameState {
    return {
      day: 1,
      hourFloat: 8.25, // 08:15 Sabah soğuğu
      neighborhoodId: 'meydan_cami',
      weather: 'overcast',
      windKmh: 12,
      playerX: -3.5,
      playerZ: -0.4,
      isBegging: false,
      beggingPosture: 'cardboard_sign',
      isShelteredUnderRoof: false,
      localHeatBonusC: 0,
      isShivering: false,
      gameOverReason: null,
      escapedStreets: false,
      physiology: {
        coreTempC: 36.6,
        caloriesKcal: 960,
        hydrationPct: 68,
        fatiguePct: 24,
        hygienePct: 48,
        wetnessPct: 8,
        moralePct: 55
      },
      economy: {
        pocketCashTL: 15.0,
        hiddenCashTL: 0.0,
        cardboardKg: 0.5,
        scrapPaperKg: 0.0,
        recyclableKg: 0.0,
        maxCarryKg: 8.0
      },
      inventory: {
        clothingClo: 0.55, // İnce yıpranmış ceket + gömlek
        hasEmptyBottle: false,
        filledWaterBottles: 0,
        tissueUnits: 0,
        hasSack: false,
        hasCart: false,
        hasSweater: false,
        hasWinterCoat: false
      },
      social: {
        artisanTrust: 15,
        zabitaHeat: 10,
        totalDonationsCount: 0
      },
      flags: {
        askedBakeryToday: false,
        askedSoupToday: false,
        workedShiftToday: false,
        helpedTeaStallToday: false
      },
      notebook: [
        {
          id: 'init_1',
          day: 1,
          timeStr: '08:15',
          category: 'survival',
          text: 'Cebimde 15 TL ile kış sabahındayım. Halk Ekmek 12,50 TL (640 kcal). Cami şadırvanından ücretsiz su içebilirim.'
        },
        {
          id: 'init_2',
          day: 1,
          timeStr: '08:15',
          category: 'warning',
          text: 'Gece beton üstünde donmamak için en az 2.0 kg kuru karton ayırmalı veya 19:00–21:00 arası Belediye Kış Barınağına yetişmeliyim.'
        }
      ]
    };
  }

  public getState(): GameState {
    return this.state;
  }

  public setState(next: GameState): void {
    this.state = structuredClone(next);
  }

  public drainEvents(): SimulationEvent[] {
    const out = this.eventQueue.slice();
    this.eventQueue.length = 0;
    return out;
  }

  public pushEvent(ev: SimulationEvent): void {
    this.eventQueue.push(ev);
  }

  public addNotebookEntry(text: string, category: NotebookEntry['category']): void {
    const exists = this.state.notebook.some((n) => n.text === text && n.day === this.state.day);
    if (exists) return;
    this.state.notebook.unshift({
      id: `nb_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
      day: this.state.day,
      timeStr: this.formatClock(),
      category,
      text
    });
    if (this.state.notebook.length > 40) {
      this.state.notebook.length = 40;
    }
  }

  public formatClock(): string {
    const totalMinutes = Math.floor(((this.state.hourFloat % 24) + 24) % 24 * 60);
    const hh = Math.floor(totalMinutes / 60);
    const mm = totalMinutes % 60;
    return `${String(hh).padStart(2, '0')}:${String(mm).padStart(2, '0')}`;
  }

  public getCurrentNeighborhood() {
    return NEIGHBORHOODS[this.state.neighborhoodId];
  }

  public getCurrentCarryKg(): number {
    const e = this.state.economy;
    return +(e.cardboardKg + e.scrapPaperKg + e.recyclableKg).toFixed(2);
  }

  public getSpendableCash(): number {
    return +(this.state.economy.pocketCashTL + this.state.economy.hiddenCashTL).toFixed(2);
  }

  private spendCash(amountTL: number): boolean {
    if (this.getSpendableCash() + 1e-6 < amountTL) return false;
    if (this.state.economy.pocketCashTL >= amountTL) {
      this.state.economy.pocketCashTL = +(this.state.economy.pocketCashTL - amountTL).toFixed(2);
    } else {
      const rem = amountTL - this.state.economy.pocketCashTL;
      this.state.economy.pocketCashTL = 0;
      this.state.economy.hiddenCashTL = Math.max(0, +(this.state.economy.hiddenCashTL - rem).toFixed(2));
    }
    return true;
  }

  /**
   * Hissedilen ortam sıcaklığı (Wind-Chill + saçak/rüzgar koruması + vitrin/fırın ısı halesi).
   */
  public getEffectiveAmbientTempC(): number {
    const nb = this.getCurrentNeighborhood();
    const airC = getAmbientTemperatureC(this.state.hourFloat, this.state.weather);
    const shelterFactor = this.state.isShelteredUnderRoof ? 0.65 : 0.0;
    const effectiveWind = this.state.windKmh * nb.windExposure * (1 - shelterFactor);
    const windChillDrop = 0.22 * Math.sqrt(Math.max(0, effectiveWind));
    return +(airC - windChillDrop + this.state.localHeatBonusC).toFixed(1);
  }

  /**
   * Hareket hızı çarpanı: hafif/orta hipotermi, aşırı yorgunluk ve ağır hurda yükü hızı düşürür.
   */
  public getMovementSpeedMultiplier(): number {
    let mult = 1.0;
    const p = this.state.physiology;
    if (p.coreTempC < 32.0) mult *= 0.45;
    else if (p.coreTempC < 35.0) mult *= 0.75;
    if (p.fatiguePct > 85) mult *= 0.72;
    const loadRatio = this.getCurrentCarryKg() / Math.max(1, this.state.economy.maxCarryKg);
    if (loadRatio > 0.8) mult *= 0.85;
    return mult;
  }

  /**
   * Gerçek zamanlı simülasyon adımı.
   * Varsayılan ölçek: 1 gerçek saniye = 1 oyun dakikası (1/60 oyun saati).
   */
  public stepSimulation(gameHoursDelta: number, isWalking: boolean, sleeping = false): void {
    if (this.state.gameOverReason || this.state.escapedStreets || !Number.isFinite(gameHoursDelta) || gameHoursDelta <= 0) return;

    const prevHour = this.state.hourFloat;
    this.state.hourFloat += gameHoursDelta;
    if (this.state.hourFloat >= 24) {
      const daysPassed = Math.floor(this.state.hourFloat / 24);
      this.state.hourFloat %= 24;
      this.state.day += daysPassed;
      this.onNewDay();
    }

    // Hava durumu dinamik geçişi (her 4 saatlik dilim sınırında kontrol)
    if (Math.floor(prevHour / 4) !== Math.floor(this.state.hourFloat / 4)) {
      this.rollWeatherShift();
    }

    const p = this.state.physiology;
    const inv = this.state.inventory;

    // 1. Islaklık değişimi (Yağmur/kar altında saçaksız kalmak ıslatır; kuru/sıcak yerde kurur)
    if ((this.state.weather === 'rain' || this.state.weather === 'snow') && !this.state.isShelteredUnderRoof) {
      const wetRate = this.state.weather === 'rain' ? 42 : 24; // % / saat
      const coatResist = inv.hasWinterCoat ? 0.45 : 1.0;
      p.wetnessPct = clamp(p.wetnessPct + wetRate * coatResist * gameHoursDelta, 0, 100);
    } else {
      const dryRate = 12 + Math.max(0, this.state.localHeatBonusC * 6);
      p.wetnessPct = clamp(p.wetnessPct - dryRate * gameHoursDelta, 0, 100);
    }

    // 2. Kalori yakımı (Mifflin-St Jeor BMR * MET + yük maliyeti)
    let met = 1.35;
    if (this.state.isBegging) met = 1.25;
    else if (isWalking) {
      const loadPenalty = 1 + 0.008 * this.getCurrentCarryKg();
      met = 2.75 * loadPenalty;
    }

    // 3. Termal denge ve Titreme Termogenezi (PMC11486477 & StatPearls Hipotermi Modeli)
    const tEff = this.getEffectiveAmbientTempC();
    const wetness01 = p.wetnessPct / 100;
    const groundCardboardBonus = (this.state.isBegging && this.state.economy.cardboardKg >= 1.5) ? 0.25 : 0;
    // Islak kıyafet 5°C'de ısı kaybını 2 katına çıkarır -> yalıtımı 1 / (1 + wetness) oranında böler
    const effectiveClo = (inv.clothingClo + groundCardboardBonus) / (1 + 1.0 * wetness01);
    const thermoneutralC = 26.5 - 14.2 * effectiveClo;

    let shiveringExtraKcalPerHour = 0;
    this.state.isShivering = false;

    if (tEff < thermoneutralC) {
      let hourlyHeatLossC = (thermoneutralC - tEff) / (17.5 * (0.42 + effectiveClo));
      if (isWalking) {
        // Yürüyüş kas ısısı ısı kaybını kısmen dengeler
        hourlyHeatLossC *= 0.62;
      }

      if (sleeping) {
        const groundLoss = 0.6;
        hourlyHeatLossC += groundLoss * (this.state.economy.cardboardKg >= 2 ? 0.35 : 1);
      }

      // Titreme savunması: 32°C <= T_core < 35.5°C ve yeterli kalori (>250 kcal) varsa
      if (p.coreTempC < 35.5 && p.coreTempC >= 31.8 && p.caloriesKcal > 250) {
        this.state.isShivering = true;
        const intensity = clamp((35.5 - p.coreTempC) / 3.5, 0.25, 1.0);
        shiveringExtraKcalPerHour = 135 + 140 * intensity;
        hourlyHeatLossC *= 0.28; // Titreme ısı düşüşünü %72 frenler ama kaloriyi eritir
      }

      p.coreTempC = clamp(p.coreTempC - hourlyHeatLossC * gameHoursDelta, 28.0, 37.2);
    } else {
      // Sıcak ortamda normal 36.8°C'ye toparlanma
      const warmRate = 0.85 + this.state.localHeatBonusC * 0.25;
      p.coreTempC = clamp(p.coreTempC + warmRate * gameHoursDelta, 28.0, 36.9);
    }

    const hourlyKcal = REAL_WORLD_ECONOMY.BMR_KCAL_PER_HOUR * met + shiveringExtraKcalPerHour;
    p.caloriesKcal = clamp(p.caloriesKcal - hourlyKcal * gameHoursDelta, 0, 2800);

    // 4. Su, Yorgunluk, Hijyen ve Moral
    const waterDrain = isWalking ? 5.2 : 3.6;
    p.hydrationPct = clamp(p.hydrationPct - waterDrain * gameHoursDelta, 0, 100);
    p.fatiguePct = clamp(p.fatiguePct + (isWalking ? 4.8 : 3.2) * gameHoursDelta, 0, 100);
    p.hygienePct = clamp(p.hygienePct - 1.15 * gameHoursDelta, 0, 100);

    if (this.state.isBegging && this.state.beggingPosture === 'verbal_plea') {
      p.moralePct = clamp(p.moralePct - 2.6 * gameHoursDelta, 0, 100);
    } else if (p.coreTempC < 34.5 || p.caloriesKcal < 300) {
      p.moralePct = clamp(p.moralePct - 3.0 * gameHoursDelta, 0, 100);
    }

    // 5. Zabıta Devriyesi Kontrolü (Yalnızca aktif dilenirken veya tezgah açmışken)
    if (this.state.isBegging) {
      this.zabitaAccumulator += gameHoursDelta;
      if (this.zabitaAccumulator >= 0.12) { // Her ~7 oyun dakikasında bir devriye zar atışı
        const dtChunk = this.zabitaAccumulator;
        this.zabitaAccumulator = 0;
        this.checkZabitaPatrol(dtChunk);
      }
    }

    // 6. Kritik Hayati Çöküş Kontrolü
    if (p.coreTempC <= 29.0) {
      this.handleMedicalCollapse('Ağır hipotermi (vücut sıcaklığı 29°C altına düştü). Sokakta bilincini kaybettin ve ambulansla acil servise kaldırıldın.');
    } else if (p.hydrationPct <= 0) {
      this.handleMedicalCollapse('Ağır dehidrasyon nedeniyle sokakta bayıldın. Acil serviste serum takılarak hayata döndürüldün.');
    } else if (p.caloriesKcal <= 0 && p.fatiguePct >= 98) {
      this.handleMedicalCollapse('Tam enerji tükenmesi ve açlık baygınlığı geçirdin.');
    }
  }

  private handleMedicalCollapse(reason: string): void {
    // Gerçekçi kurtarma: ölmezsin ama o anki açık paran/hurdan sokakta kaybolur ve ertesi sabah taburcu edilirsin
    this.state.isBegging = false;
    this.state.economy.pocketCashTL = 0;
    this.state.economy.cardboardKg = 0;
    this.state.economy.scrapPaperKg = 0;
    this.state.physiology.coreTempC = 36.4;
    this.state.physiology.caloriesKcal = 650;
    this.state.physiology.hydrationPct = 70;
    this.state.physiology.fatiguePct = 35;
    this.state.physiology.wetnessPct = 0;
    this.state.physiology.moralePct = Math.max(15, this.state.physiology.moralePct - 20);
    this.state.hourFloat = 8.0;
    this.state.day += 1;
    this.onNewDay();

    this.pushEvent({
      type: 'warning',
      text: `${reason} Sabah acil servisten taburcu edildin; açıktaki paran ve hurdan sokakta kaldı.`
    });
    this.addNotebookEntry(
      'Acil servise kaldırıldım. Gizli zulamdaki para kurtuldu ama sokakta kalan malzemelerim gitti.',
      'warning'
    );
  }

  private onNewDay(): void {
    if(this.state.physiology.hygienePct<20&&!this.state.infection){
      this.state.infection=true;
      const text='Enfeksiyon kaptın. Meydandaki şadırvandan belediye polikliniğine git.';
      this.pushEvent({type:'warning',text});
      this.addNotebookEntry(text,'warning');
    }
    this.state.flags.askedBakeryToday = false;
    this.state.flags.askedSoupToday = false;
    this.state.flags.workedShiftToday = false;
    this.state.flags.helpedTeaStallToday = false;
    this.state.social.zabitaHeat = Math.max(0, this.state.social.zabitaHeat - 25);
  }

  private rollWeatherShift(): void {
    const r = Math.random();
    if (r < 0.34) this.state.weather = 'clear_cold';
    else if (r < 0.66) this.state.weather = 'overcast';
    else if (r < 0.88) this.state.weather = 'rain';
    else this.state.weather = 'snow';
    this.state.windKmh = Math.round(6 + Math.random() * 18);
  }

  /**
   * Sahneden oyuncunun yanından geçen her gerçek 3B yaya ajanı (Passerby) için
   * akademik saha verilerine (1/59 baz dönüşüm) dayalı bağış/satış değerlendirmesi.
   */
  public evaluatePasserbyInteraction(demographic: PasserbyDemographic): {
    donated: boolean;
    amountTL: number;
    giftedItemName?: string;
    reactionText?: string;
  } {
    if (!this.state.isBegging) return { donated: false, amountTL: 0 };

    const nb = this.getCurrentNeighborhood();
    const p = this.state.physiology;

    // Mendil satışı seçili ama mendil kalmadıysa otomatik karton dövize düşer
    if (this.state.beggingPosture === 'sell_tissues' && this.state.inventory.tissueUnits <= 0) {
      this.state.beggingPosture = 'cardboard_sign';
    }

    let prob = REAL_WORLD_ECONOMY.BASE_PANHANDLING_CONVERSION * nb.wealthMultiplier;

    // 1. Demografi çarpanı (Spears çalışması: 25-49 yaş çalışan yetişkinler ana bağışçı grubudur)
    if (demographic === 'working_adult') prob *= 1.55;
    else if (demographic === 'youth') prob *= 0.58;
    else if (demographic === 'elder') {
      prob *= this.state.neighborhoodId === 'meydan_cami' ? 1.38 : 0.85;
    }

    // 2. Hijyen çan eğrisi (Aşırı koku kaçırır; aşırı şıklık şüphe uyandırır)
    if (p.hygienePct < 20) prob *= 0.45;
    else if (p.hygienePct < 35) prob *= 0.95;
    else if (p.hygienePct <= 68) prob *= 1.18;
    else if (p.hygienePct > 82 && this.state.beggingPosture !== 'sell_tissues') prob *= 0.58;

    // 3. Duruş / yaklaşım çarpanı
    switch (this.state.beggingPosture) {
      case 'silent_sit':
        prob *= 0.90;
        break;
      case 'cardboard_sign':
        prob *= this.state.economy.cardboardKg >= 0.2 ? 1.18 : 0.95;
        break;
      case 'verbal_plea':
        prob *= p.coreTempC < 34.5 ? 1.25 : 1.45;
        break;
      case 'sell_water':
      case 'sell_tissues':
        prob *= 1.90;
        break;
    }

    // 4. Hava durumu empatisi
    if (this.state.weather === 'rain') prob *= 1.28;
    else if (this.state.weather === 'snow') prob *= 1.42;

    // Sahnede görsel olarak temsil edilen yaya sayısı gerçek saatlik akışın örneklemi olduğundan
    // örnekleme ölçek katsayısı (her görsel yaya ~4 gerçek şehir yayasını temsil eder)
    const visualSamplingScale = 3.8;
    const finalProb = clamp(prob * visualSamplingScale, 0.005, 0.42);

    if (Math.random() > finalProb) {
      if (p.hygienePct < 18 && Math.random() < 0.25) {
        return { donated: false, amountTL: 0, reactionText: 'Yüzünü buruşturup uzaklaştı' };
      }
      return { donated: false, amountTL: 0 };
    }

    if (this.state.beggingPosture === 'sell_water') {
      if (!this.state.inventory.filledWaterBottles) return { donated:false, amountTL:0 };
      this.state.inventory.filledWaterBottles--;
      const price = 10;
      this.state.economy.pocketCashTL += price;
      if (!this.state.inventory.filledWaterBottles) {
        this.state.inventory.hasEmptyBottle = false;
        this.state.isBegging = false;
        this.state.beggingPosture = 'silent_sit';
      }
      this.pushEvent({ type:'donation', amountTL:price, text:'Bir şişe su sattın. +10 TL' });
      return { donated:true, amountTL:price, reactionText:'+10 TL · Su' };
    }

    // Mendil satışı gerçekleştiyse
    if (this.state.beggingPosture === 'sell_tissues' && this.state.inventory.tissueUnits > 0) {
      this.state.inventory.tissueUnits -= 1;
      const saleTL = REAL_WORLD_ECONOMY.TISSUE_SINGLE_SALE_TL;
      this.state.economy.pocketCashTL = +(this.state.economy.pocketCashTL + saleTL).toFixed(2);
      this.state.physiology.moralePct = clamp(this.state.physiology.moralePct + 1.5, 0, 100);
      this.state.social.totalDonationsCount += 1;
      this.pushEvent({
        type: 'donation',
        amountTL: saleTL,
        text: `Bir yaya kağıt mendil aldı (+${saleTL} TL · Kalan mendil: ${this.state.inventory.tissueUnits})`
      });
      return { donated: true, amountTL: saleTL, reactionText: `+${saleTL} TL (Mendil)` };
    }

    // Ayni yardım (%12 ihtimalle nakit yerine doğrudan sıcak simit ikramı)
    const roll = Math.random();
    if (roll < 0.12) {
      this.state.physiology.caloriesKcal = clamp(this.state.physiology.caloriesKcal + 320, 0, 2800);
      this.state.physiology.moralePct = clamp(this.state.physiology.moralePct + 5, 0, 100);
      this.pushEvent({
        type: 'good',
        text: 'Merhametli bir yaya kese kağıdında taze simit bıraktı (+320 kcal).'
      });
      return { donated: true, amountTL: 0, giftedItemName: 'Simit', reactionText: 'Simit verdi!' };
    }

    // 2026 TL bağış dağılımı
    let amount = 5;
    if (roll < 0.50) amount = 5;
    else if (roll < 0.74) amount = 10;
    else if (roll < 0.91) amount = 20;
    else if (roll < 0.98) amount = 50;
    else amount = 100;

    this.state.economy.pocketCashTL = +(this.state.economy.pocketCashTL + amount).toFixed(2);
    this.state.social.totalDonationsCount += 1;
    this.pushEvent({
      type: 'donation',
      amountTL: amount,
      text: `Karton kutuya ${amount} TL bırakıldı.`
    });
    return { donated: true, amountTL: amount, reactionText: `+${amount} TL` };
  }

  private checkZabitaPatrol(hoursElapsed: number): void {
    const nb = this.getCurrentNeighborhood();
    let postureRisk = 1.0;
    if (this.state.beggingPosture === 'silent_sit') postureRisk = 0.65;
    if (this.state.beggingPosture === 'verbal_plea') postureRisk = 2.15;
    if (this.state.beggingPosture === 'sell_tissues') postureRisk = 1.25;

    // Gece 23:00 - 06:30 arası zabıta devriyesi çok düşüktür
    const nightFactor = (this.state.hourFloat >= 23 || this.state.hourFloat < 6.5) ? 0.2 : 1.0;
    const chance = nb.zabitaHourlyRisk * postureRisk * nightFactor * hoursElapsed;

    if (Math.random() < chance) {
      const confiscated = this.state.economy.pocketCashTL;
      this.state.economy.pocketCashTL = 0;
      this.state.isBegging = false;
      this.state.physiology.moralePct = clamp(this.state.physiology.moralePct - 10, 0, 100);
      this.state.social.zabitaHeat = clamp(this.state.social.zabitaHeat + 20, 0, 100);

      if (confiscated > 0) {
        this.pushEvent({
          type: 'zabita',
          text: `Zabıta devriyesi! Kabahatler Kanunu Md. 33 tutanağıyla açıktaki ${confiscated.toFixed(2)} TL parana el konuldu. (Zuladaki ${this.state.economy.hiddenCashTL.toFixed(2)} TL güvende kaldı!)`
        });
        this.addNotebookEntry(
          `Zabıta açıktaki ${confiscated.toFixed(0)} TL hasılata el koydu. Parayı biriktirmeden [Z] tuşuyla zulaya aktarmalıyım.`,
          'warning'
        );
      } else {
        this.pushEvent({
          type: 'zabita',
          text: 'Zabıta memuru kaldırımdan kalkman için uyardı; önünde para olmadığı için işlem yapmadan uzaklaştırdı.'
        });
      }
    }
  }

  public toggleBegging(): string {
    this.state.isBegging = !this.state.isBegging;
    if (this.state.isBegging) {
      return `Kaldırıma oturdun (${this.getPostureLabel()}). Hareket tuşuna basarsan güvenle ayağa kalkarsın.`;
    }
    return 'Ayağa kalktın.';
  }

  public cycleBeggingPosture(): string {
    const order: BeggingPosture[] = ['silent_sit', 'cardboard_sign', 'verbal_plea', 'sell_tissues', 'sell_water'];
    const idx = order.indexOf(this.state.beggingPosture);
    let next = order[(idx + 1) % order.length];
    if (next === 'sell_tissues' && this.state.inventory.tissueUnits <= 0) {
      next = 'sell_water';
    }
    if (next === 'sell_water' && !this.state.inventory.filledWaterBottles) {
      next = 'silent_sit';
    }
    this.state.beggingPosture = next;
    return `Yaklaşım değiştirildi: ${this.getPostureLabel()}`;
  }

  public getPostureLabel(): string {
    switch (this.state.beggingPosture) {
      case 'silent_sit':
        return 'Sessiz Oturuş (Düşük zabıta riski)';
      case 'cardboard_sign':
        return 'Karton Döviz: "İş & Ekmek" (Dengeli)';
      case 'verbal_plea':
        return 'Sözlü İsteme (Yüksek gelir, 2.2x Zabıta riski)';
      case 'sell_water':
        return `Su satışı (${this.state.inventory.filledWaterBottles} şişe)`;
      case 'sell_tissues':
        return `Mendil Satışı (${this.state.inventory.tissueUnits} adet kaldı)`;
    }
  }

  public stashPocketCash(): string {
    const room = REAL_WORLD_ECONOMY.MAX_HIDDEN_STASH_TL - this.state.economy.hiddenCashTL;
    if (room <= 0.01) {
      return `Gizli zula dolu (Maks. ${REAL_WORLD_ECONOMY.MAX_HIDDEN_STASH_TL} TL). Fazlasını gıda veya ekipmana yatırmalısın.`;
    }
    if (this.state.economy.pocketCashTL <= 0.01) {
      return 'Açıkta zulaya aktarılacak nakit yok.';
    }
    const move = Math.min(room, this.state.economy.pocketCashTL);
    this.state.economy.pocketCashTL = +(this.state.economy.pocketCashTL - move).toFixed(2);
    this.state.economy.hiddenCashTL = +(this.state.economy.hiddenCashTL + move).toFixed(2);
    return `${move.toFixed(2)} TL ayakkabı içindeki gizli zulaya saklandı (Zabıta el koyamaz).`;
  }

  public drinkCarriedWater(): string {
    if (this.state.inventory.filledWaterBottles <= 0) {
      return 'Çantanda dolu su şişesi yok. Cami şadırvanından doldurabilir veya Pet Su alabilirsin.';
    }
    this.state.inventory.filledWaterBottles -= 1;
    this.state.inventory.hasEmptyBottle = true;
    this.state.physiology.hydrationPct = clamp(this.state.physiology.hydrationPct + 32, 0, 100);
    return 'Çantandaki şişeden su içtin (+%32 Su). Boş şişeyi şadırvanda tekrar doldurabilirsin.';
  }

  public buyAndConsume(itemId: string): void {
    const item = Object.hasOwn(ITEMS,itemId)?ITEMS[itemId]:undefined;
    if (!item) return;
    if (!this.spendCash(item.priceTL)) {
      this.pushEvent({ type: 'warning', text: `Yetersiz nakit (${item.priceTL.toFixed(2)} TL gerekiyor).` });
      return;
    }
    const p = this.state.physiology;
    if (item.caloriesKcal) p.caloriesKcal = clamp(p.caloriesKcal + item.caloriesKcal, 0, 2800);
    if (item.hydrationDelta) p.hydrationPct = clamp(p.hydrationPct + item.hydrationDelta, 0, 100);
    if (item.tempBonusC) p.coreTempC = clamp(p.coreTempC + item.tempBonusC, 28, 37.0);
    if (item.moraleDelta) p.moralePct = clamp(p.moralePct + item.moraleDelta, 0, 100);
    if (item.grantsEmptyBottle) this.state.inventory.hasEmptyBottle = true;

    this.pushEvent({
      type: 'good',
      text: `${item.name} tüketildi (-${item.priceTL.toFixed(2)} TL).`
    });
  }

  public useFountain(mode: 'drink' | 'refill' | 'wash'): void {
    const p = this.state.physiology;
    if (mode === 'drink') {
      p.hydrationPct = clamp(p.hydrationPct + 35, 0, 100);
      this.pushEvent({ type: 'good', text: 'Şadırvandan soğuk su içtin (+%35 Su).' });
    } else if (mode === 'refill') {
      if (this.state.inventory.hasEmptyBottle && this.state.inventory.filledWaterBottles < 2) {
        this.state.inventory.filledWaterBottles += 1;
        this.pushEvent({ type: 'good', text: 'Pet şişeni ücretsiz doldurdun ([F] tuşuyla istediğin an içebilirsin).' });
      }
    } else if (mode === 'wash') {
      p.hygienePct = Math.max(p.hygienePct, Math.min(55, p.hygienePct + 22));
      p.wetnessPct = clamp(p.wetnessPct + 8, 0, 100);
      this.pushEvent({ type: 'info', text: 'Elini yüzünü yıkadın. Hijyen toparlandı (Şadırvan tavanı %55).' });
    }
    this.stepSimulation(0.08, false);
  }

  public scavengeSpot(spotId: string): string {
    const freeKg = this.state.economy.maxCarryKg - this.getCurrentCarryKg();
    if (freeKg <= 0.15) {
      return 'Taşıma kapasiten dolu! Hurdacıya gidip satmalı veya çuval almalısın.';
    }

    this.stepSimulation(0.25, true); // 15 oyun dakikası fiziksel arama
    this.state.physiology.hygienePct = clamp(this.state.physiology.hygienePct - 6, 0, 100);

    const isRichCardboard = spotId.includes('karton') || (this.state.hourFloat >= 19.5 && this.state.hourFloat <= 23);
    const isPrintShop = spotId.includes('sanayi');

    let foundCardboard = +(0.6 + Math.random() * (isRichCardboard ? 2.1 : 1.1)).toFixed(1);
    let foundPaper = +(Math.random() * (isPrintShop ? 1.6 : 0.7)).toFixed(1);
    let foundCan = +(Math.random() * 0.45).toFixed(1);

    const totalFound = foundCardboard + foundPaper + foundCan;
    if (totalFound > freeKg) {
      const ratio = freeKg / totalFound;
      foundCardboard = Math.floor(foundCardboard * ratio * 100) / 100;
      foundPaper = Math.floor(foundPaper * ratio * 100) / 100;
      foundCan = Math.floor(foundCan * ratio * 100) / 100;
    }

    this.state.economy.cardboardKg = +(this.state.economy.cardboardKg + foundCardboard).toFixed(2);
    this.state.economy.scrapPaperKg = +(this.state.economy.scrapPaperKg + foundPaper).toFixed(2);
    this.state.economy.recyclableKg = +(this.state.economy.recyclableKg + foundCan).toFixed(2);

    // %15 ihtimalle çöpte sağlam boş pet şişe bulma
    let extraNote = '';
    if (!this.state.inventory.hasEmptyBottle && Math.random() < 0.22) {
      this.state.inventory.hasEmptyBottle = true;
      extraNote = ' Ayrıca temizlenebilir bir boş pet şişe buldun!';
    }

    const msg = `15 dk arama sonucu: +${foundCardboard} kg karton, +${foundPaper} kg kağıt, +${foundCan} kg kutu/pet topladın.${extraNote}`;
    this.pushEvent({ type: 'info', text: msg });
    return msg;
  }

  public calculateScrapSaleValue(keep2KgCardboardForBed: boolean): number {
    const e = this.state.economy;
    const sellableCardboard = keep2KgCardboardForBed ? Math.max(0, e.cardboardKg - 2.0) : e.cardboardKg;
    const val =
      sellableCardboard * REAL_WORLD_ECONOMY.SCRAP_CARDBOARD_TL_PER_KG +
      e.scrapPaperKg * REAL_WORLD_ECONOMY.SCRAP_WHITE_PAPER_TL_PER_KG +
      e.recyclableKg * REAL_WORLD_ECONOMY.SCRAP_CAN_PET_TL_PER_KG;
    return +val.toFixed(2);
  }

  public sellScrap(keep2KgCardboardForBed: boolean): string {
    const earned = this.calculateScrapSaleValue(keep2KgCardboardForBed);
    if (earned <= 0.1) return 'Satılacak yeterli hurda yok.';

    this.state.economy.cardboardKg = keep2KgCardboardForBed
      ? Math.min(this.state.economy.cardboardKg, 2.0)
      : 0;
    this.state.economy.scrapPaperKg = 0;
    this.state.economy.recyclableKg = 0;
    this.state.economy.pocketCashTL = +(this.state.economy.pocketCashTL + earned).toFixed(2);
    this.state.physiology.moralePct = clamp(this.state.physiology.moralePct + 4, 0, 100);

    const msg = `Kantar tartımı tamamlandı: +${earned.toFixed(2)} TL nakit aldın.`;
    this.pushEvent({ type: 'good', text: msg });
    return msg;
  }

  public buyEquipment(itemId: string): string {
    const item = Object.hasOwn(ITEMS,itemId)?ITEMS[itemId]:undefined;
    const owned:Record<string,boolean>={
      hurda_cuvali:this.state.inventory.hasSack,el_arabasi:this.state.inventory.hasCart,
      ikinci_el_kazak:this.state.inventory.hasSweater,kislik_mont:this.state.inventory.hasWinterCoat
    };
    if(Object.hasOwn(owned,itemId)&&owned[itemId])return 'Bu eşya zaten sende.';
    if (!item || !this.spendCash(item.priceTL)) {
      return 'Nakit yeterli değil.';
    }
    const inv = this.state.inventory;
    if (itemId === 'mendil_paketi_10lu') {
      inv.tissueUnits += 10;
      this.state.beggingPosture = 'sell_tissues';
      this.addNotebookEntry('Toptan mendil aldım. Artık dilenmek yerine mendil satarak daha yüksek gelir ve moral kazanabilirim.', 'economy');
      return `10 adet kağıt mendil aldın. Yaklaşımın otomatik olarak 'Mendil Satışı' moduna geçti!`;
    }
    if (itemId === 'hurda_cuvali' && !inv.hasSack) {
      inv.hasSack = true;
      this.state.economy.maxCarryKg += item.carryBonusKg ?? 14;
      return `Hurda çuvalı aldın! Taşıma kapasiten ${this.state.economy.maxCarryKg} kg oldu.`;
    }
    if (itemId === 'el_arabasi' && !inv.hasCart) {
      inv.hasCart = true;
      this.state.economy.maxCarryKg += item.carryBonusKg ?? 43;
      return `Çekçekli hurda arabası aldın! Artık tek seferde ${this.state.economy.maxCarryKg} kg geri dönüşüm taşıyabilirsin.`;
    }
    if (itemId === 'ikinci_el_kazak' && !inv.hasSweater) {
      inv.hasSweater = true;
      inv.clothingClo = +(inv.clothingClo + (item.cloBonus ?? 0.38)).toFixed(2);
      return `Yün kazak giydin. Kıyafet yalıtımın ${inv.clothingClo} clo seviyesine yükseldi.`;
    }
    if (itemId === 'kislik_mont' && !inv.hasWinterCoat) {
      inv.hasWinterCoat = true;
      inv.clothingClo = +(inv.clothingClo + (item.cloBonus ?? 0.85)).toFixed(2);
      return `Kalın kışlık montu giydin! Dondurucu soğuğa karşı güçlü yalıtım (${inv.clothingClo} clo) kazandın.`;
    }
    return `${item.name} alındı.`;
  }

  public askBakeryForStaleBread(): string {
    this.state.flags.askedBakeryToday = true;
    const chance = 0.45 + this.state.social.artisanTrust * 0.005;
    if (Math.random() < chance) {
      this.state.physiology.caloriesKcal = clamp(this.state.physiology.caloriesKcal + 460, 0, 2800);
      this.state.physiology.moralePct = clamp(this.state.physiology.moralePct + 5, 0, 100);
      return 'Mahmut Usta rafta kalan akşam ekmeklerinden birini kağıda sarıp uzattı (+460 kcal, Ücretsiz).';
    }
    return 'Mahmut Usta: "Bugün hiç artmadı kardeşim, yarın akşam uğra."';
  }

  public askSoupShopBackdoor(): string {
    this.state.flags.askedSoupToday = true;
    const chance = 0.40 + this.state.social.artisanTrust * 0.006;
    if (Math.random() < chance) {
      const p = this.state.physiology;
      p.caloriesKcal = clamp(p.caloriesKcal + 500, 0, 2800);
      p.coreTempC = clamp(p.coreTempC + 0.65, 28, 36.9);
      p.hydrationPct = clamp(p.hydrationPct + 16, 0, 100);
      return 'Salih Usta kazanın dibinde kalan sıcak mercimek çorbasını plastik kaseyle verdi (+500 kcal, +0.65°C Isı).';
    }
    return 'Salih Usta: "Kazan bu akşam erken bitti, kusura bakma."';
  }

  public helpCleanTeaStall(): string {
    if(this.state.flags.helpedTeaStallToday)return 'Bugün çay ocağını zaten temizledin.';
    this.state.flags.helpedTeaStallToday = true;
    this.stepSimulation(0.5, true);
    this.state.social.artisanTrust = clamp(this.state.social.artisanTrust + 7, 0, 100);
    const freeKg = Math.max(0, this.state.economy.maxCarryKg - this.getCurrentCarryKg());
    const addedCardboard = Math.min(1.2, freeKg);
    this.state.economy.cardboardKg = +(this.state.economy.cardboardKg + addedCardboard).toFixed(2);
    this.state.physiology.coreTempC = clamp(this.state.physiology.coreTempC + 0.25, 28, 36.9);
    this.addNotebookEntry(
      `Çarşı esnafına yardım ettim (Esnaf Güveni: ${this.state.social.artisanTrust}/100). Güven 35 ve Hijyen %50 olduğunda Çorbacıda akşam bulaşık yevmiyesi alabilirim.`,
      'social'
    );
    return `Çay ocağının önünü süpürdün. Çaycı ikram olarak sıcak çay verdi, +${addedCardboard.toFixed(1)} kg kuru karton ve +7 Esnaf Güveni kazandın!`;
  }

  public dayJob(kind:'bakery'|'construction') {
    const bakery=kind==='bakery';
    const s=this.state;
    const wage=bakery?720:900;
    const hours=bakery?4:5;
    const available=!s.flags.workedShiftToday && !s.infection &&
      s.hourFloat>=(bakery?7:8) && s.hourFloat<12 && s.social.artisanTrust>=(bakery?40:55) &&
      s.physiology.fatiguePct<55 && s.physiology.caloriesKcal>=900 &&
      (bakery?s.physiology.hygienePct>=50:s.inventory.hasWinterCoat);
    return {wage,hours,available};
  }

  public workDayJob(kind:'bakery'|'construction'):string {
    const {hours,wage,available}=this.dayJob(kind);
    if(!available)return 'Bugün bu vardiyaya giremezsin.';
    const s=this.state, day=s.day;
    s.flags.workedShiftToday=true;
    s.isBegging=false;
    const sheltered=s.isShelteredUnderRoof;
    s.isShelteredUnderRoof=kind==='bakery';
    for(let i=0;i<hours*4 && s.day===day;i++)this.stepSimulation(.25,true);
    s.isShelteredUnderRoof=sheltered;
    if(day!==s.day)return 'Vardiyayı tamamlayamadın.';
    s.economy.pocketCashTL+=wage;
    s.social.artisanTrust=Math.min(100,s.social.artisanTrust+4);
    const message=`${kind==='bakery'?'Fırın':'İnşaat'} vardiyasını bitirdin. +${wage} TL`;
    this.addNotebookEntry(message,'economy');
    return message;
  }

  public visitClinic():string {
    const s=this.state;
    if(!s.infection||s.hourFloat<8||s.hourFloat>=17)return 'Poliklinik 08.00–17.00 arasında açık.';
    s.isBegging=false;
    s.infection=false;
    s.physiology.hygienePct=Math.max(55,s.physiology.hygienePct);
    this.stepSimulation(.5,false);
    this.addNotebookEntry('Belediye polikliniğinde tedavi oldum.','survival');
    return 'Tedavin tamamlandı. Sabah vardiyalarına yeniden girebilirsin.';
  }

  public workDishwasherShift(): string {
    if(this.state.flags.workedShiftToday||this.state.social.artisanTrust<35||
       this.state.physiology.hygienePct<50||this.state.hourFloat<18||this.state.hourFloat>=22)
      return 'Bu vardiyaya şu anda giremezsin.';
    this.state.flags.workedShiftToday = true;
    this.state.isBegging = false;
    // 3 saat sıcak mutfakta çalışma
    this.state.hourFloat += 3;
    if (this.state.hourFloat >= 24) {
      this.state.hourFloat -= 24;
      this.state.day++;
      this.onNewDay();
    }
    const p = this.state.physiology;
    p.coreTempC = 36.8;
    p.wetnessPct = 5;
    p.caloriesKcal = clamp(p.caloriesKcal + 380, 0, 2800); // İş sonrası personel çorbası net kazancı
    p.hydrationPct = clamp(p.hydrationPct + 20, 0, 100);
    p.fatiguePct = clamp(p.fatiguePct + 22, 0, 100);
    p.moralePct = clamp(p.moralePct + 14, 0, 100);
    this.state.social.artisanTrust = clamp(this.state.social.artisanTrust + 8, 0, 100);
    this.state.economy.pocketCashTL = +(this.state.economy.pocketCashTL + REAL_WORLD_ECONOMY.DISHWASHER_DAILY_WAGE_TL).toFixed(2);

    const msg = `3 saat bulaşık yıkadın. Salih Usta yevmiyeni (${REAL_WORLD_ECONOMY.DISHWASHER_DAILY_WAGE_TL} TL) ve sıcak akşam yemeğini verdi!`;
    this.pushEvent({ type: 'good', text: msg });
    return msg;
  }

  /**
   * Sokakta (kaldırım / saçak altı / altgeçit) 2 saatlik kontrollü uyku.
   * Hipotermi tehlikesi (< 33.0°C) oluşursa uyku otomatik bölünür.
   */
  public restOnStreet(hoursToSleep = 2.0): string {
    this.state.isBegging = false;
    const hasCardboardBed = this.state.economy.cardboardKg >= 2.0;
    const step = 0.25; // 15'er dakikalık güvenlik dilimleri
    let slept = 0;

    while (slept < hoursToSleep) {
      this.stepSimulation(step, false, true);
      this.state.physiology.fatiguePct = clamp(this.state.physiology.fatiguePct - 11.5 * step * 4, 0, 100);
      slept += step;

      if (this.state.physiology.coreTempC < 33.2) {
        return `Şiddetli soğuk ve titreme yüzünden ${slept.toFixed(1)} saat sonra uyandın! (Vücut ısısı: ${this.state.physiology.coreTempC.toFixed(1)}°C — Acil sıcak çay/çorba veya saçak altı + 2 kg karton bul!)`;
      }
    }

    // Gece dışarıda uyurken hırsızlık riski kontrolü
    const nb = this.getCurrentNeighborhood();
    if ((this.state.hourFloat >= 23 || this.state.hourFloat <= 5.5) && this.state.economy.pocketCashTL > 20) {
      if (Math.random() < nb.nightRobberyRisk * 0.5) {
        const stolen = +(this.state.economy.pocketCashTL * 0.6).toFixed(2);
        this.state.economy.pocketCashTL = +(this.state.economy.pocketCashTL - stolen).toFixed(2);
        return `${slept.toFixed(0)} saat uyudun ama gece cebindeki açıktaki paranın ${stolen} TL’si çalındı! (Zuladaki para güvende).`;
      }
    }

    return hasCardboardBed
      ? `Altına 2 kg kuru karton sererek ${slept.toFixed(0)} saat dinlendin. Yorgunluğun azaldı.`
      : `Kartonsuz soğuk zeminde ${slept.toFixed(0)} saat kestirdin. Beton ısı çekti ama biraz dinlendin.`;
  }

  public sleepInMunicipalShelter(): string {
    this.state.isBegging = false;
    // Sabah 07:00'ye kadar güvenli uyku
    const hoursUntilMorning = this.state.hourFloat <= 24 ? (24 - this.state.hourFloat + 7) : 8;
    this.state.day += 1;
    this.state.hourFloat = 7.0;
    this.onNewDay();

    const p = this.state.physiology;
    p.coreTempC = 36.8;
    p.wetnessPct = 0;
    p.hygienePct = 92; // Sıcak duş
    p.fatiguePct = 8;
    p.caloriesKcal = clamp(p.caloriesKcal + 420 - hoursUntilMorning * 52, 350, 2800); // Akşam çorbası - gece BMR
    p.hydrationPct = Math.max(p.hydrationPct, 82);
    p.moralePct = clamp(p.moralePct + 12, 0, 100);

    // Dışarıda bırakılan hurda için %35 çalınma riski
    let scrapNote = '';
    if (this.getCurrentCarryKg() > 0.5 && Math.random() < 0.35) {
      this.state.economy.cardboardKg = 0;
      this.state.economy.scrapPaperKg = 0;
      this.state.economy.recyclableKg = 0;
      scrapNote = ' Ancak kapı dışına bıraktığın hurda yığını gece başkaları tarafından alınmış.';
    }

    const msg = `Belediye Kış Barınağında sıcak duş aldın, çorba içtin ve sabah 07:00'ye kadar güvende uyudun.${scrapNote}`;
    this.pushEvent({ type: 'good', text: msg });
    return msg;
  }

  public travelToNeighborhood(targetId: NeighborhoodId): string {
    if(!Object.hasOwn(NEIGHBORHOODS,targetId))return 'Mahalle bulunamadı.';
    if (targetId === this.state.neighborhoodId) {
      return `Zaten ${NEIGHBORHOODS[targetId].name} bölgesindesin.`;
    }
    this.state.isBegging = false;
    // Mahalleler arası yürüyüş 20 oyun dakikası sürer
    this.stepSimulation(20 / 60, true);
    this.state.neighborhoodId = targetId;
    this.state.playerX = -2;
    this.state.playerZ = -0.3;
    const nb = NEIGHBORHOODS[targetId];
    this.pushEvent({ type: 'info', text: `${nb.name} bölgesine yürüdün (20 dk).` });
    return `${nb.name} bölgesine ulaştın.`;
  }

  public completeEscapeFromStreets(): string {
    if(this.state.escapedStreets)return 'Odanın anahtarı sende.';
    if (!this.spendCash(REAL_WORLD_ECONOMY.ROOM_DEPOSIT_GOAL_TL)) {
      return 'Depozito için yeterli birikimin yok.';
    }
    this.state.escapedStreets = true;
    if(this.state.day<=18)this.addNotebookEntry('18 günlük hedefi tamamladım.','survival');
    this.addNotebookEntry(
      `${this.state.day}. günde bekar odası depozitosunu ödeyip sıcak bir çatıya ve düzenli hayata kavuştum!`,
      'survival'
    );
    return `Tebrikler! ${this.state.day}. günde sokaktan kurtulup kendi odanın anahtarını aldın. Artık başının üstünde sıcak bir çatı ve kayıtlı bir işin var.`;
  }

  /**
   * Mevcut mahalle ve saat için beklenen saatlik yaya akışı.
   */
  public getExpectedPedestriansPerHour(): number {
    const nb = this.getCurrentNeighborhood();
    const hourMult = getHourlyFootTrafficMultiplier(this.state.hourFloat);
    let weatherMult = 1.0;
    if (this.state.weather === 'rain') weatherMult = 0.60;
    if (this.state.weather === 'snow') weatherMult = 0.48;
    const {day,hourFloat,neighborhoodId}=this.state;
    const friday=day%7===5&&neighborhoodId==='meydan_cami'&&hourFloat>=11&&hourFloat<15;
    const market=day%7===0&&neighborhoodId==='esnaf_carsisi'&&hourFloat>=8&&hourFloat<16;
    const payday=day%30===15&&hourFloat>=16&&hourFloat<20;
    return Math.round(nb.baseFootTrafficPerHour * hourMult * weatherMult *
      (friday?1.85:market?1.6:payday?1.4:1));
  }

  public findNearestSpot(maxDist = 3.2): StreetSpot | null {
    const nb = this.getCurrentNeighborhood();
    let best: StreetSpot | null = null;
    let bestDist = maxDist;
    for (const s of nb.spots) {
      const dx = s.x - this.state.playerX;
      const dz = s.z - this.state.playerZ;
      const d = Math.hypot(dx, dz);
      if (d < bestDist) {
        bestDist = d;
        best = s;
      }
    }
    return best;
  }
}

function clamp(v: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, v));
}
