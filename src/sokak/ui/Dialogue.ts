import { GameEngine } from '../core/GameEngine.js';
import type { StreetSpot } from '../data/WorldData.js';
import { buildSpotDialogue, type DialoguePayload } from '../data/GameContent.js';

/**
 * Klavye (1-9 veya Tab/Enter/Escape) ve dokunmatik uyumlu,
 * çift tıklama kilitli güvenli diyalog ekranı.
 */
export class DialogueUI {
  private readonly backdrop: HTMLElement;
  private isOpenFlag = false;
  private lockedUntil = 0;
  private onAfterAction?: () => void;

  constructor(backdrop: HTMLElement, onAfterAction?: () => void) {
    this.backdrop = backdrop;
    this.onAfterAction = onAfterAction;

    window.addEventListener('keydown', (e) => {
      if (!this.isOpenFlag) return;
      if (/^[1-9]$/.test(e.key)) {
        e.preventDefault();
        if (!e.repeat) this.backdrop.querySelectorAll<HTMLButtonElement>('.choice-btn')[Number(e.key) - 1]?.click();
      } else if (e.key === 'Escape') {
        e.preventDefault();
        this.close();
      }
    });
  }

  public isOpen(): boolean {
    return this.isOpenFlag;
  }

  public open(engine: GameEngine, spot: StreetSpot): void {
    this.isOpenFlag = true;
    this.renderPayload(engine, spot);
    this.backdrop.classList.add('open');
    this.backdrop.querySelector<HTMLButtonElement>('.modal-header button')?.focus();
  }

  public close(): void {
    this.isOpenFlag = false;
    this.backdrop.classList.remove('open');
    this.backdrop.textContent = '';
  }

  private renderPayload(engine: GameEngine, spot: StreetSpot, feedbackNote?: string): void {
    const payload: DialoguePayload = buildSpotDialogue(engine, spot);
    this.backdrop.textContent = '';

    const card = document.createElement('div');
    card.className = 'modal-card';

    const header = document.createElement('div');
    header.className = 'modal-header';

    const titleWrap = document.createElement('div');
    const speaker = document.createElement('div');
    speaker.className = 'speaker-name';
    speaker.textContent = payload.speaker;

    const sub = document.createElement('div');
    sub.style.fontSize = '12px';
    sub.style.color = 'var(--ui-muted)';
    sub.textContent = payload.subtitle;

    titleWrap.append(speaker, sub);

    const closeBtn = document.createElement('button');
    closeBtn.className = 'btn';
    closeBtn.textContent = 'Kapat [Esc]';
    closeBtn.addEventListener('click', () => this.close());

    header.append(titleWrap, closeBtn);

    const body = document.createElement('div');
    body.className = 'dialogue-body';
    body.textContent = feedbackNote ? `${payload.body}\n\n→ ${feedbackNote}` : payload.body;

    const list = document.createElement('div');
    list.className = 'choice-list';

    payload.choices.forEach((choice, idx) => {
      const btn = document.createElement('button');
      btn.className = 'btn choice-btn';
      btn.disabled = Boolean(choice.disabled);

      const labelSpan = document.createElement('span');
      labelSpan.textContent = `${idx + 1}. ${choice.label}`;
      btn.appendChild(labelSpan);
      if(choice.hint){
        const hint=document.createElement('small');
        hint.textContent=choice.hint;
        btn.append(hint);
      }

      btn.addEventListener('click', () => {
        if (performance.now() < this.lockedUntil || choice.disabled) return;
        this.lockedUntil = performance.now() + 350;

        const res = choice.onSelect(engine);
        this.onAfterAction?.();

        if (res.close) {
          this.close();
        } else {
          this.renderPayload(engine, spot, res.nextMessage);
          this.backdrop.querySelector<HTMLButtonElement>('.modal-header button')?.focus();
        }
      });

      list.appendChild(btn);
    });

    card.append(header, body, list);
    this.backdrop.appendChild(card);
  }
}
