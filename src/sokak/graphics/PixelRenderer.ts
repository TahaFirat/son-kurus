import * as THREE from 'three';
import { EffectComposer } from 'three/examples/jsm/postprocessing/EffectComposer.js';
import { RenderPixelatedPass } from 'three/examples/jsm/postprocessing/RenderPixelatedPass.js';
import { ShaderPass } from 'three/examples/jsm/postprocessing/ShaderPass.js';
import { OutputPass } from 'three/examples/jsm/postprocessing/OutputPass.js';
import { HopePostShader } from './HopePostShader.js';

/**
 * Three.js Orthographic Pixel-Art Görüntüleme Motoru.
 * Perspektif yüzmesini (pixel creep) tamamen ortadan kaldırmak için:
 * 1. Dimetrik OrthographicCamera kullanır.
 * 2. Kamera hedefini kameranın görüntü uzayında (right, up) tam texel adımlarına kilitler.
 * 3. Kesirli alt-piksel farkını kapsayıcı DOM katmanına uygular (sıfır piksel titremesi + 60 FPS akıcı takip).
 * 4. RenderPixelatedPass (derinlik/normal 1px konturları) + HopePostShader (4x4 Bayer dither) zincirini çalıştırır.
 */
export class PixelRenderer {
  public readonly scene: THREE.Scene;
  public readonly camera: THREE.OrthographicCamera;
  public readonly renderer: THREE.WebGLRenderer;

  private readonly container: HTMLElement;
  private readonly composer: EffectComposer;
  private readonly pixelatedPass: RenderPixelatedPass;
  private readonly hopePass: ShaderPass;

  private pixelSize = 4;
  private extraPixels = 0;
  private sampleTime = 0;
  private sampleFrames = 0;

  public sampleFrame(dt:number):void {
    this.sampleTime+=dt;
    this.sampleFrames++;
    if(this.sampleTime<4)return;
    const fps=this.sampleFrames/this.sampleTime;
    this.sampleFrames=this.sampleTime=0;
    const next=Math.max(0,Math.min(3,this.extraPixels+(fps<29?1:fps>55?-1:0)));
    if(next!==this.extraPixels){
      this.extraPixels=next;
      this.handleResize();
    }
  }
  private frustumHeight = 13.5;
  private smoothedTarget = new THREE.Vector3(0, 1.1, 0);
  private readonly camOffsetDir = new THREE.Vector3(0.32, 0.52, 0.79).normalize();
  private readonly camDistance = 28;

  private readonly basisRight = new THREE.Vector3();
  private readonly basisUp = new THREE.Vector3();
  private readonly basisForward = new THREE.Vector3();

  constructor(container: HTMLElement) {
    this.container = container;
    this.scene = new THREE.Scene();
    this.scene.background = new THREE.Color(0x16202c);

    const width = Math.max(320, window.innerWidth + 16);
    const height = Math.max(240, window.innerHeight + 16);
    const aspect = width / height;

    this.pixelSize = (window.innerWidth < 700 ? 3 : 4) + this.extraPixels;

    this.camera = new THREE.OrthographicCamera(
      (-this.frustumHeight * aspect) / 2,
      (this.frustumHeight * aspect) / 2,
      this.frustumHeight / 2,
      -this.frustumHeight / 2,
      0.5,
      120
    );

    // Sabit dimetrik sokak bakış açısı
    this.camera.position.copy(this.camOffsetDir).multiplyScalar(this.camDistance);
    this.camera.lookAt(0, 0, 0);
    this.camera.updateMatrixWorld(true);

    this.renderer = new THREE.WebGLRenderer({
      antialias: false,
      powerPreference: 'high-performance'
    });
    this.renderer.setPixelRatio(1);
    this.renderer.setSize(width, height, false);
    this.renderer.shadowMap.enabled = true;
    // BasicShadowMap yumuşatma yapmaz; piksel-art için keskin gölge sınırları üretir
    this.renderer.shadowMap.type = THREE.BasicShadowMap;

    this.container.innerHTML = '';
    this.container.appendChild(this.renderer.domElement);

    this.composer = new EffectComposer(this.renderer);
    this.pixelatedPass = new RenderPixelatedPass(this.pixelSize, this.scene, this.camera, {
      normalEdgeStrength: 0.34,
      depthEdgeStrength: 0.46
    });
    this.composer.addPass(this.pixelatedPass);

    this.hopePass = new ShaderPass(HopePostShader);
    this.hopePass.uniforms.uResolution.value.set(width, height);
    this.hopePass.uniforms.uPixelSize.value = this.pixelSize;
    this.composer.addPass(this.hopePass);

    const outputPass = new OutputPass();
    this.composer.addPass(outputPass);

    window.addEventListener('resize', this.handleResize);
  }

