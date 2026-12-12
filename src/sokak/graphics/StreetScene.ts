import * as THREE from 'three';
import { type Neighborhood, type StreetSpot } from '../data/WorldData.js';
import { ProceduralTextures } from './ProceduralTextures.js';

/**
 * Mahalle bazlı 3B alçak-poligon piksel-art sokak mimarisi:
 * - Asfalt yol, bordür taşları ve kaldırım düzlemi
 * - Katlı apartman/dükkan cepheleri, saçak/tente korumaları ve piksel tabelalar
 * - Gece yanan sokak lambaları ve sıcak fırın/çorbacı vitrin ışıkları
 * - Fiziksel saçak altı (yağmurdan korunma) ve ısı halesi sorgusu
 */
export class StreetScene {
  private readonly root = new THREE.Group();
  private readonly dynamicGroup = new THREE.Group();
  private readonly streetLights: THREE.PointLight[] = [];
  private readonly targetMarker: THREE.Mesh;
  private currentNeighborhood: Neighborhood | null = null;

  constructor(parentScene: THREE.Scene) {
    parentScene.add(this.root);
    this.root.add(this.dynamicGroup);

    const ringGeo = new THREE.RingGeometry(0.55, 0.74, 16);
    ringGeo.rotateX(-Math.PI / 2);
    const ringMat = new THREE.MeshBasicMaterial({
      color: 0xffd166,
      side: THREE.DoubleSide
    });
    this.targetMarker = new THREE.Mesh(ringGeo, ringMat);
    this.targetMarker.position.y = 0.04;
    this.targetMarker.visible = false;
    this.root.add(this.targetMarker);
  }

  public buildNeighborhood(nb: Neighborhood, isNight: boolean): void {
    this.currentNeighborhood = nb;
    this.clearDynamicGroup();

    const toonGrad = ProceduralTextures.getToonGradient();

    const sidewalkGeo = new THREE.BoxGeometry(48, 0.3, 6.2);
    const sidewalkMat = new THREE.MeshToonMaterial({
      map: ProceduralTextures.getSidewalkTexture(26, 4),
      gradientMap: toonGrad
    });
    const sidewalk = new THREE.Mesh(sidewalkGeo, sidewalkMat);
    sidewalk.position.set(0, -0.15, -0.5);
    sidewalk.receiveShadow = true;
    this.dynamicGroup.add(sidewalk);

    const curbGeo = new THREE.BoxGeometry(48, 0.34, 0.28);
    const curbMat = new THREE.MeshToonMaterial({ color: 0x7c8591, gradientMap: toonGrad });
    const curb = new THREE.Mesh(curbGeo, curbMat);
    curb.position.set(0, -0.11, 2.55);
    curb.receiveShadow = true;
    this.dynamicGroup.add(curb);

    const roadGeo = new THREE.PlaneGeometry(48, 7.2);
    roadGeo.rotateX(-Math.PI / 2);
    const roadMat = new THREE.MeshToonMaterial({
      map: ProceduralTextures.getAsphaltTexture(18, 2),
      gradientMap: toonGrad
    });
    const road = new THREE.Mesh(roadGeo, roadMat);
    road.position.set(0, -0.08, 6.1);
    road.receiveShadow = true;
    this.dynamicGroup.add(road);

    const buildingPalette =
      nb.id === 'esnaf_carsisi'
        ? ['#6e4f3a', '#59636e', '#7b5e45', '#4c5866', '#694a38', '#525b66']
        : nb.id === 'sanayi_hurda'
        ? ['#4a4e54', '#5c4d42', '#3f464d', '#57534c', '#454b52', '#615246']
        : ['#495666', '#5e5349', '#3f4d5e', '#63594f', '#4b5869', '#564d46'];

    for (let i = 0; i < 6; i++) {
      const bx = -17.5 + i * 7.0;
      const bh = 6.4 + (i % 3) * 1.4;
      const bGeo = new THREE.BoxGeometry(6.6, bh, 4.4);
      const bMat = new THREE.MeshToonMaterial({
        map: ProceduralTextures.getBuildingFacadeTexture(buildingPalette[i % buildingPalette.length], isNight),
        gradientMap: toonGrad
      });
      const bMesh = new THREE.Mesh(bGeo, bMat);
      bMesh.position.set(bx, bh / 2, -5.2);
      bMesh.castShadow = true;
      bMesh.receiveShadow = true;
      this.dynamicGroup.add(bMesh);

      const roofTrim = new THREE.Mesh(
        new THREE.BoxGeometry(6.8, 0.28, 4.6),
        new THREE.MeshToonMaterial({ color: 0x2a313b, gradientMap: toonGrad })
      );
      roofTrim.position.set(bx, bh + 0.14, -5.2);
      this.dynamicGroup.add(roofTrim);
    }

    for (const spot of nb.spots) {
      this.buildSpotProp(spot, toonGrad);
    }

    for (const lx of [-13, -4, 5, 14]) {
      const pole = new THREE.Mesh(
        new THREE.BoxGeometry(0.16, 4.4, 0.16),
        new THREE.MeshToonMaterial({ color: 0x2c3540, gradientMap: toonGrad })
      );
      pole.position.set(lx, 2.2, 2.25);
      pole.castShadow = true;
      this.dynamicGroup.add(pole);

      const arm = new THREE.Mesh(
        new THREE.BoxGeometry(0.16, 0.14, 0.9),
        new THREE.MeshToonMaterial({ color: 0x2c3540, gradientMap: toonGrad })
      );
      arm.position.set(lx, 4.35, 1.9);
      this.dynamicGroup.add(arm);

      const bulb = new THREE.Mesh(
        new THREE.BoxGeometry(0.32, 0.14, 0.32),
        new THREE.MeshBasicMaterial({ color: 0xffd584 })
      );
      bulb.position.set(lx, 4.24, 1.55);
      this.dynamicGroup.add(bulb);

      const pLight = new THREE.PointLight(0xffb85c, isNight ? 5.5 : 0.3, 10.5, 1.6);
      pLight.position.set(lx, 3.9, 1.5);
      this.dynamicGroup.add(pLight);
      this.streetLights.push(pLight);
    }
  }

