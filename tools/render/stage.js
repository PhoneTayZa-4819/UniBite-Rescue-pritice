// Shared renderer, lighting and export helpers for the offline renders.
import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';

export function createStage(canvas, width, height) {
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true, preserveDrawingBuffer: true });
  renderer.setPixelRatio(1);
  renderer.setSize(width, height, false);
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.05;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  renderer.setClearColor(0x000000, 0);

  const scene = new THREE.Scene();
  const pmrem = new THREE.PMREMGenerator(renderer);
  scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
  scene.environmentIntensity = 0.85;

  const key = new THREE.DirectionalLight('#ffe3c2', 2.6);
  key.position.set(3.5, 8, 4.5);
  key.castShadow = true;
  key.shadow.mapSize.set(2048, 2048);
  const sc = key.shadow.camera;
  sc.left = -4; sc.right = 4; sc.top = 4; sc.bottom = -4; sc.near = 0.5; sc.far = 25;
  key.shadow.bias = -0.0004;
  key.shadow.normalBias = 0.015;
  key.shadow.radius = 3;
  scene.add(key, key.target);

  const rim = new THREE.DirectionalLight('#ffc48a', 1.4);
  rim.position.set(-5, 3.5, -6);
  scene.add(rim);

  const hemi = new THREE.HemisphereLight('#fff4e2', '#7a3220', 0.55);
  scene.add(hemi);

  // ground: only receives shadow (transparent elsewhere) + soft contact blob
  const ground = new THREE.Mesh(new THREE.PlaneGeometry(40, 40), new THREE.ShadowMaterial({ opacity: 0.26, color: '#2a0f06' }));
  ground.rotation.x = -Math.PI / 2;
  ground.position.y = -0.03;
  ground.receiveShadow = true;
  scene.add(ground);

  const blobTex = (() => {
    const c = document.createElement('canvas'); c.width = c.height = 256;
    const g = c.getContext('2d');
    const grd = g.createRadialGradient(128, 128, 0, 128, 128, 128);
    grd.addColorStop(0, 'rgba(20,6,2,0.55)'); grd.addColorStop(0.5, 'rgba(20,6,2,0.22)'); grd.addColorStop(1, 'rgba(20,6,2,0)');
    g.fillStyle = grd; g.fillRect(0, 0, 256, 256);
    const t = new THREE.CanvasTexture(c); return t;
  })();
  const blob = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.MeshBasicMaterial({ map: blobTex, transparent: true, depthWrite: false }));
  blob.rotation.x = -Math.PI / 2;
  blob.position.y = -0.025;
  blob.renderOrder = -1;
  scene.add(blob);

  const camera = new THREE.PerspectiveCamera(28, width / height, 0.1, 100);

  return { renderer, scene, camera, key, rim, hemi, ground, blob, canvas };
}

// Fit a camera to an object's bounding sphere from a given view direction.
export function frameObject(camera, object, dir = new THREE.Vector3(0.55, 0.62, 1), fill = 0.92, lift = 0) {
  const box = new THREE.Box3().setFromObject(object);
  const sphere = box.getBoundingSphere(new THREE.Sphere());
  const fov = THREE.MathUtils.degToRad(camera.fov);
  const minFov = camera.aspect >= 1 ? fov : 2 * Math.atan(Math.tan(fov / 2) * camera.aspect);
  const dist = sphere.radius / Math.sin(minFov / 2) * fill;
  const target = sphere.center.clone(); target.y += lift;
  camera.position.copy(target).add(dir.clone().normalize().multiplyScalar(dist));
  camera.lookAt(target);
  camera.updateProjectionMatrix();
  return { box, sphere };
}

// Downscale + export the WebGL canvas into one or more WebP data URLs.
export function exportWebP(srcCanvas, outputs) {
  return outputs.map(({ width, height, quality = 0.8, filter = 'none' }) => {
    const c = document.createElement('canvas');
    c.width = width; c.height = height;
    const g = c.getContext('2d');
    g.imageSmoothingEnabled = true;
    g.imageSmoothingQuality = 'high';
    g.filter = filter;
    // two-step downscale for crisper results
    const mid = document.createElement('canvas');
    mid.width = Math.max(width, Math.round(srcCanvas.width / 1.25));
    mid.height = Math.max(height, Math.round(srcCanvas.height / 1.25));
    const mg = mid.getContext('2d');
    mg.imageSmoothingEnabled = true; mg.imageSmoothingQuality = 'high';
    mg.drawImage(srcCanvas, 0, 0, mid.width, mid.height);
    g.drawImage(mid, 0, 0, width, height);
    return c.toDataURL('image/webp', quality);
  });
}
