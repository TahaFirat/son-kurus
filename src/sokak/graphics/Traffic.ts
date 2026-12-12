import * as THREE from 'three';
import { ProceduralTextures } from './ProceduralTextures.js';

interface StreetVehicle {
  mesh: THREE.Group;
  speed: number;
  dir: 1 | -1;
  isZabita: boolean;
  headlights: THREE.Mesh[];
}

/**
 * Asfalt şeritlerinde akan 3B piksel-art araç trafiği (dolmuş, kamyonet, otomobil ve zabıta aracı).
 */
export class TrafficSystem {
  private readonly group = new THREE.Group();
  private readonly vehicles: StreetVehicle[] = [];
  private spawnTimer = 1.5;
  private onCarNearPlayer?: () => void;

  constructor(scene: THREE.Scene, onCarNearPlayer?: () => void) {
    scene.add(this.group);
    this.onCarNearPlayer = onCarNearPlayer;
  }

  public update(dt: number, hourFloat: number, zabitaRisk: number, playerX: number): void {
    const isNight = hourFloat >= 17.5 || hourFloat < 6.75;
    this.spawnTimer -= dt;

    const trafficRate = (hourFloat >= 7 && hourFloat <= 21) ? 1.0 : 0.35;
    if (this.spawnTimer <= 0 && this.vehicles.length < 4) {
      this.spawnTimer = (2.4 + Math.random() * 3.5) / trafficRate;
      this.spawnVehicle(zabitaRisk, isNight);
    }

    for (let i = this.vehicles.length - 1; i >= 0; i--) {
      const v = this.vehicles[i];
      const prevX = v.mesh.position.x;
      v.mesh.position.x += v.speed * v.dir * dt;

      // Oyuncunun hizasından geçerken hafif motor sesi tetikle
      if ((prevX - playerX) * (v.mesh.position.x - playerX) <= 0) {
        this.onCarNearPlayer?.();
      }

      for (const hl of v.headlights) {
        hl.visible = isNight;
      }

      if (Math.abs(v.mesh.position.x) > 29) {
        this.group.remove(v.mesh);
        this.disposeGroup(v.mesh);
        this.vehicles.splice(i, 1);
      }
    }
  }

  private spawnVehicle(zabitaRisk: number, isNight: boolean): void {
    const dir: 1 | -1 = Math.random() < 0.5 ? 1 : -1;
    const isZabita = Math.random() < zabitaRisk * 0.65;
    const roll = Math.random();

    const g = new THREE.Group();
    const toon = ProceduralTextures.getToonGradient();

    let bodyColor = 0xd9dad7;
    let bodyLen = 2.8;
    let bodyHeight = 0.85;

    if (isZabita) {
      bodyColor = 0xf1f5f9; // Beyaz-mavi şeritli Zabıta devriye aracı
      bodyLen = 3.1;
      bodyHeight = 1.1;
    } else if (roll < 0.3) {
      bodyColor = 0xe9c46a; // Sarı/krem şehir dolmuşu
      bodyLen = 3.4;
      bodyHeight = 1.25;
    } else if (roll < 0.6) {
      bodyColor = 0x457b9d;
    } else {
      bodyColor = 0x9b2226;
    }

    const lowerBody = new THREE.Mesh(
      new THREE.BoxGeometry(bodyLen, bodyHeight * 0.6, 1.42),
      new THREE.MeshToonMaterial({ color: bodyColor, gradientMap: toon })
    );
    lowerBody.position.y = 0.48;
    lowerBody.castShadow = true;
    g.add(lowerBody);

    const cabin = new THREE.Mesh(
      new THREE.BoxGeometry(bodyLen * 0.62, bodyHeight * 0.52, 1.3),
      new THREE.MeshToonMaterial({ color: isZabita ? 0x1d4ed8 : bodyColor, gradientMap: toon })
    );
    cabin.position.set(-0.1 * dir, 0.92, 0);
    cabin.castShadow = true;
    g.add(cabin);

    if (isZabita) {
      // Tepe lambası
      const siren = new THREE.Mesh(
        new THREE.BoxGeometry(0.26, 0.14, 0.65),
        new THREE.MeshBasicMaterial({ color: 0x38bdf8 })
      );
      siren.position.set(0, 1.26, 0);
      g.add(siren);
    }

    // 4 Tekerlek
    const wheelGeo = new THREE.BoxGeometry(0.46, 0.46, 0.22);
    const wheelMat = new THREE.MeshToonMaterial({ color: 0x16191d, gradientMap: toon });
    for (const wx of [-bodyLen * 0.32, bodyLen * 0.32]) {
      for (const wz of [-0.68, 0.68]) {
        const w = new THREE.Mesh(wheelGeo, wheelMat);
        w.position.set(wx, 0.24, wz);
        g.add(w);
      }
    }

    // Gece far konileri
    const headlights: THREE.Mesh[] = [];
    const coneGeo = new THREE.ConeGeometry(0.65, 2.6, 6, 1, true);
    coneGeo.rotateZ(dir === 1 ? Math.PI / 2 : -Math.PI / 2);
    const coneMat = new THREE.MeshBasicMaterial({
      color: 0xfff1a8,
      transparent: true,
      opacity: 0.22,
      side: THREE.DoubleSide,
      depthWrite: false
    });
    const beam = new THREE.Mesh(coneGeo, coneMat);
    beam.position.set(dir * (bodyLen / 2 + 1.25), 0.42, 0);
    beam.visible = isNight;
    g.add(beam);
    headlights.push(beam);

    const laneZ = dir === 1 ? 7.3 : 4.6;
    g.position.set(dir === 1 ? -27 : 27, 0, laneZ);
    this.group.add(g);

    this.vehicles.push({
      mesh: g,
      speed: isZabita ? 6.2 : 7.8 + Math.random() * 2.8,
      dir,
      isZabita,
      headlights
    });
  }

  private disposeGroup(g: THREE.Group): void {
    g.traverse((o) => {
      if (o instanceof THREE.Mesh) {
        o.geometry.dispose();
        if (Array.isArray(o.material)) o.material.forEach((m) => m.dispose());
        else o.material.dispose();
      }
    });
  }
}