  private buildSpotProp(spot: StreetSpot, toonGrad: THREE.DataTexture): void {
    const g = new THREE.Group();
    g.position.set(spot.x, 0, spot.z);

    if (spot.kind === 'dumpster') {
      const bin = new THREE.Mesh(
        new THREE.BoxGeometry(1.7, 1.15, 1.05),
        new THREE.MeshToonMaterial({ color: spot.accentHex, gradientMap: toonGrad })
      );
      bin.position.y = 0.58;
      bin.castShadow = true;
      bin.receiveShadow = true;
      g.add(bin);

      const lid = new THREE.Mesh(
        new THREE.BoxGeometry(1.76, 0.14, 1.1),
        new THREE.MeshToonMaterial({ color: 0x252b33, gradientMap: toonGrad })
      );
      lid.position.y = 1.2;
      g.add(lid);

      const cardboardPile = new THREE.Mesh(
        new THREE.BoxGeometry(0.85, 0.32, 0.75),
        new THREE.MeshToonMaterial({
          map: ProceduralTextures.getCardboardTexture(),
          gradientMap: toonGrad
        })
      );
      cardboardPile.position.set(1.2, 0.16, 0.1);
      cardboardPile.castShadow = true;
      g.add(cardboardPile);
    } else if (spot.kind === 'fountain') {
      const basin = new THREE.Mesh(
        new THREE.CylinderGeometry(1.25, 1.35, 0.75, 8),
        new THREE.MeshToonMaterial({ color: 0xc9d2db, gradientMap: toonGrad })
      );
      basin.position.y = 0.38;
      basin.castShadow = true;
      g.add(basin);

      const roof = new THREE.Mesh(
        new THREE.ConeGeometry(1.9, 1.1, 8),
        new THREE.MeshToonMaterial({ color: 0x3b6e8c, gradientMap: toonGrad })
      );
      roof.position.y = 2.55;
      roof.castShadow = true;
      g.add(roof);

      for (let a = 0; a < 4; a++) {
        const ang = (a * Math.PI) / 2 + Math.PI / 4;
        const pillar = new THREE.Mesh(
          new THREE.BoxGeometry(0.14, 1.6, 0.14),
          new THREE.MeshToonMaterial({ color: 0x8d99ae, gradientMap: toonGrad })
        );
        pillar.position.set(Math.cos(ang) * 1.25, 1.35, Math.sin(ang) * 1.25);
        g.add(pillar);
      }
    } else {
      const frontBox = new THREE.Mesh(
        new THREE.BoxGeometry(3.2, 2.7, 1.3),
        new THREE.MeshToonMaterial({ color: 0x2d3845, gradientMap: toonGrad })
      );
      frontBox.position.set(0, 1.35, -0.75);
      frontBox.castShadow = true;
      frontBox.receiveShadow = true;
      g.add(frontBox);

      const glowColor = spot.heatAuraC > 1.2 ? 0xffb347 : 0x9ecae1;
      const windowMesh = new THREE.Mesh(
        new THREE.PlaneGeometry(2.1, 1.35),
        new THREE.MeshBasicMaterial({ color: glowColor })
      );
      windowMesh.position.set(0, 1.35, -0.09);
      g.add(windowMesh);

      if (spot.shelteredRoof) {
        const awning = new THREE.Mesh(
          new THREE.BoxGeometry(3.4, 0.18, 1.75),
          new THREE.MeshToonMaterial({ color: spot.accentHex, gradientMap: toonGrad })
        );
        awning.position.set(0, 2.55, 0.45);
        awning.rotation.x = 0.16;
        awning.castShadow = true;
        g.add(awning);
      }

      if (spot.heatAuraC > 1.0) {
        const shopLight = new THREE.PointLight(0xff9f43, 3.2, 5.5, 1.8);
        shopLight.position.set(0, 1.7, 0.6);
        g.add(shopLight);
      }
    }

    const signTex = ProceduralTextures.createPixelSignTexture(spot.signText, spot.accentHex);
    const signBoard = new THREE.Mesh(
      new THREE.BoxGeometry(2.6, 0.65, 0.12),
      new THREE.MeshBasicMaterial({ map: signTex })
    );
    signBoard.position.set(0, 3.05, 0.15);
    g.add(signBoard);

    this.dynamicGroup.add(g);
  }

