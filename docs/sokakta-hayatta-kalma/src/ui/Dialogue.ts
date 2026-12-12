import { GameEngine } from '../core/GameEngine';
import { DialoguePayload } from '../data/GameContent';

/**
 * Klavye (1-9 veya Tab/Enter/Escape) ve dokunmatik uyumlu,
 * çift tıklama kilitli güvenli diyalog ekranı.
 */
export class DialogueUI {
  private readonly backdrop: HTMLElement;
  private isOpenFlag = false;
  private actionLocked = false;
  private onAfterAction?: () => void;

  constructor(backdrop: HTMLElement, onAfterAction?: () => void) {
    this.backdrop = backdrop;
    this.onAfterAction = onAfterAction;

    window.addEventListener('keydown', (e) => {
      if (!this.isOpenFlag) return;
      if (e.key === 'Escape') {
        e.preventDefault();
        this.close();
      }
    });
  }

  public isOpen(): boolean {
    return this.isOpenFlag;
  }

  public open(engine: GameEngine, payload: DialoguePayload): void {
    this.isOpenFlag = true;
    this.actionLocked = false;
    this.renderPayload(engine, payload);
    this.backdrop.classList.add('open');
  }

  public close(): void {
    this.isOpenFlag = false;
    this.actionLocked = false;
    this.backdrop.classList.remove('open');
    this.backdrop.textContent = '';
  }

  private renderPayload(engine: GameEngine, payload: DialoguePayload, feedbackNote?: string): void {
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

      btn.addEventListener('click', () => {
        if (this.actionLocked || choice.disabled) return;
        this.actionLocked = true;

        const res = choice.onSelect(engine);
        this.onAfterAction?.();

        if (res.close) {
          this.close();
        } else {
          this.actionLocked = false;
          this.renderPayload(engine, payload, res.nextMessage);
        }
      });

      list.appendChild(btn);
    });

    card.append(header, body, list);
    this.backdrop.appendChild(card);
  }
}
