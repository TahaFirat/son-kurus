import { GameEngine } from '../core/GameEngine.js';
import { REAL_WORLD_ECONOMY } from '../data/WorldData.js';

/**
 * Oyuncunun sokak istihbaratını, 2026 gerçek fiyat/hayatta kalma rehberini,
 * kurtuluş hedefi ilerlemesini ve geçmiş kayıtlarını gösteren Defter bileşeni.
 */
export class NotebookUI {
  private readonly backdrop: HTMLElement;
  private openState = false;

  constructor(backdrop: HTMLElement) {
    this.backdrop = backdrop;
    window.addEventListener('keydown', (e) => {
      if (this.openState && e.key === 'Escape') {
        e.preventDefault();
        this.close();
      }
    });
  }

  public isOpen(): boolean {
    return this.openState;
  }

  public toggle(engine: GameEngine): void {
    if (this.openState) this.close();
    else this.open(engine);
  }

  public open(engine: GameEngine): void {
    this.openState = true;
    this.render(engine);
    this.backdrop.classList.add('open');
    this.backdrop.querySelector<HTMLButtonElement>('.modal-header button')?.focus();
  }

  public close(): void {
    this.openState = false;
    this.backdrop.classList.remove('open');
    this.backdrop.textContent = '';
  }

  private render(engine: GameEngine): void {
    const s = engine.getState();
    const totalCash = engine.getSpendableCash();
    const progressPct = Math.min(100, (totalCash / REAL_WORLD_ECONOMY.ROOM_DEPOSIT_GOAL_TL) * 100);

    this.backdrop.textContent = '';
    const card = document.createElement('div');
    card.className = 'modal-card';

    const header = document.createElement('div');
    header.className = 'modal-header';

    const title = document.createElement('div');
    title.className = 'speaker-name';
    title.textContent = `Sokak Hayatta Kalma Defteri · Gün ${s.day}`;

    const closeBtn = document.createElement('button');
    closeBtn.className = 'btn';
    closeBtn.textContent = 'Kapat [N / Esc]';
    closeBtn.addEventListener('click', () => this.close());
    header.append(title, closeBtn);

    // Kurtuluş Hedefi Kartı
    const goalBox = document.createElement('div');
    goalBox.style.background = 'var(--ui-panel)';
    goalBox.style.border = '1px solid var(--ui-border)';
    goalBox.style.borderRadius = '8px';
    goalBox.style.padding = '12px 14px';
    goalBox.style.marginBottom = '14px';

    const goalText = document.createElement('div');
    goalText.style.fontSize = '14px';
    goalText.style.marginBottom = '8px';
    goalText.textContent = `Ana Hedef (Bekar Odası Depozitosu ve Kayıtlı Hayat): ${totalCash.toFixed(2)} / ${REAL_WORLD_ECONOMY.ROOM_DEPOSIT_GOAL_TL} TL (%${progressPct.toFixed(1)})`;

    const barWrap = document.createElement('div');
    barWrap.className = 'stat-track';
    barWrap.style.height = '8px';
    const barFill = document.createElement('div');
    barFill.className = 'stat-fill';
    barFill.style.width = `${progressPct}%`;
    barFill.style.background = 'var(--ui-good)';
    barWrap.appendChild(barFill);
    goalBox.append(goalText, barWrap);

    const route = document.createElement('p');
    const trust=s.social.artisanTrust;
    route.textContent=s.escapedStreets?'Odanın anahtarını aldın.':
      s.infection?'Önce meydandaki polikliniğe git.':
      progressPct>=100?'Depozito hazır. Sanayideki hırdavatçıya git.':
      trust<35?`Çay ocağında çalışarak esnaf güvenini 35’e çıkar. Şu an ${trust}.`:
      s.flags.workedShiftToday?'Bugünkü iş tamam. Saat 19.00–21.00 arasında barınağa git.':
      trust<40?'Çorbacıda 18.00’den sonra bulaşık vardiyasına gir.':
      trust>=55&&s.inventory.hasWinterCoat?'Sabah sanayiye git. Hırdavatçı inşaat için işçi arıyor.':
      'Sabah fırına uğra. Mahmut Usta öğlene kadar işçi arıyor.';
    goalBox.appendChild(route);

    // Saha kuralları özeti
    const tips = document.createElement('div');
    tips.style.fontSize = '13px';
    tips.style.lineHeight = '1.55';
    tips.style.color = 'var(--ui-muted)';
    tips.style.marginBottom = '14px';
    tips.style.whiteSpace='pre-line';
    tips.textContent =
      (s.day<=18?`• 18 günlük hedef · Bugün dâhil ${19-s.day} gün kaldı.\n`:'• 18 gün geçti. Oda için birikim yapmaya devam edebilirsin.\n') +
      (s.infection?'• Enfeksiyon için 08.00–17.00 arasında şadırvandan polikliniğe git.\n':'') +
      `• Sabah fırına veya hırdavatçıya uğra. Fırın 40, inşaat 55 güven ister. Akşam çorbacıda bulaşık işi var.\n` +
      `• Cuma öğlen meydan, pazar sabahı çarşı kalabalıklaşır. Ayın 15’inde iş çıkışını değerlendir.\n` +
      `• Dolu şişen varken C ile su satışını seç, B ile satışa başla. Kumandada Y ve X kullan. A etkileşim, B geri, Menü defter.\n` +
      `• Kıyafet Yalıtımı: ${s.inventory.clothingClo.toFixed(2)} clo | Esnaf Güveni: ${s.social.artisanTrust}/100 | Dolu Su Şişesi: ${s.inventory.filledWaterBottles} | Mendil Stoğu: ${s.inventory.tissueUnits}\n` +
      `• Islak kıyafet 5°C soğukta ısı kaybını 2 katına çıkarır. Yağmurda bina tentelerinin [Saçak Altı] altına sığın.\n` +
      `• Zabıta yakalarsa yalnızca açıktaki parana el koyar; [Z] tuşuyla 150 TL'ye kadar gizli zulaya sakla.\n` +
      `• Sanayi Spotçusundan 45 TL'ye 10'lu mendil alıp satmak dilencilikten çok daha yüksek gelir ve moral verir.`;

    const listTitle = document.createElement('div');
    listTitle.style.fontWeight = '700';
    listTitle.style.marginBottom = '8px';
    listTitle.textContent = 'Son Kayıtlar ve Gözlemler';

    const logList = document.createElement('div');
    logList.style.display = 'flex';
    logList.style.flexDirection = 'column';
    logList.style.gap = '6px';

    for (const entry of s.notebook) {
      const row = document.createElement('div');
      row.style.background = 'var(--ui-panel)';
      row.style.padding = '8px 10px';
      row.style.borderRadius = '6px';
      row.style.fontSize = '13px';
      row.style.borderLeft =
        entry.category === 'warning'
          ? '3px solid var(--ui-danger)'
          : entry.category === 'economy'
          ? '3px solid var(--ui-action)'
          : '3px solid var(--ui-good)';
      row.textContent = `[Gün ${entry.day} · ${entry.timeStr}] ${entry.text}`;
      logList.appendChild(row);
    }

    card.append(header, goalBox, tips, listTitle, logList);
    this.backdrop.appendChild(card);
  }
}
