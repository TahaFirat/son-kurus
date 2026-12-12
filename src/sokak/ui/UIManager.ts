import { GameEngine } from '../core/GameEngine.js';
import { NEIGHBORHOODS, type NeighborhoodId, type StreetSpot, type WeatherCondition } from '../data/WorldData.js';

export interface UIActions {
  onInteractSpot: (spot: StreetSpot) => void;
  onToggleBegging: () => void;
  onCyclePosture: () => void;
  onStashCash: () => void;
  onDrinkBottle: () => void;
  onRestStreet: () => void;
  onOpenNotebook: () => void;
  onSaveGame: () => void;
  onResetGame: () => void;
  onToggleMute: () => void;
  onTravel: (id: NeighborhoodId) => void;
}

/**
 * Düşük çözünürlüklü Three.js Pixel-Art sahnesinin üzerinde keskin HiDPI
 * Türkçe tipografiyle çalışan HUD ve bildirim yöneticisi.
 */
export class UIManager {
  private readonly root: HTMLElement;
  private readonly toastStack: HTMLElement;
  private readonly topBar = document.createElement('div');
  private readonly bottomBar = document.createElement('div');
  private readonly actions: UIActions;

  // Dinamik güncellenen referanslar
  private elPlaceTitle = document.createElement('div');
  private elPlaceSub = document.createElement('div');
  private statEls = new Map<string, { val: HTMLElement; fill: HTMLElement }>();
  private elWallet = document.createElement('div');
  private elInteractBtn = document.createElement('button');
  private elBegBtn = document.createElement('button');
  private elPostureBtn = document.createElement('button');
  private elWaterBtn = document.createElement('button');
  private elMuteBtn = document.createElement('button');
  private currentNearestSpot: StreetSpot | null = null;

  constructor(root: HTMLElement, toastStack: HTMLElement, actions: UIActions) {
    this.root = root;
    this.toastStack = toastStack;
    this.actions = actions;
    this.buildDOM();
  }

