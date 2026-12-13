import { GameEngine, type GameState } from './GameEngine.js';
import { NEIGHBORHOODS } from '../data/WorldData.js';

const STORAGE_MAIN_KEY = 'sokakta_hayatta_kalma_save_v2';
const STORAGE_BACKUP_KEY = 'sokakta_hayatta_kalma_save_v2_backup';
const SCHEMA_VERSION = 2;

interface SaveEnvelope {
  version: number;
  savedAtISO: string;
  checksum: number;
  state: GameState;
}

export class SaveManager {
  private static computeChecksum(jsonPayload: string): number {
    let hash = 2166136261;
    for (let i = 0; i < jsonPayload.length; i++) {
      hash ^= jsonPayload.charCodeAt(i);
      hash = Math.imul(hash, 16777619);
    }
    return hash >>> 0;
  }

  public static isValidState(candidate: unknown): candidate is GameState {
    if (!candidate || typeof candidate !== 'object') return false;
    const s = candidate as GameState;

    if (typeof s.day !== 'number' || !Number.isFinite(s.day) || s.day < 1) return false;
    if (typeof s.hourFloat !== 'number' || !Number.isFinite(s.hourFloat)) return false;
    if (!s.neighborhoodId || !Object.hasOwn(NEIGHBORHOODS,s.neighborhoodId)) return false;
    if (!s.physiology || !s.economy || !s.inventory) return false;

    if(!['silent_sit','cardboard_sign','verbal_plea','sell_tissues','sell_water'].includes(s.beggingPosture)||
      !['clear_cold','overcast','rain','snow'].includes(s.weather)||
      !Number.isFinite(s.windKmh)||!Number.isFinite(s.localHeatBonusC))return false;
    if(!Number.isSafeInteger(s.day)||s.hourFloat<0||s.hourFloat>=24||
      !Number.isFinite(s.playerX)||!Number.isFinite(s.playerZ)||!s.social||!s.flags||
      !Array.isArray(s.notebook)||s.notebook.some(n=>typeof n?.text!=='string')||
      (s.infection!==undefined&&typeof s.infection!=='boolean'))return false;
    const p = s.physiology;
    if(![p.fatiguePct,p.hygienePct,p.moralePct,p.wetnessPct,p.hydrationPct,s.social.artisanTrust]
      .every(n=>Number.isFinite(n)&&n>=0&&n<=100))return false;
    if(![s.economy.cardboardKg,s.economy.recyclableKg,s.economy.scrapPaperKg,s.economy.maxCarryKg,
      s.inventory.tissueUnits,s.inventory.filledWaterBottles,s.inventory.clothingClo]
      .every(n=>Number.isFinite(n)&&n>=0))return false;
    if (!Number.isFinite(p.coreTempC) || p.coreTempC < 20 || p.coreTempC > 43) return false;
    if (!Number.isFinite(p.caloriesKcal) || p.caloriesKcal < 0) return false;
    if (!Number.isFinite(s.economy.pocketCashTL) || s.economy.pocketCashTL < 0) return false;
    if (!Number.isFinite(s.economy.hiddenCashTL) || s.economy.hiddenCashTL < 0) return false;

    return true;
  }

  public static write(state: GameState): { ok: boolean; error?: string } {
    try {
      if (!this.isValidState(state)) {
        return { ok: false, error: 'Geçersiz oyun durumu kaydedilemedi.' };
      }
      const existing = localStorage.getItem(STORAGE_MAIN_KEY);
      if (existing && this.tryParseKey(STORAGE_MAIN_KEY).ok) {
        localStorage.setItem(STORAGE_BACKUP_KEY, existing);
      }

      const serializedState = JSON.stringify(state);
      const envelope: SaveEnvelope = {
        version: SCHEMA_VERSION,
        savedAtISO: new Date().toISOString(),
        checksum: this.computeChecksum(serializedState),
        state
      };
      localStorage.setItem(STORAGE_MAIN_KEY, JSON.stringify(envelope));
      return { ok: true };
    } catch (err) {
      return {
        ok: false,
        error: 'Kayıt yazılamadı. Tarayıcı depolama alanını kontrol et.'
      };
    }
  }

  public static read(): { state: GameState | null; usedBackup: boolean; warning?: string } {
    const primary = this.tryParseKey(STORAGE_MAIN_KEY);
    if (primary.ok && primary.state) {
      return { state: primary.state, usedBackup: false };
    }

    const backup = this.tryParseKey(STORAGE_BACKUP_KEY);
    if (backup.ok && backup.state) {
      return {
        state: backup.state,
        usedBackup: true,
        warning: 'Ana kayıt okunamadı; son sağlam yedek kayıt geri yüklendi.'
      };
    }

    if (primary.hadRawData) {
      return {
        state: null,
        usedBackup: false,
        warning: 'Kayıt verisi bozulmuş. Yeni oyun başlatılıyor.'
      };
    }

    return { state: null, usedBackup: false };
  }

  public static clearAll(): void {
    try {
      localStorage.removeItem(STORAGE_MAIN_KEY);
      localStorage.removeItem(STORAGE_BACKUP_KEY);
    } catch {
      // Yoksay
    }
  }

  public static restoreOrFresh(): { engine: GameEngine; notice?: string } {
    const res = this.read();
    if (res.state) {
      return {
        engine: new GameEngine(res.state),
        notice: res.warning ?? `Kayıt yüklendi (Gün ${res.state.day}).`
      };
    }
    return {
      engine: new GameEngine(),
      notice: res.warning
    };
  }

  private static tryParseKey(key: string): { ok: boolean; hadRawData: boolean; state?: GameState } {
    try {
      const raw = localStorage.getItem(key);
      if (!raw) return { ok: false, hadRawData: false };
      const env = JSON.parse(raw) as SaveEnvelope;
      if (!env || env.version !== SCHEMA_VERSION || !env.state) {
        return { ok: false, hadRawData: true };
      }
      const stateJson = JSON.stringify(env.state);
      if (this.computeChecksum(stateJson) !== env.checksum) {
        return { ok: false, hadRawData: true };
      }
      if (!this.isValidState(env.state)) {
        return { ok: false, hadRawData: true };
      }
      return { ok: true, hadRawData: true, state: env.state };
    } catch {
      return { ok: false, hadRawData: true };
    }
  }
}
