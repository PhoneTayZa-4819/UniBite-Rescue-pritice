// Browser-side entry for the offline renderer (driven by render.mjs via Playwright).
import * as THREE from 'three';
import { createStage, frameObject, exportWebP } from './stage.js';
import { buildHero } from './hero.js';
import { PRODUCT_BUILDERS, PRODUCT_VIEW } from './products.js';

async function fontsReady() {
  await Promise.all([
    document.fonts.load('800 40px Syne'), document.fonts.load('700 40px Syne'),
    document.fonts.load('500 40px "DM Sans"'), document.fonts.load('700 40px "DM Sans"'),
  ]);
}

const canvas = document.getElementById('c');
let stage = null, hero = null;

window.UB = {
  async setupHero(size) {
    await fontsReady();
    stage = createStage(canvas, size, size);
    hero = buildHero(stage);
    return true;
  },
  heroFrame(t, outputs) {
    const filter = hero.setT(t);
    stage.renderer.render(stage.scene, stage.camera);
    return exportWebP(canvas, outputs.map((o) => ({ ...o, filter })));
  },
  async product(id, w, h, outputs) {
    await fontsReady();
    if (!stage || canvas.width !== w || canvas.height !== h) {
      stage = createStage(canvas, w, h);
    }
    // clear previous product
    if (stage.current) stage.scene.remove(stage.current);
    const obj = PRODUCT_BUILDERS[id]();
    stage.scene.add(obj);
    stage.current = obj;
    stage.camera.aspect = w / h;
    const view = PRODUCT_VIEW[id] || {};
    const dir = new THREE.Vector3(...(view.dir || [0.62, 0.7, 1]));
    const { box, sphere } = frameObject(stage.camera, obj, dir, view.fill || 0.84, -sphere0(obj) * 0.08);
    stage.blob.scale.set(sphere.radius * 2.6, sphere.radius * 1.8, 1);
    stage.blob.position.set(sphere.center.x, -0.025, sphere.center.z);
    stage.ground.material.opacity = 0.3;
    stage.renderer.render(stage.scene, stage.camera);
    return exportWebP(canvas, outputs);
  },
  ids: () => Object.keys(PRODUCT_BUILDERS),
};
function sphere0(obj) {
  return new THREE.Box3().setFromObject(obj).getBoundingSphere(new THREE.Sphere()).radius;
}
window.UB_READY = true;
