import * as THREE from 'three';
import { type WeatherCondition } from '../data/WorldData.js';

/**
 * Gerçekçi gündüz/gece güneş-ay ışıklandırması ve piksel-art uyumlu
 * yağmur / kar parçacık sistemi.
 */
export class WeatherSystem {
  private readonly scene: THREE.Scene;
  private readonly ambientLight: THREE.AmbientLight;
  private readonly dirLight: THREE.DirectionalLight;
  private readonly particles: THREE.Points;
  private readonly particleGeo: THREE.BufferGeometry;
  private readonly particleMat: THREE.PointsMaterial;
  private readonly particleCount = 420;
  private readonly positions: Float32Array;

  constructor(scene: THREE.Scene) {
    this.scene = scene;

    this.ambientLight = new THREE.AmbientLight(0x8fa4bd, 0.9);
    this.scene.add(this.ambientLight);

    this.dirLight = new THREE.DirectionalLight(0xfff0dd, 1.45);
    this.dirLight.position.set(14, 24, 12);
    this.dirLight.castShadow = true;
    this.dirLight.shadow.mapSize.set(1024, 1024);
    this.dirLight.shadow.camera.near = 1;
    this.dirLight.shadow.camera.far = 65;
    this.dirLight.shadow.camera.left = -24;
    this.dirLight.shadow.camera.right = 24;
    this.dirLight.shadow.camera.top = 18;
    this.dirLight.shadow.camera.bottom = -18;
    this.scene.add(this.dirLight);

    this.positions = new Float32Array(this.particleCount * 3);
    for (let i = 0; i < this.particleCount; i++) {
      this.positions[i * 3] = (Math.random() - 0.5) * 38;
      this.positions[i * 3 + 1] = Math.random() * 14;
      this.positions[i * 3 + 2] = (Math.random() - 0.5) * 16;
    }

    this.particleGeo = new THREE.BufferGeometry();
    this.particleGeo.setAttribute('position', new THREE.BufferAttribute(this.positions, 3));

    this.particleMat = new THREE.PointsMaterial({
      color: 0xaad8ff,
      size: 4.0,
      sizeAttenuation: false, // Sabit piksel boyutlu damla/kar taneleri
      transparent: true,
      opacity: 0.78
    });

    this.particles = new THREE.Points(this.particleGeo, this.particleMat);
    this.particles.visible = false;
    this.scene.add(this.particles);
  }

  public update(dt: number, hourFloat: number, weather: WeatherCondition, playerX: number): void {
    // 1. Günün saatine göre gökyüzü ve güneş/ay geçişi
    const h = ((hourFloat % 24) + 24) % 24;
    let daylight = 0;
    if (h >= 6.5 && h < 8.5) daylight = (h - 6.5) / 2.0;
    else if (h >= 8.5 && h < 16.5) daylight = 1.0;
    else if (h >= 16.5 && h < 18.5) daylight = 1.0 - (h - 16.5) / 2.0;
    else daylight = 0.0;

    if (weather === 'rain' || weather === 'overcast') daylight *= 0.72;

    const nightSky = new THREE.Color(0x0f1620);
    const daySky = new THREE.Color(weather === 'clear_cold' ? 0x5c7a99 : 0x455363);
    const currentSky = nightSky.clone().lerp(daySky, daylight);
    this.scene.background = currentSky;

    this.ambientLight.intensity = 0.42 + daylight * 0.78;
    this.ambientLight.color.setHex(daylight > 0.35 ? 0xb5c6d8 : 0x506580);

    this.dirLight.intensity = 0.3 + daylight * 1.35;
    this.dirLight.color.setHex(daylight > 0.3 ? 0xffe9cf : 0x7c98bf);
    this.dirLight.position.set(playerX + 12, 22, 11);
    this.dirLight.target.position.set(playerX, 0, 0);
    this.dirLight.target.updateMatrixWorld();

    // 2. Yağmur / Kar Parçacıkları
    if (weather !== 'rain' && weather !== 'snow') {
      this.particles.visible = false;
      return;
    }

    this.particles.visible = true;
    const isSnow = weather === 'snow';
    this.particleMat.color.setHex(isSnow ? 0xf1f6ff : 0x8ecae6);
    this.particleMat.size = isSnow ? 4.0 : 3.0;

    const fallSpeed = isSnow ? 2.6 : 13.5;
    const windDrift = isSnow ? 1.1 : -2.4;

    for (let i = 0; i < this.particleCount; i++) {
      const idx = i * 3;
      this.positions[idx] += windDrift * dt;
      this.positions[idx + 1] -= fallSpeed * dt;

      if (this.positions[idx + 1] < 0) {
        this.positions[idx] = playerX + (Math.random() - 0.5) * 34;
        this.positions[idx + 1] = 11 + Math.random() * 4;
        this.positions[idx + 2] = -3 + Math.random() * 11;
      }
    }
    this.particleGeo.attributes.position.needsUpdate = true;
  }
}
