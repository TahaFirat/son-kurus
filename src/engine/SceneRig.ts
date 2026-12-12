import * as THREE from 'three';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import { RGBELoader } from 'three/examples/jsm/loaders/RGBELoader.js';
import { EffectComposer } from 'three/examples/jsm/postprocessing/EffectComposer.js';
import { OutputPass } from 'three/examples/jsm/postprocessing/OutputPass.js';
import { RenderPass } from 'three/examples/jsm/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/examples/jsm/postprocessing/UnrealBloomPass.js';

export interface StudioSceneRig {
  scene: THREE.Scene;
  camera: THREE.PerspectiveCamera;
  renderer: THREE.WebGLRenderer;
  composer: EffectComposer;
  keyLight: THREE.DirectionalLight;
  followTarget: (target: THREE.Vector3, dt: number) => void;
  tryLoadHdri: (hdrUrl: string) => void;
  renderFrame: () => void;
  dispose: () => void;
}

export function createStudioSceneRig(container: HTMLElement): StudioSceneRig {
  const scene = new THREE.Scene();
  scene.background = new THREE.Color(0x23293d);
  scene.fog = new THREE.FogExp2(0x23293d, 0.016);

  const renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' });
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.18;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
  renderer.setSize(container.clientWidth || window.innerWidth, container.clientHeight || window.innerHeight);
  container.appendChild(renderer.domElement);

  renderer.domElement.addEventListener('webglcontextlost', () => {
    (window as unknown as Record<string, unknown>).__AGENTRELAY_WEBGL_LOST__ = true;
  });

  // Instant Unity/Unreal PBR sheen via RoomEnvironment IBL (0 external wait)
  const pmrem = new THREE.PMREMGenerator(renderer);
  const defaultEnvTex = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
  scene.environment = defaultEnvTex;
  scene.environmentIntensity = 0.85;

  const camera = new THREE.PerspectiveCamera(
    38,
    (container.clientWidth || window.innerWidth) / Math.max(1, container.clientHeight || window.innerHeight),
    0.1,
    120,
  );
  const cameraOffset = new THREE.Vector3(0, 13.5, 11.5);
  const lookCurrent = new THREE.Vector3(0, 0.4, 0);
  camera.position.copy(cameraOffset);
  camera.lookAt(lookCurrent);

  // Warm 3-Point Studio Lighting
  const hemi = new THREE.HemisphereLight(0xfff6e8, 0x3a3248, 0.95);
  scene.add(hemi);

  const keyLight = new THREE.DirectionalLight(0xfff1dc, 2.25);
  keyLight.position.set(9, 16, 10);
  keyLight.castShadow = true;
  keyLight.shadow.mapSize.set(2048, 2048);
  keyLight.shadow.camera.near = 1;
  keyLight.shadow.camera.far = 45;
  const d = 13;
  keyLight.shadow.camera.left = -d;
  keyLight.shadow.camera.right = d;
  keyLight.shadow.camera.top = d;
  keyLight.shadow.camera.bottom = -d;
  keyLight.shadow.bias = -0.0005;
  keyLight.shadow.normalBias = 0.02;
  scene.add(keyLight);

  const rimLight = new THREE.DirectionalLight(0x93c5fd, 0.7);
  rimLight.position.set(-10, 9, -9);
  scene.add(rimLight);

  // Subtle Post-Processing (RenderPass + Soft Bloom + ACES OutputPass)
  const composer = new EffectComposer(renderer);
  composer.addPass(new RenderPass(scene, camera));
  const bloom = new UnrealBloomPass(
    new THREE.Vector2(window.innerWidth, window.innerHeight),
    0.22,
    0.55,
    0.86,
  );
  composer.addPass(bloom);
  composer.addPass(new OutputPass());

  const onResize = () => {
    const w = Math.max(1, container.clientWidth || window.innerWidth);
    const h = Math.max(1, container.clientHeight || window.innerHeight);
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
    renderer.setSize(w, h);
    composer.setSize(w, h);
  };
  const ro = new ResizeObserver(onResize);
  ro.observe(container);

  return {
    scene,
    camera,
    renderer,
    composer,
    keyLight,
    followTarget(target: THREE.Vector3, dt: number) {
      const k = 1 - Math.exp(-7 * dt);
      lookCurrent.lerp(target, k);
      camera.position.lerp(
        new THREE.Vector3(lookCurrent.x * 0.45, cameraOffset.y, lookCurrent.z * 0.45 + cameraOffset.z),
        k,
      );
      camera.lookAt(lookCurrent.x * 0.55, 0.35, lookCurrent.z * 0.55);
    },
    tryLoadHdri(hdrUrl: string) {
      new RGBELoader().load(
        hdrUrl,
        (hdrTex) => {
          const envMap = pmrem.fromEquirectangular(hdrTex).texture;
          scene.environment = envMap;
          hdrTex.dispose();
        },
        undefined,
        () => {
          // RoomEnvironment remains active gracefully
        },
      );
    },
    renderFrame() {
      composer.render();
    },
    dispose() {
      ro.disconnect();
      pmrem.dispose();
      defaultEnvTex.dispose();
      composer.dispose();
      renderer.dispose();
    },
  };
}