  private buildDOM(): void {
    this.root.textContent = '';
    this.topBar.className = 'hud-bar';
    this.bottomBar.className = 'hud-bar';

    // 1. Üst Sol: Mahalle, Saat ve Hava Durumu
    const leftGroup = document.createElement('div');
    leftGroup.className = 'hud-group';

    const badge = document.createElement('div');
    badge.className = 'place-badge';
    this.elPlaceTitle.className = 'place-title';
    this.elPlaceSub.className = 'place-sub';
    badge.append(this.elPlaceTitle, this.elPlaceSub);
    leftGroup.appendChild(badge);

    // 2. Üst Orta: Fizyolojik Göstergeler
    const statsGroup = document.createElement('div');
    statsGroup.className = 'hud-group';
    const defs = [
      { key: 'temp', label: 'Vücut Isısı' },
      { key: 'kcal', label: 'Kalori' },
      { key: 'water', label: 'Su' },
      { key: 'hygiene', label: 'Hijyen' },
      { key: 'wet', label: 'Islaklık' },
      { key: 'morale', label: 'Moral' }
    ];
    for (const d of defs) {
      const chip = document.createElement('div');
      chip.className = 'stat-chip';
      const head = document.createElement('div');
      head.className = 'stat-head';
      const lbl = document.createElement('span');
      lbl.textContent = d.label;
      const val = document.createElement('span');
      val.className = 'stat-val';
      head.append(lbl, val);

      const track = document.createElement('div');
      track.className = 'stat-track';
      const fill = document.createElement('div');
      fill.className = 'stat-fill';
      track.appendChild(fill);

      chip.append(head, track);
      statsGroup.appendChild(chip);
      this.statEls.set(d.key, { val, fill });
    }

    // 3. Üst Sağ: Nakit, Zula, Yük ve Sistem Düğmeleri
    const rightGroup = document.createElement('div');
    rightGroup.className = 'hud-group';

    this.elWallet.style.fontSize = '13px';
    this.elWallet.style.fontWeight = '700';
    this.elWallet.style.lineHeight = '1.35';
    this.elWallet.style.padding = '4px 8px';
    this.elWallet.style.background = 'var(--ui-panel)';
    this.elWallet.style.border = '1px solid var(--ui-border)';
    this.elWallet.style.borderRadius = '6px';

    const nbBtn = this.makeBtn('Defter', 'N', () => this.actions.onOpenNotebook());
    const saveBtn = this.makeBtn('Kaydet', '', () => this.actions.onSaveGame());
    this.elMuteBtn = this.makeBtn('Ses: Açık', 'M', () => this.actions.onToggleMute());
    const resetBtn = this.makeBtn('Sıfırla', '', () => this.actions.onResetGame());

    const menu = document.createElement('a');
    menu.className = 'btn';
    menu.href = './index.html';
    menu.textContent = 'Ana menü';
    rightGroup.append(this.elWallet, nbBtn, saveBtn, this.elMuteBtn, resetBtn, menu);
    this.topBar.append(leftGroup, statsGroup, rightGroup);

    // 4. Alt Çubuk: Bağlamsal Etkileşim + Sokak Komutları + Mahalle Geçişi
    const actLeft = document.createElement('div');
    actLeft.className = 'hud-group';

    this.elInteractBtn = this.makeBtn('Yakında Etkileşim Yok', 'E', () => {
      if (this.currentNearestSpot) this.actions.onInteractSpot(this.currentNearestSpot);
    });
    this.elInteractBtn.classList.add('btn-primary');

    this.elBegBtn = this.makeBtn('Otur & Dilen', 'B', () => this.actions.onToggleBegging());
    this.elPostureBtn = this.makeBtn('Yaklaşım', 'C', () => this.actions.onCyclePosture());
    const stashBtn = this.makeBtn('Zulaya Sakla', 'Z', () => this.actions.onStashCash());
    this.elWaterBtn = this.makeBtn('Şişeden İç (0)', 'F', () => this.actions.onDrinkBottle());
    const restBtn = this.makeBtn('2 Saat Kestir', 'R', () => this.actions.onRestStreet());

    actLeft.append(
      this.elInteractBtn,
      this.elBegBtn,
      this.elPostureBtn,
      stashBtn,
      this.elWaterBtn,
      restBtn
    );

    const navRight = document.createElement('div');
    navRight.className = 'hud-group';
    const nbKeys: NeighborhoodId[] = ['meydan_cami', 'esnaf_carsisi', 'sanayi_hurda', 'altgecit_barinak'];
    const shortNames = ['Meydan', 'Çarşı', 'Sanayi', 'Altgeçit/Barınak'];
    nbKeys.forEach((id, i) => {
      const b = this.makeBtn(shortNames[i], String(i + 1), () => this.actions.onTravel(id));
      b.dataset.nbId = id;
      navRight.appendChild(b);
    });

    this.bottomBar.append(actLeft, navRight);
    this.root.append(this.topBar, this.bottomBar);
  }

  private makeBtn(text: string, keyHint: string, onClick: () => void): HTMLButtonElement {
    const b = document.createElement('button');
    b.className = 'btn';
    const label = document.createElement('span');
    label.className = 'btn-label';
    label.textContent = text;
    b.appendChild(label);
    if (keyHint) {
      const k = document.createElement('span');
      k.className = 'kbd';
      k.textContent = keyHint;
      b.appendChild(k);
    }
    b.addEventListener('click', onClick);
    return b;
  }

  private setBtnText(btn: HTMLButtonElement, text: string): void {
    const span = btn.querySelector('.btn-label');
    if (span) span.textContent = text;
  }

