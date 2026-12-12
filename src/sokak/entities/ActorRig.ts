import * as THREE from 'three';
import { GameEngine, type PasserbyDemographic } from '../core/GameEngine.js';
import { ProceduralTextures } from '../graphics/ProceduralTextures.js';

/**
 * Eklemli 3B Piksel-Art Karakter Modeli (Oyuncu ve Yaya Ajanları).
 * Yürüme salınımı, soğukta titreme ve kaldırımda karton üstünde dilenme pozlarını destekler.
 */
export class ActorRig {
  public readonly root = new THREE.Group();
  private readonly torso: THREE.Mesh;
  private readonly head: THREE.Mesh;
  private readonly leftArm: THREE.Mesh;
  private readonly rightArm: THREE.Mesh;
  private readonly leftLeg: THREE.Mesh;
  private readonly rightLeg: THREE.Mesh;
  private readonly beggingMatGroup = new THREE.Group();
  private walkPhase = 0;

  constructor(coatColorHex: number, pantsColorHex: number, skinHex = 0xe0b18a) {
    const toon = ProceduralTextures.getToonGradient();

    const legGeo = new THREE.BoxGeometry(0.18, 0.52, 0.2);
    const legMat = new THREE.MeshToonMaterial({ color: pantsColorHex, gradientMap: toon });
    this.leftLeg = new THREE.Mesh(legGeo, legMat);
    this.leftLeg.position.set(-0.11, 0.26, 0);
    this.leftLeg.castShadow = true;

    this.rightLeg = new THREE.Mesh(legGeo, legMat);
    this.rightLeg.position.set(0.11, 0.26, 0);
    this.rightLeg.castShadow = true;

    const torsoGeo = new THREE.BoxGeometry(0.44, 0.58, 0.26);
    const torsoMat = new THREE.MeshToonMaterial({ color: coatColorHex, gradientMap: toon });
    this.torso = new THREE.Mesh(torsoGeo, torsoMat);
    this.torso.position.set(0, 0.8, 0);
    this.torso.castShadow = true;

    const armGeo = new THREE.BoxGeometry(0.14, 0.5, 0.16);
    this.leftArm = new THREE.Mesh(armGeo, torsoMat);
    this.leftArm.position.set(-0.3, 0.78, 0);
    this.leftArm.castShadow = true;

    this.rightArm = new THREE.Mesh(armGeo, torsoMat);
    this.rightArm.position.set(0.3, 0.78, 0);
    this.rightArm.castShadow = true;

    const headGeo = new THREE.BoxGeometry(0.32, 0.34, 0.32);
    const headMat = new THREE.MeshToonMaterial({ color: skinHex, gradientMap: toon });
    this.head = new THREE.Mesh(headGeo, headMat);
    this.head.position.set(0, 1.28, 0);
    this.head.castShadow = true;

    // Bere / saç katmanı
    const cap = new THREE.Mesh(
      new THREE.BoxGeometry(0.34, 0.12, 0.34),
      new THREE.MeshToonMaterial({ color: 0x222831, gradientMap: toon })
    );
    cap.position.set(0, 0.15, 0);
    this.head.add(cap);

    // Dilencilik karton altlığı + karton döviz + bozuk para kutusu
    const cardTex = ProceduralTextures.getCardboardTexture();
    const matMesh = new THREE.Mesh(
      new THREE.BoxGeometry(0.95, 0.04, 0.85),
      new THREE.MeshToonMaterial({ map: cardTex, gradientMap: toon })
    );
    matMesh.position.set(0, 0.02, 0.15);

    const signMesh = new THREE.Mesh(
      new THREE.BoxGeometry(0.46, 0.32, 0.04),
      new THREE.MeshToonMaterial({ map: cardTex, gradientMap: toon })
    );
    signMesh.position.set(-0.28, 0.18, 0.44);
    signMesh.rotation.x = -0.22;

    const cupMesh = new THREE.Mesh(
      new THREE.CylinderGeometry(0.09, 0.07, 0.14, 6),
      new THREE.MeshToonMaterial({ color: 0xd6ccc2, gradientMap: toon })
    );
    cupMesh.position.set(0.2, 0.08, 0.48);

    this.beggingMatGroup.add(matMesh, signMesh, cupMesh);
    this.beggingMatGroup.visible = false;

    this.root.add(
      this.leftLeg,
      this.rightLeg,
      this.torso,
      this.leftArm,
      this.rightArm,
      this.head,
      this.beggingMatGroup
    );
  }

  public dispose(): void {
    const resources = new Set<THREE.BufferGeometry | THREE.Material>();
    this.root.traverse(obj => {
      if (obj instanceof THREE.Mesh) {
        resources.add(obj.geometry);
        resources.add(obj.material);
      }
    });
    resources.forEach(resource => resource.dispose());
    this.root.removeFromParent();
  }

  public setCoatColor(hex: number): void {
    const mat = this.torso.material as THREE.MeshToonMaterial;
    mat.color.setHex(hex);
  }