  public updateNightLighting(hourFloat: number): void {
    const isNight = hourFloat >= 17.5 || hourFloat < 6.75;
    for (const l of this.streetLights) {
      l.intensity = isNight ? 5.8 : 0.2;
    }
  }

  public updateTargetHighlight(nearestSpot: StreetSpot | null, elapsedSec: number): void {
    if (!nearestSpot) {
      this.targetMarker.visible = false;
      return;
    }
    this.targetMarker.visible = true;
    this.targetMarker.position.set(nearestSpot.x, 0.04, nearestSpot.z + 0.85);
    const pulse = 1 + Math.sin(elapsedSec * 5) * 0.08;
    this.targetMarker.scale.set(pulse, 1, pulse);
  }

  public sampleMicroclimate(x: number, z: number): { sheltered: boolean; heatBonusC: number } {
    const nb = this.currentNeighborhood;
    if (!nb) return { sheltered: false, heatBonusC: 0 };

    let sheltered = nb.id === 'altgecit_barinak' && z < 0.8;
    if (z < -1.95) sheltered = true;

    let heatBonusC = 0;
    for (const spot of nb.spots) {
      const dx = Math.abs(x - spot.x);
      const dz = Math.abs(z - (spot.z + 0.45));
      if (spot.shelteredRoof && dx < 1.85 && dz < 1.15) {
        sheltered = true;
      }
      const dist = Math.hypot(x - spot.x, z - spot.z);
      if (spot.heatAuraC > 0 && dist < 3.2) {
        const falloff = 1 - dist / 3.2;
        heatBonusC = Math.max(heatBonusC, spot.heatAuraC * falloff);
      }
    }

    return {
      sheltered,
      heatBonusC: +heatBonusC.toFixed(2)
    };
  }

  private clearDynamicGroup(): void {
    this.streetLights.length = 0;
    while (this.dynamicGroup.children.length > 0) {
      const child = this.dynamicGroup.children.pop()!;
      child.traverse((obj) => {
        if (obj instanceof THREE.Mesh) {
          obj.geometry.dispose();
          if (Array.isArray(obj.material)) {
            obj.material.forEach((m) => m.dispose());
          } else {
            obj.material.dispose();
          }
        }
      });
    }
  }
}
