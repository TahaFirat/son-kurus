import type * as THREE from 'three';
import { getLoadedGlbModelCount } from './AssetLoader.js';

export interface GameDebugTelemetry {
  state: string;
  score: number;
  coins?: number;
  lives: number;
  day?: number;
  fps: number;
  entities: number;
  customers?: number;
  playerPos: { x: number; y: number; z: number };
}

export function publishGameDebugState(
  renderer: THREE.WebGLRenderer,
  telemetry: GameDebugTelemetry,
): void {
  (window as unknown as Record<string, unknown>).__GAME_DEBUG__ = {
    ...telemetry,
    engine: 'three_webgl',
    webglActive: true,
    drawCalls: renderer.info.render.calls,
    triangles: renderer.info.render.triangles,
    glbModelsLoaded: getLoadedGlbModelCount(),
  };
}