  public updateAnimation(
    dt: number,
    isMoving: boolean,
    isBegging: boolean,
    isShivering: boolean,
    facingDir: 1 | -1
  ): void {
    this.beggingMatGroup.visible = isBegging;

    if (isBegging) {
      // Kaldırımda bağdaş/oturuş pozu
      this.torso.position.y = 0.42;
      this.head.position.y = 0.86;
      this.head.rotation.x = 0.22;
      this.leftArm.position.y = 0.42;
      this.rightArm.position.y = 0.42;
      this.leftArm.rotation.x = -0.6;
      this.rightArm.rotation.x = -0.6;
      this.leftLeg.position.set(-0.14, 0.1, 0.22);
      this.rightLeg.position.set(0.14, 0.1, 0.22);
      this.leftLeg.rotation.x = -Math.PI / 2.2;
      this.rightLeg.rotation.x = -Math.PI / 2.2;
      this.root.rotation.y = 0; // Yola/yayalara dönük
    } else {
      this.torso.position.y = 0.8;
      this.head.position.y = 1.28;
      this.head.rotation.x = 0;
      this.leftArm.position.y = 0.78;
      this.rightArm.position.y = 0.78;
      this.leftLeg.position.set(-0.11, 0.26, 0);
      this.rightLeg.position.set(0.11, 0.26, 0);
      this.root.rotation.y = facingDir === 1 ? Math.PI / 2 : -Math.PI / 2;

      if (isMoving) {
        this.walkPhase += dt * 10.5;
        const swing = Math.sin(this.walkPhase) * 0.55;
        this.leftLeg.rotation.x = swing;
        this.rightLeg.rotation.x = -swing;
        this.leftArm.rotation.x = -swing * 0.7;
        this.rightArm.rotation.x = swing * 0.7;
      } else {
        this.leftLeg.rotation.x = 0;
        this.rightLeg.rotation.x = 0;
        this.leftArm.rotation.x = 0;
        this.rightArm.rotation.x = 0;
      }
    }

    // Hipotermi titreme mikro-salınımı
    if (isShivering) {
      this.torso.position.x = Math.sin(performance.now() * 0.045) * 0.025;
    } else {
      this.torso.position.x = 0;
    }
  }
}

interface PedestrianAgent {
  rig: ActorRig;
  demographic: PasserbyDemographic;
  dir: 1 | -1;
  speed: number;
  evaluatedPlayer: boolean;
}

export interface WorldPopupEvent {
  worldPos: THREE.Vector3;
  text: string;
  positive: boolean;
}

/**
 * Mahalle ve saat yoğunluğuna göre kaldırımda yürüyen demografik yaya kalabalığı.
 */
export class CrowdManager {
  private readonly group = new THREE.Group();
  private readonly agents: PedestrianAgent[] = [];
  private spawnTimer = 0.8;

  constructor(scene: THREE.Scene) {
    scene.add(this.group);
  }

  public clearAll(): void {
    while (this.agents.length > 0) {
      const a = this.agents.pop()!;
      a.rig.dispose();
    }
  }

  public update(
    dt: number,
    engine: GameEngine,
    onDonationAudio: () => void,
    onWorldPopup: (ev: WorldPopupEvent) => void
  ): void {
    const expectedHourly = engine.getExpectedPedestriansPerHour();
    const maxActiveAgents = Math.min(11, Math.max(1, Math.round(expectedHourly / 28)));
    const spawnInterval = Math.max(0.7, 175 / Math.max(12, expectedHourly));

    this.spawnTimer -= dt;
    if (this.spawnTimer <= 0 && this.agents.length < maxActiveAgents) {
      this.spawnTimer = spawnInterval * (0.7 + Math.random() * 0.6);
      this.spawnPedestrian();
    }

    const s = engine.getState();

    for (let i = this.agents.length - 1; i >= 0; i--) {
      const a = this.agents[i];
      a.rig.root.position.x += a.speed * a.dir * dt;
      a.rig.updateAnimation(dt, true, false, false, a.dir);

      // Oyuncunun hizasından geçerken (mesafe < 1.35m) gerçekçi bağış değerlendirmesi yap
      if (!a.evaluatedPlayer && Math.abs(a.rig.root.position.x - s.playerX) < 0.9) {
        a.evaluatedPlayer = true;
        if (s.isBegging && Math.abs(a.rig.root.position.z - s.playerZ) < 2.2) {
          const outcome = engine.evaluatePasserbyInteraction(a.demographic);
          if (outcome.donated) {
            onDonationAudio();
            onWorldPopup({
              worldPos: new THREE.Vector3(s.playerX, 1.55, s.playerZ),
              text: outcome.reactionText ?? `+${outcome.amountTL} TL`,
              positive: true
            });
          } else if (outcome.reactionText) {
            onWorldPopup({
              worldPos: new THREE.Vector3(a.rig.root.position.x, 1.65, a.rig.root.position.z),
              text: outcome.reactionText,
              positive: false
            });
          }
        }
      }

      if (Math.abs(a.rig.root.position.x) > 24) {
        a.rig.dispose();
        this.agents.splice(i, 1);
      }
    }
  }

  private spawnPedestrian(): void {
    const dir: 1 | -1 = Math.random() < 0.5 ? 1 : -1;
    const r = Math.random();

    let demographic: PasserbyDemographic = 'working_adult';
    let coatColor = 0x334155;
    let speed = 2.25;

    if (r < 0.25) {
      demographic = 'youth';
      coatColor = 0xb45309;
      speed = 2.75;
    } else if (r < 0.80) {
      demographic = 'working_adult'; // %55 sokak payı, %80 bağışçı payı
      coatColor = Math.random() < 0.5 ? 0x1e3a5f : 0x3f4e4f;
      speed = 2.35;
    } else {
      demographic = 'elder';
      coatColor = 0x52525b;
      speed = 1.65;
    }

    const rig = new ActorRig(coatColor, 0x1f2937);
    const laneZ = -0.9 + Math.random() * 2.5;
    rig.root.position.set(dir === 1 ? -23 : 23, 0, laneZ);
    this.group.add(rig.root);

    this.agents.push({
      rig,
      demographic,
      dir,
      speed,
      evaluatedPlayer: false
    });
  }
}
