import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';

const modelNames = new Set([
  'bread', 'burger', 'cheese', 'chef_a', 'chef_b',
  'counter', 'counter_corner', 'customer_a', 'customer_b', 'cutting_board',
  'dining_chair', 'dining_table', 'fridge', 'fries', 'frying_pan',
  'knife', 'meat_cooked', 'meat_raw', 'pizza', 'plate',
  'pot_stew', 'range_hood', 'salad', 'service_bar', 'sink',
  'soup', 'stove', 'table_cloth', 'tomato', 'tomato_slice',
  'trashcan'
]);

export function modelPath(key: string): string {
  if (!modelNames.has(key)) throw new Error('Bilinmeyen model.');
  return './assets/models/' + key + '.glb';
}

const loader = new GLTFLoader();
const templateCache = new Map<string, Promise<THREE.Group>>();
let loadedGlbCount = 0;

export function getLoadedGlbModelCount(): number {
  return loadedGlbCount;
}

function prepareShadowsAndNormalize(root: THREE.Object3D, targetHeight: number): THREE.Group {
  const wrapper = new THREE.Group();
  const clone = root.clone(true);
  clone.traverse((child) => {
    if ((child as THREE.Mesh).isMesh) {
      const m = child as THREE.Mesh;
      m.castShadow = true;
      m.receiveShadow = true;
    }
  });
  const box = new THREE.Box3().setFromObject(clone);
  const size = new THREE.Vector3();
  const center = new THREE.Vector3();
  box.getSize(size);
  box.getCenter(center);
  const maxDim = Math.max(0.001, size.y, size.x * 0.75, size.z * 0.75);
  const scale = targetHeight / maxDim;
  clone.scale.multiplyScalar(scale);

  const scaledBox = new THREE.Box3().setFromObject(clone);
  const scaledCenter = new THREE.Vector3();
  scaledBox.getCenter(scaledCenter);
  clone.position.x -= scaledCenter.x;
  clone.position.z -= scaledCenter.z;
  clone.position.y -= scaledBox.min.y;
  wrapper.add(clone);
  return wrapper;
}

export function buildStylizedFallbackProp(colorHex: number, targetHeight = 1.0): THREE.Group {
  const group = new THREE.Group();
  const body = new THREE.Mesh(
    new RoundedBoxGeometry(targetHeight * 0.88, targetHeight * 0.82, targetHeight * 0.88, 4, 0.08),
    new THREE.MeshStandardMaterial({ color: colorHex, roughness: 0.42, metalness: 0.08 }),
  );
  body.position.y = targetHeight * 0.41;
  body.castShadow = true;
  body.receiveShadow = true;

  const top = new THREE.Mesh(
    new RoundedBoxGeometry(targetHeight * 0.94, targetHeight * 0.14, targetHeight * 0.94, 4, 0.04),
    new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.3, metalness: 0.12 }),
  );
  top.position.y = targetHeight * 0.86;
  top.castShadow = true;
  top.receiveShadow = true;

  group.add(body, top);
  return group;
}

export async function loadStudioModel(
  key: string,
  opts?: { targetHeight?: number; fallbackColor?: number },
): Promise<THREE.Group> {
  const url = modelPath(key);
  const targetHeight = opts?.targetHeight ?? 1.05;
  let pending = templateCache.get(url);
  if (!pending) {
    pending = new Promise<THREE.Group>((resolve, reject) => {
      loader.load(
        url,
        (gltf) => {
          loadedGlbCount += 1;
          resolve(gltf.scene);
        },
        undefined,
        (err) => reject(err),
      );
    });
    templateCache.set(url, pending);
  }
  try {
    const template = await pending;
    return prepareShadowsAndNormalize(template, targetHeight);
  } catch {
    if (templateCache.get(url) === pending) templateCache.delete(url);
    const fallback = buildStylizedFallbackProp(opts?.fallbackColor ?? 0xd97706, targetHeight);
    fallback.userData.fallback = true;
    return fallback;
  }
}