  private handleResize = (): void => {
    const width = Math.max(320, window.innerWidth + 16);
    const height = Math.max(240, window.innerHeight + 16);
    const aspect = width / height;

    this.pixelSize = (window.innerWidth < 700 ? 3 : 4) + this.extraPixels;
    this.pixelatedPass.setPixelSize(this.pixelSize);

    this.camera.left = (-this.frustumHeight * aspect) / 2;
    this.camera.right = (this.frustumHeight * aspect) / 2;
    this.camera.top = this.frustumHeight / 2;
    this.camera.bottom = -this.frustumHeight / 2;
    this.camera.updateProjectionMatrix();

    this.renderer.setSize(width, height, false);
    this.composer.setSize(width, height);
    this.hopePass.uniforms.uResolution.value.set(width, height);
    this.hopePass.uniforms.uPixelSize.value = this.pixelSize;
  };

  /**
   * Kamerayı hedefe takip ettirirken düşük çözünürlüklü texel ızgarasına kilitler.
   */
  public updateCameraFollow(targetX: number, targetZ: number, dt: number): void {
    const limit = Math.max(13.5, 18.5 - Math.max(0, this.camera.right - 1.5));
    const desiredX = THREE.MathUtils.clamp(targetX, -limit, limit);
    const desiredZ = THREE.MathUtils.clamp(targetZ * 0.35, -1.5, 1.5);

    const lerpAlpha = 1 - Math.exp(-7.5 * dt);
    this.smoothedTarget.x = THREE.MathUtils.lerp(this.smoothedTarget.x, desiredX, lerpAlpha);
    this.smoothedTarget.y = 1.35;
    this.smoothedTarget.z = THREE.MathUtils.lerp(this.smoothedTarget.z, desiredZ, lerpAlpha);

    // Sabit kamera yöneliminin ortonormal eksenlerini al
    this.camera.matrixWorld.extractBasis(this.basisRight, this.basisUp, this.basisForward);

    const width = this.renderer.domElement.width;
    const height = this.renderer.domElement.height;
    const lowW = Math.max(1, Math.floor(width / this.pixelSize));
    const lowH = Math.max(1, Math.floor(height / this.pixelSize));

    const worldPerTexelX = (this.camera.right - this.camera.left) / (this.camera.zoom * lowW);
    const worldPerTexelY = (this.camera.top - this.camera.bottom) / (this.camera.zoom * lowH);

    const projX = this.smoothedTarget.dot(this.basisRight);
    const projY = this.smoothedTarget.dot(this.basisUp);
    const projZ = this.smoothedTarget.dot(this.basisForward);

    const snappedProjX = Math.floor(projX / worldPerTexelX) * worldPerTexelX;
    const snappedProjY = Math.floor(projY / worldPerTexelY) * worldPerTexelY;

    const subPixelX = ((projX - snappedProjX) / worldPerTexelX) * this.pixelSize;
    const subPixelY = ((projY - snappedProjY) / worldPerTexelY) * this.pixelSize;

    // Kuantize edilmiş dünya hedefi üzerinden kamera pozisyonu ata
    const snappedWorldTarget = new THREE.Vector3()
      .addScaledVector(this.basisRight, snappedProjX)
      .addScaledVector(this.basisUp, snappedProjY)
      .addScaledVector(this.basisForward, projZ);

    this.camera.position
      .copy(snappedWorldTarget)
      .addScaledVector(this.camOffsetDir, this.camDistance);
    this.camera.updateMatrixWorld(true);

    // Alt-piksel kaymasını kapsayıcı DOM katmanına uygula -> kenar titremesi 0, hareket akıcı
    this.container.style.transform = `translate3d(${(-subPixelX).toFixed(2)}px, ${subPixelY.toFixed(2)}px, 0)`;
  }

  public setPhysiologyVisuals(coreTempC: number, caloriesKcal: number): void {
    const cold = THREE.MathUtils.clamp((35.6 - coreTempC) / 4.2, 0, 1);
    const starving = THREE.MathUtils.clamp((420 - caloriesKcal) / 420, 0, 1);
    this.hopePass.uniforms.uColdFactor.value = cold;
    this.hopePass.uniforms.uStarvingFactor.value = starving;
  }

  public projectToScreen(worldPos: THREE.Vector3): { x: number; y: number; visible: boolean } {
    const v = worldPos.clone().project(this.camera);
    const halfW = window.innerWidth / 2;
    const halfH = window.innerHeight / 2;
    return {
      x: v.x * halfW + halfW,
      y: -v.y * halfH + halfH,
      visible: v.z >= -1 && v.z <= 1
    };
  }

  public render(): void {
    this.composer.render();
  }
}
