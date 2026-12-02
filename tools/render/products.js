// Product "studio shots" for the marketplace cards — all built from props.js.
import * as THREE from 'three';
import * as P from './props.js';
import { buildRescueBox } from './hero.js';

function at(obj, x = 0, y = 0, z = 0, ry = 0, s = 1) {
  obj.position.set(x, y, z); obj.rotation.y = ry; obj.scale.setScalar(s);
  return obj;
}
function trayMeal(fill) {
  const g = new THREE.Group();
  g.add(P.makeTray({ divider: false }));
  fill(g);
  return g;
}

export const PRODUCT_BUILDERS = {
  'kra-pao-rice': () => trayMeal((g) => {
    g.add(at(P.makeRice({ w: 1.92, d: 1.38, h: 0.28, seed: 2 }), 0, 0.05, 0));
    g.add(at(P.makePile({ n: 240, rx: 0.5, rz: 0.48, height: 0.15, seed: 3 }), 0.35, 0.27, 0.05));
    g.add(at(P.makeEgg({ R: 0.36, seed: 5 }), -0.42, 0.3, -0.1, 0.3));
    g.add(at(P.makeLeaves({ n: 8, spread: 0.38, seed: 9 }), 0.35, 0.34, 0.05));
    g.add(at(P.makeChili({ n: 8, spread: 0.35, seed: 2 }), 0.35, 0.33, 0.05));
  }),
  'green-curry': () => {
    const g = new THREE.Group();
    const bowl = P.makeBowl({ rimColor: '#0f8a5f', seed: 2 });
    g.add(bowl);
    g.add(at(P.makeSoupSurface({ r: 0.86, color: '#8f9c2c', oil: '#d8c25b', seed: 4 }), 0, 0.47, 0));
    g.add(at(P.makePile({ n: 26, rx: 0.5, rz: 0.5, height: 0.05, size: [0.06, 0.09], colors: ['#f1e3c6', '#e8d2aa', '#f7ecd6'], geo: new THREE.BoxGeometry(1, 1, 1), rough: 0.5, seed: 7 }), 0, 0.47, 0));
    g.add(at(P.makePile({ n: 12, rx: 0.5, rz: 0.5, height: 0.04, size: [0.05, 0.07], colors: ['#5a7d2a', '#3f6a1e'], geo: new THREE.SphereGeometry(1, 12, 8), seed: 8 }), 0, 0.47, 0));
    g.add(at(P.makeLeaves({ n: 6, spread: 0.3, seed: 3, color: '#2c7a30' }), 0.05, 0.5, 0));
    g.add(at(P.makeChili({ n: 5, spread: 0.3, seed: 6 }), 0, 0.5, 0));
    return g;
  },
  'pad-see-ew': () => trayMeal((g) => {
    g.add(at(P.makeRice({ w: 1.9, d: 1.36, h: 0.24, tint: '#8f5223', grainColors: ['#a5652f', '#8a4c1e', '#b8773a'], seed: 3, grains: 0 }), 0, 0.05, 0));
    g.add(at(P.makeNoodles({ n: 70, color: '#94541f', w: 0.11, spread: 0.55, seed: 4, height: 0.12 }), 0, 0.2, 0));
    g.add(at(P.makeNoodles({ n: 40, color: '#b06d32', w: 0.1, spread: 0.5, seed: 9, height: 0.08 }), 0, 0.24, 0));
    g.add(at(P.makeLeaves({ n: 10, spread: 0.6, seed: 12, color: '#1f5a24', size: 1.5 }), 0, 0.3, 0));
    g.add(at(P.makePile({ n: 34, rx: 0.6, rz: 0.45, height: 0.05, size: [0.035, 0.06], colors: ['#f2c94c', '#f7dc7a'], seed: 4 }), 0, 0.3, 0));
    g.add(at(P.makePile({ n: 18, rx: 0.55, rz: 0.4, height: 0.05, size: [0.05, 0.08], colors: ['#f1e6d0', '#e9dcc0'], geo: new THREE.BoxGeometry(1, 0.6, 1), seed: 6 }), 0, 0.3, 0));
  }),
  'tom-yum-noodles': () => {
    const g = new THREE.Group();
    g.add(P.makeBowl({ rimColor: '#b7412a', color: '#f6ecd9' }));
    g.add(at(P.makeSoupSurface({ r: 0.86, color: '#e3602a', oil: '#f6a43a', seed: 9 }), 0, 0.47, 0));
    g.add(at(P.makeNoodles({ n: 14, color: '#f2e6c8', w: 0.035, spread: 0.45, seed: 2, height: 0.02 }), 0, 0.44, 0));
    [[-0.3, 0.1, 0.4], [0.25, -0.25, 2.2], [0.15, 0.32, 4.1]].forEach(([x, z, ry], i) => {
      const s = P.makeShrimp({ seed: i }); s.rotation.set(-0.25, ry, 0.1); s.position.set(x, 0.52, z); g.add(s);
    });
    [[0.32, 0.12], [-0.12, -0.36], [-0.38, -0.12], [0.02, 0.05]].forEach(([x, z], i) => {
      const m = P.makeMushroom({ seed: i }); m.position.set(x, 0.52, z); m.rotation.set(0.3, i, 0.2); g.add(m);
    });
    g.add(at(P.makeLeaves({ n: 6, spread: 0.35, seed: 5, color: '#2f8a3a', size: 0.7 }), 0, 0.53, 0));
    g.add(at(P.makeChili({ n: 5, spread: 0.3, seed: 9 }), 0, 0.5, 0));
    return g;
  },
  'veggie-fried-rice': () => trayMeal((g) => {
    g.add(at(P.makeRice({ w: 1.92, d: 1.38, h: 0.3, tint: '#e6b354', grainColors: ['#efc56b', '#e3ad4f', '#f4d58a', '#d1963a'], seed: 6, grains: 1000 }), 0, 0.05, 0));
    g.add(at(P.makePile({ n: 70, rx: 0.66, rz: 0.46, height: 0.07, size: [0.035, 0.045], colors: ['#5fa531', '#4f8f27'], geo: new THREE.SphereGeometry(1, 12, 8), seed: 3 }), 0, 0.29, 0));
    g.add(at(P.makePile({ n: 60, rx: 0.66, rz: 0.46, height: 0.07, size: [0.035, 0.05], colors: ['#ef7f26', '#f59a3b'], geo: new THREE.BoxGeometry(1, 1, 1), seed: 5 }), 0, 0.29, 0));
    g.add(at(P.makePile({ n: 60, rx: 0.66, rz: 0.46, height: 0.07, size: [0.03, 0.04], colors: ['#f7d23e', '#f2c22c'], geo: new THREE.SphereGeometry(1, 10, 6), seed: 9 }), 0, 0.29, 0));
    g.add(at(P.makeTomatoes({ n: 3, spread: 0.2, seed: 4 }), 0.55, 0.22, -0.2));
    g.add(at(P.makeLeaves({ n: 5, spread: 0.3, seed: 8, color: '#3c8f3a', size: 0.8 }), -0.4, 0.34, 0.1));
  }),
  'rescue-box': () => buildRescueBox({ withExtras: true }).root,
  'butter-croissant-duo': () => {
    const g = new THREE.Group();
    g.add(at(P.makeCroissant({ R: 0.42, rmax: 0.18 }), -0.2, 0, -0.15, 0.3));
    g.add(at(P.makeCroissant({ R: 0.42, rmax: 0.18 }), 0.3, 0, 0.35, -0.6));
    return g;
  },
  'pandan-custard-buns': () => {
    const g = new THREE.Group();
    g.add(at(P.makeBun({ seed: 1 }), -0.27, 0, 0.1));
    g.add(at(P.makeBun({ seed: 2 }), 0.25, 0, 0.18));
    g.add(at(P.makeBun({ seed: 3 }), 0.0, 0, -0.3));
    return g;
  },
  'double-choc-muffins': () => {
    const g = new THREE.Group();
    g.add(at(P.makeMuffin({ seed: 1 }), -0.28, 0, 0.05));
    g.add(at(P.makeMuffin({ seed: 4 }), 0.3, 0, -0.12));
    return g;
  },
  'thai-iced-tea': () => {
    const g = new THREE.Group();
    g.add(P.makeCup({ liquid: '#cf4f17', top: '#f6e2c2', straw: '#0f8a5f' }));
    return g;
  },
  'orange-juice': () => {
    const g = new THREE.Group();
    g.add(at(P.makeBottle({ liquid: '#f07a0c', cap: '#0f8a5f', label: 'ORANGE' }), -0.22, 0, 0, 0.05));
    g.add(at(P.makeBottle({ liquid: '#f2850f', cap: '#0f8a5f', label: 'ORANGE' }), 0.25, 0, -0.2, -0.15));
    return g;
  },
  'cold-brew-coffee': () => {
    const g = new THREE.Group();
    g.add(at(P.makeBottle({ liquid: '#3b2114', cap: '#e9ab2a', label: 'COLD BREW', labelBg: '#f6ecd9', dark: true }), 0, 0, 0, 0, 1.05));
    return g;
  },
  'dot-grid-notebooks': () => {
    const g = new THREE.Group();
    g.add(at(P.makeNotebook({ cover: '#0f8a5f', title: 'IDEAS' }), 0.05, 0, 0.05, 0.25));
    g.add(at(P.makeNotebook({ cover: '#e7a928', title: 'LABS', accent: '#1d1a18' }), -0.05, 0.12, -0.02, -0.12));
    g.add(at(P.makeNotebook({ cover: '#b7412a', title: 'NOTES' }), 0.02, 0.24, 0.0, 0.08));
    return g;
  },
  'scientific-calculator': () => {
    const g = new THREE.Group();
    const c = P.makeCalculator(); c.rotation.set(0, 0.35, 0);
    g.add(c);
    return g;
  },
  'campus-tote': () => {
    const g = new THREE.Group();
    const t = P.makeTote(); t.rotation.y = 0.35; g.add(t);
    return g;
  },
  'pastel-highlighters': () => {
    const g = new THREE.Group();
    ['#f5c518', '#2fbf7f', '#f0625c', '#4e9ee6', '#f6861f'].forEach((col, i) => {
      const h = P.makeHighlighter({ color: col });
      h.rotation.set(-Math.PI / 2 + 0.0, 0, (i - 2) * 0.16);
      h.position.set((i - 2) * 0.22, 0.055, 0.5 - Math.abs(i - 2) * 0.03);
      g.add(h);
    });
    return g;
  },
};

// Per-product camera tweaks: [fill, view direction]
export const PRODUCT_VIEW = {
  'butter-croissant-duo': { fill: 0.66 },
  'pandan-custard-buns': { fill: 0.74 },
  'double-choc-muffins': { fill: 0.76 },
  'dot-grid-notebooks': { fill: 0.74 },
  'pastel-highlighters': { fill: 0.7, dir: [0.35, 0.95, 1] },
  'scientific-calculator': { fill: 0.76, dir: [0.4, 0.95, 1] },
  'thai-iced-tea': { fill: 0.86, dir: [0.55, 0.42, 1] },
  'orange-juice': { fill: 0.84, dir: [0.55, 0.42, 1] },
  'cold-brew-coffee': { fill: 0.86, dir: [0.55, 0.42, 1] },
  'campus-tote': { fill: 0.84, dir: [0.5, 0.4, 1] },
};