  public update(engine: GameEngine, nearestSpot: StreetSpot | null, muted: boolean): void {
    const s = engine.getState();
    const p = s.physiology;
    const nb = NEIGHBORHOODS[s.neighborhoodId];
    this.bottomBar.hidden = s.escapedStreets;
    this.currentNearestSpot = nearestSpot;

    this.elPlaceTitle.textContent = s.escapedStreets
      ? `${s.day}. gün · Kendi odanın anahtarını aldın!`
      : `${nb.index}. ${nb.name}`;
    const weatherLabel = formatWeatherTR(s.weather);
    const tEff = engine.getEffectiveAmbientTempC();
    const roofText = s.isShelteredUnderRoof ? 'Saçak Altı' : 'Açık Alan';
    this.elPlaceSub.textContent =
      `Gün ${s.day} · ${engine.formatClock()} · ${weatherLabel} (${tEff}°C) · ${roofText} · ~${engine.getExpectedPedestriansPerHour()} yaya/sa`;

    // Vücut Sıcaklığı (29..37°C)
    const tempPct = Math.max(0, Math.min(100, ((p.coreTempC - 29) / 8) * 100));
    this.updateStat(
      'temp',
      `${p.coreTempC.toFixed(1)}°C${s.isShivering ? ' ❄' : ''}`,
      tempPct,
      p.coreTempC < 34.8 ? 'var(--ui-danger)' : p.coreTempC < 36.0 ? 'var(--ui-cold)' : 'var(--ui-good)'
    );

    // Kalori (0..2500 kcal)
    const kcalPct = Math.max(0, Math.min(100, (p.caloriesKcal / 2400) * 100));
    this.updateStat(
      'kcal',
      `${Math.round(p.caloriesKcal)}`,
      kcalPct,
      p.caloriesKcal < 350 ? 'var(--ui-danger)' : 'var(--ui-action)'
    );

    this.updateStat(
      'water',
      `%${Math.round(p.hydrationPct)}`,
      p.hydrationPct,
      p.hydrationPct < 30 ? 'var(--ui-danger)' : 'var(--ui-cold)'
    );

    this.updateStat(
      'hygiene',
      `%${Math.round(p.hygienePct)}`,
      p.hygienePct,
      p.hygienePct < 22 ? 'var(--ui-danger)' : 'var(--ui-good)'
    );

    this.updateStat(
      'wet',
      `%${Math.round(p.wetnessPct)}`,
      p.wetnessPct,
      p.wetnessPct > 45 ? 'var(--ui-cold)' : '#64748b'
    );

    this.updateStat(
      'morale',
      `%${Math.round(p.moralePct)}`,
      p.moralePct,
      p.moralePct < 25 ? 'var(--ui-danger)' : '#c084fc'
    );

    const loadKg = engine.getCurrentCarryKg();
    this.elWallet.textContent =
      `Açık: ${s.economy.pocketCashTL.toFixed(2)} TL | Zula: ${s.economy.hiddenCashTL.toFixed(2)} TL\n` +
      `Yük: ${loadKg.toFixed(1)}/${s.economy.maxCarryKg.toFixed(0)} kg (Karton: ${s.economy.cardboardKg.toFixed(1)} kg)`;
    this.elWallet.style.whiteSpace = 'pre-line';

    if (nearestSpot) {
      this.elInteractBtn.disabled = false;
      this.setBtnText(this.elInteractBtn, `${nearestSpot.name}`);
    } else {
      this.elInteractBtn.disabled = true;
      this.setBtnText(this.elInteractBtn, 'Noktaya Yaklaş');
    }

    this.setBtnText(this.elBegBtn, s.isBegging ? 'Ayağa Kalk' : 'Otur & Dilen');
    this.elBegBtn.classList.toggle('btn-active', s.isBegging);

    this.setBtnText(this.elPostureBtn, engine.getPostureLabel().split(' (')[0]);
    this.setBtnText(this.elWaterBtn, `Su İç (${s.inventory.filledWaterBottles})`);
    this.setBtnText(this.elMuteBtn, muted ? 'Ses: Kapalı' : 'Ses: Açık');

    this.bottomBar.querySelectorAll<HTMLButtonElement>('button[data-nb-id]').forEach((b) => {
      b.classList.toggle('btn-active', b.dataset.nbId === s.neighborhoodId);
    });
  }

  private updateStat(key: string, text: string, pct: number, color: string): void {
    const ref = this.statEls.get(key);
    if (!ref) return;
    ref.val.textContent = text;
    ref.fill.style.width = `${Math.max(0, Math.min(100, pct))}%`;
    ref.fill.style.backgroundColor = color;
  }

  public showToast(message: string, tone: 'info' | 'good' | 'warning' | 'danger' = 'info'): void {
    const item = document.createElement('div');
    item.className = 'toast-item';
    if (tone === 'good') item.style.borderLeftColor = 'var(--ui-good)';
    if (tone === 'warning' || tone === 'danger') item.style.borderLeftColor = 'var(--ui-danger)';
    item.textContent = message;
    this.toastStack.prepend(item);

    while (this.toastStack.children.length > 4) {
      this.toastStack.lastElementChild?.remove();
    }

    window.setTimeout(() => {
      item.remove();
    }, 4600);
  }
}

function formatWeatherTR(w: WeatherCondition): string {
  switch (w) {
    case 'clear_cold':
      return 'Açık Ayaz';
    case 'overcast':
      return 'Kapalı Soğuk';
    case 'rain':
      return 'Soğuk Yağmur';
    case 'snow':
      return 'Kar Yağışlı';
  }
}
