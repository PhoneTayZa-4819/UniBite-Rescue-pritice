// UniBite Rescue — procedural 3D prop library.
// Every mesh, texture and label here is generated from code (no external models,
// photos or third-party artwork), so the rendered frames are IP-free.
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';

/* ------------------------------------------------------------------ */
/* Palette + deterministic random                                      */
/* ------------------------------------------------------------------ */
export const C = {
  paprika: '#b7412a',
  terracotta: '#c9673f',
  cream: '#f6ecd9',
  charcoal: '#1d1a18',
  gold: '#e7a928',
  emerald: '#0f8a5f',
  kraft: '#c49a6c',
};

export function rng(seed = 1) {
  let a = seed >>> 0;
  return () => {
    a |= 0; a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
const lerp = (a, b, t) => a + (b - a) * t;

/* ------------------------------------------------------------------ */
/* Canvas textures                                                     */
/* ------------------------------------------------------------------ */
function canvasTex(w, h, draw, { srgb = true, repeat } = {}) {
  const c = document.createElement('canvas');
  c.width = w; c.height = h;
  const g = c.getContext('2d');
  draw(g, w, h);
  const t = new THREE.CanvasTexture(c);
  if (srgb) t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 8;
  if (repeat) { t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(repeat[0], repeat[1]); }
  return t;
}

function speckle(g, w, h, n, colors, rand, size = [0.5, 1.6], alpha = [0.05, 0.25]) {
  for (let i = 0; i < n; i++) {
    g.globalAlpha = lerp(alpha[0], alpha[1], rand());
    g.fillStyle = colors[(rand() * colors.length) | 0];
    const s = lerp(size[0], size[1], rand());
    g.fillRect(rand() * w, rand() * h, s, s * lerp(0.6, 3, rand()));
  }
  g.globalAlpha = 1;
}

const _texCache = new Map();
function cached(key, make) {
  if (!_texCache.has(key)) _texCache.set(key, make());
  return _texCache.get(key);
}

export function kraftTexture() {
  return cached('kraft', () => canvasTex(512, 512, (g, w, h) => {
    const r = rng(7);
    g.fillStyle = '#c79d6e'; g.fillRect(0, 0, w, h);
    speckle(g, w, h, 9000, ['#8d6440', '#e2c39b', '#a97d52', '#5e4128'], r, [0.6, 1.8], [0.05, 0.3]);
    // long fibres
    g.lineWidth = 0.7;
    for (let i = 0; i < 500; i++) {
      g.strokeStyle = r() > 0.5 ? 'rgba(90,60,30,0.18)' : 'rgba(240,215,180,0.22)';
      const x = r() * w, y = r() * h, a = r() * Math.PI;
      g.beginPath(); g.moveTo(x, y); g.lineTo(x + Math.cos(a) * 12, y + Math.sin(a) * 12); g.stroke();
    }
  }, { repeat: [2, 2] }));
}

export function riceTexture(tint = '#f7f2e6', speck = ['#ffffff', '#e8dfcb', '#d9cdb3']) {
  return cached('rice' + tint, () => canvasTex(512, 512, (g, w, h) => {
    const r = rng(11);
    g.fillStyle = tint; g.fillRect(0, 0, w, h);
    for (let i = 0; i < 2600; i++) {
      const x = r() * w, y = r() * h, a = r() * Math.PI;
      g.save(); g.translate(x, y); g.rotate(a);
      g.fillStyle = 'rgba(120,105,80,0.22)';
      g.beginPath(); g.ellipse(1, 1.5, 9, 3.4, 0, 0, Math.PI * 2); g.fill();
      g.fillStyle = speck[(r() * speck.length) | 0];
      g.beginPath(); g.ellipse(0, 0, 9, 3.4, 0, 0, Math.PI * 2); g.fill();
      g.restore();
    }
  }, { repeat: [3, 3] }));
}

function eggWhiteTexture(R) {
  return canvasTex(512, 512, (g, w, h) => {
    const r = rng(5);
    const grd = g.createRadialGradient(w / 2, h / 2, 10, w / 2, h / 2, w / 2);
    grd.addColorStop(0, '#fffdf7'); grd.addColorStop(0.62, '#fbf4e6');
    grd.addColorStop(0.8, '#e9c88f'); grd.addColorStop(0.92, '#b8742e'); grd.addColorStop(1, '#8a4c1a');
    g.fillStyle = grd; g.fillRect(0, 0, w, h);
    // crispy lace near the edge
    for (let i = 0; i < 1600; i++) {
      const a = r() * Math.PI * 2, d = lerp(0.36, 0.5, Math.sqrt(r())) * w;
      g.fillStyle = r() > 0.5 ? 'rgba(140,72,20,0.35)' : 'rgba(255,240,210,0.35)';
      g.beginPath(); g.arc(w / 2 + Math.cos(a) * d, h / 2 + Math.sin(a) * d, lerp(1, 4, r()), 0, Math.PI * 2); g.fill();
    }
  });
}

export function labelTexture(draw, w = 1024, h = 512) {
  return canvasTex(w, h, draw);
}

// A deterministic "QR-like" pattern. It is decorative only and does not encode a payment.
export function drawPseudoQR(g, x, y, size, seed = 3, fg = '#1d1a18', bg = '#f6ecd9') {
  const n = 25, cell = size / n, r = rng(seed);
  g.fillStyle = bg; g.fillRect(x - cell, y - cell, size + cell * 2, size + cell * 2);
  g.fillStyle = fg;
  const finder = (cx, cy) => {
    g.fillRect(x + cx * cell, y + cy * cell, 7 * cell, 7 * cell);
    g.fillStyle = bg; g.fillRect(x + (cx + 1) * cell, y + (cy + 1) * cell, 5 * cell, 5 * cell);
    g.fillStyle = fg; g.fillRect(x + (cx + 2) * cell, y + (cy + 2) * cell, 3 * cell, 3 * cell);
  };
  for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) {
    const inFinder = (i < 8 && j < 8) || (i > n - 9 && j < 8) || (i < 8 && j > n - 9);
    if (!inFinder && r() > 0.52) g.fillRect(x + i * cell, y + j * cell, cell + 0.4, cell + 0.4);
  }
  finder(0, 0); finder(n - 7, 0); finder(0, n - 7);
}

/* ------------------------------------------------------------------ */
/* Geometry helpers                                                    */
/* ------------------------------------------------------------------ */
export function roundedRectShape(w, d, r) {
  const s = new THREE.Shape();
  const x = -w / 2, y = -d / 2;
  s.moveTo(x + r, y);
  s.lineTo(x + w - r, y); s.absarc(x + w - r, y + r, r, -Math.PI / 2, 0, false);
  s.lineTo(x + w, y + d - r); s.absarc(x + w - r, y + d - r, r, 0, Math.PI / 2, false);
  s.lineTo(x + r, y + d); s.absarc(x + r, y + d - r, r, Math.PI / 2, Math.PI, false);
  s.lineTo(x, y + r); s.absarc(x + r, y + r, r, Math.PI, Math.PI * 1.5, false);
  return s;
}
function roundedRectPath(w, d, r) {
  const p = new THREE.Path();
  const x = -w / 2, y = -d / 2;
  p.moveTo(x + r, y);
  p.lineTo(x + w - r, y); p.absarc(x + w - r, y + r, r, -Math.PI / 2, 0, false);
  p.lineTo(x + w, y + d - r); p.absarc(x + w - r, y + d - r, r, 0, Math.PI / 2, false);
  p.lineTo(x + r, y + d); p.absarc(x + r, y + d - r, r, Math.PI / 2, Math.PI, false);
  p.lineTo(x, y + r); p.absarc(x + r, y + r, r, Math.PI, Math.PI * 1.5, false);
  return p;
}
// Extrude a 2D shape (x, z footprint) upward along +Y.
function extrudeUp(shape, depth, bevel = 0.01, segs = 2, curve = 16) {
  const geo = new THREE.ExtrudeGeometry(shape, {
    depth, bevelEnabled: bevel > 0, bevelThickness: bevel, bevelSize: bevel,
    bevelSegments: segs, curveSegments: curve,
  });
  geo.rotateX(-Math.PI / 2);
  geo.translate(0, bevel, 0);
  return geo;
}

// Generic sweep: spine(t) -> Vector3, radius(t, phi) -> {rx, ry}; produces a closed tube.
function sweep(spine, radius, N = 96, M = 32, up = new THREE.Vector3(0, 1, 0)) {
  const pos = [], idx = [], uv = [];
  const T = new THREE.Vector3(), B = new THREE.Vector3(), Nn = new THREE.Vector3();
  for (let i = 0; i <= N; i++) {
    const t = i / N;
    const p = spine(t);
    const p2 = spine(Math.min(1, t + 1e-3)), p1 = spine(Math.max(0, t - 1e-3));
    T.subVectors(p2, p1).normalize();
    B.crossVectors(T, up).normalize();
    Nn.crossVectors(B, T).normalize();
    for (let j = 0; j <= M; j++) {
      const phi = (j / M) * Math.PI * 2;
      const { rx, ry, flatBottom = 1 } = radius(t, phi);
      let s = Math.sin(phi);
      if (s < 0) s *= flatBottom;
      pos.push(
        p.x + B.x * Math.cos(phi) * rx + Nn.x * s * ry,
        p.y + B.y * Math.cos(phi) * rx + Nn.y * s * ry,
        p.z + B.z * Math.cos(phi) * rx + Nn.z * s * ry,
      );
      uv.push(t, j / M);
    }
  }
  for (let i = 0; i < N; i++) for (let j = 0; j < M; j++) {
    const a = i * (M + 1) + j, b = a + M + 1;
    idx.push(a, b, a + 1, b, b + 1, a + 1);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  g.setIndex(idx);
  g.computeVertexNormals();
  return g;
}

function std(color, rough = 0.6, extra = {}) {
  return new THREE.MeshStandardMaterial({ color, roughness: rough, metalness: 0, ...extra });
}
function phys(color, rough = 0.4, extra = {}) {
  return new THREE.MeshPhysicalMaterial({ color, roughness: rough, metalness: 0, ...extra });
}
function shadowy(obj) {
  obj.traverse((o) => { if (o.isMesh) { o.castShadow = true; o.receiveShadow = true; } });
  return obj;
}

/* ------------------------------------------------------------------ */
/* Containers                                                          */
/* ------------------------------------------------------------------ */
export const BOX = { W: 2.1, D: 1.5, H: 0.5, wall: 0.05, split: 0.34 };

export function makeTray({ divider = true, color } = {}) {
  const g = new THREE.Group();
  const mat = std(color || '#ffffff', 0.86, { map: kraftTexture() });
  const { W, D, H, wall } = BOX;
  const ring = roundedRectShape(W, D, 0.18);
  ring.holes.push(roundedRectPath(W - wall * 2, D - wall * 2, 0.14));
  const walls = extrudeUp(ring, H - 0.02, 0.012);
  // gentle outward flare like a real takeaway box
  const p = walls.attributes.position;
  for (let i = 0; i < p.count; i++) {
    const k = 1 + 0.07 * (p.getY(i) / H);
    p.setX(i, p.getX(i) * k); p.setZ(i, p.getZ(i) * k);
  }
  walls.computeVertexNormals();
  const wallMesh = new THREE.Mesh(walls, mat);
  g.add(wallMesh);

  const base = new THREE.Mesh(extrudeUp(roundedRectShape(W - 0.02, D - 0.02, 0.17), 0.04, 0.008), mat);
  g.add(base);

  const lip = roundedRectShape(W * 1.07 + 0.12, D * 1.07 + 0.12, 0.24);
  lip.holes.push(roundedRectPath(W * 1.07 - 0.04, D * 1.07 - 0.04, 0.18));
  const lipMesh = new THREE.Mesh(extrudeUp(lip, 0.02, 0.008), mat);
  lipMesh.position.y = H - 0.02;
  g.add(lipMesh);

  if (divider) {
    const div = new THREE.Mesh(new RoundedBoxGeometry(0.045, H - 0.06, D * 1.03 - 0.12, 2, 0.015), mat);
    div.position.set(BOX.split, (H - 0.06) / 2 + 0.03, 0);
    g.add(div);
  }
  return shadowy(g);
}

export function makeLid() {
  const { W, D } = BOX;
  const shape = roundedRectShape(W * 1.07 - 0.04, D * 1.07 - 0.04, 0.2);
  const geo = new THREE.ExtrudeGeometry(shape, {
    depth: 0.12, bevelEnabled: true, bevelThickness: 0.11, bevelSize: 0.08, bevelSegments: 6, curveSegments: 20,
  });
  geo.rotateX(-Math.PI / 2);
  geo.computeBoundingBox();
  geo.translate(0, -geo.boundingBox.min.y, 0);
  // flatten the bottom bevel so the lid sits on the lip
  const p = geo.attributes.position;
  for (let i = 0; i < p.count; i++) p.setY(i, Math.max(p.getY(i), 0.11) - 0.11);
  geo.computeVertexNormals();
  geo.computeBoundingBox();
  const mat = new THREE.MeshPhysicalMaterial({
    color: '#ffffff', roughness: 0.04, metalness: 0, transparent: true, opacity: 0.16,
    clearcoat: 1, clearcoatRoughness: 0.03, envMapIntensity: 2.6, depthWrite: false, side: THREE.FrontSide,
  });
  const lid = new THREE.Mesh(geo, mat);
  lid.renderOrder = 10;
  const g = new THREE.Group();
  g.add(lid);
  // subtle frosted rim
  const rim = shape.clone();
  rim.holes.push(roundedRectPath(W * 1.07 - 0.12, D * 1.07 - 0.12, 0.16));
  const rimMesh = new THREE.Mesh(extrudeUp(rim, 0.012, 0.006), new THREE.MeshPhysicalMaterial({
    color: '#ffffff', roughness: 0.25, transparent: true, opacity: 0.45, depthWrite: false,
  }));
  rimMesh.renderOrder = 11;
  g.add(rimMesh);
  g.userData.height = geo.boundingBox.max.y;
  return g;
}

export function makeBowl({ color = '#f3ede2', rimColor = '#1d6b4f', r = 0.95, h = 0.6, seed = 1 } = {}) {
  const pts = [];
  const N = 40;
  for (let i = 0; i <= N; i++) {
    const t = i / N;
    const rad = lerp(0.42, 1, Math.sin(t * Math.PI / 2) ** 0.8) * r;
    pts.push(new THREE.Vector2(rad, t * h));
  }
  // inner wall back down
  for (let i = N; i >= 0; i--) {
    const t = i / N;
    const rad = lerp(0.42, 1, Math.sin(t * Math.PI / 2) ** 0.8) * r - 0.05;
    pts.push(new THREE.Vector2(Math.max(0.01, rad), t * h + 0.05));
  }
  pts.push(new THREE.Vector2(0, 0.05));
  const geo = new THREE.LatheGeometry(pts, 96);
  const tex = canvasTex(1024, 256, (g, w, hh) => {
    g.fillStyle = color; g.fillRect(0, 0, w, hh);
    g.fillStyle = rimColor;
    // simple repeating motif band — original geometric pattern
    for (let i = 0; i < 24; i++) {
      const x = (i / 24) * w;
      g.beginPath(); g.moveTo(x, hh * 0.06); g.lineTo(x + w / 48, hh * 0.18); g.lineTo(x + w / 24, hh * 0.06); g.fill();
    }
    g.fillRect(0, 0, w, hh * 0.045);
    g.fillRect(0, hh * 0.92, w, hh * 0.04);
  });
  tex.wrapS = THREE.RepeatWrapping;
  // lathe uv: u around, v along profile (0 at bottom outer -> 1 at inner bottom). Flip to make band on rim.
  tex.flipY = false;
  tex.repeat.set(1, 2.1); tex.offset.set(0, -0.06);
  const m = phys('#ffffff', 0.18, { map: tex, clearcoat: 0.8, clearcoatRoughness: 0.08 });
  const bowl = new THREE.Mesh(geo, m);
  const g = new THREE.Group();
  g.add(bowl);
  g.userData = { r, h };
  return shadowy(g);
}

/* ------------------------------------------------------------------ */
/* Food                                                                */
/* ------------------------------------------------------------------ */
// A rounded rice mound that fits a compartment. Returns group with grains.
export function makeRice({ w = 1.25, d = 1.22, h = 0.26, tint = '#f8f4ea', grainColors = ['#fffdf6', '#f2ead8', '#ebe0c8'], seed = 4, grains = 650 } = {}) {
  const r = rng(seed);
  const geo = new THREE.SphereGeometry(1, 72, 40);
  const p = geo.attributes.position;
  const v = new THREE.Vector3();
  for (let i = 0; i < p.count; i++) {
    v.fromBufferAttribute(p, i);
    const sx = Math.sign(v.x) * Math.abs(v.x) ** 0.55;
    const sz = Math.sign(v.z) * Math.abs(v.z) ** 0.55;
    let sy = v.y > 0 ? v.y ** 0.9 : v.y * 0.15;
    const n = Math.sin(v.x * 9 + seed) * Math.cos(v.z * 7) * 0.035 + Math.sin(v.x * 23 + v.z * 19) * 0.012;
    p.setXYZ(i, sx * w / 2, sy * h + (v.y > 0 ? n : 0), sz * d / 2);
  }
  geo.computeVertexNormals();
  const tex = riceTexture(tint, grainColors);
  const mat = std('#ffffff', 0.72, { map: tex, bumpMap: tex, bumpScale: 1.2 });
  const mound = new THREE.Mesh(geo, mat);
  const grp = new THREE.Group();
  grp.add(mound);

  // instanced grains on the surface
  const grainGeo = new THREE.CapsuleGeometry(0.011, 0.034, 3, 6);
  grainGeo.rotateZ(Math.PI / 2);
  const inst = new THREE.InstancedMesh(grainGeo, std('#ffffff', 0.55), grains);
  const m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), s = new THREE.Vector3(1, 1, 1);
  const nrm = geo.attributes.normal;
  const col = new THREE.Color();
  let k = 0, guard = 0;
  while (k < grains && guard++ < grains * 20) {
    const i = (r() * p.count) | 0;
    if (nrm.getY(i) < 0.15) continue;
    v.fromBufferAttribute(p, i);
    const n = new THREE.Vector3().fromBufferAttribute(nrm, i);
    q.setFromUnitVectors(new THREE.Vector3(0, 1, 0), n);
    const spin = new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), r() * Math.PI * 2);
    q.multiply(spin);
    v.addScaledVector(n, 0.006);
    m4.compose(v, q, s.set(lerp(0.8, 1.2, r()), 1, 1));
    inst.setMatrixAt(k, m4);
    inst.setColorAt(k, col.set(grainColors[(r() * grainColors.length) | 0]));
    k++;
  }
  inst.count = k;
  grp.add(inst);
  grp.userData.top = h;
  return shadowy(grp);
}

// Heap of small irregular pieces (minced meat, fried-rice bits, curry chunks...)
export function makePile({ n = 150, rx = 0.5, rz = 0.4, height = 0.16, size = [0.03, 0.06], colors = ['#6d3a1c', '#7f4724', '#93552b', '#5a2f16'], rough = 0.42, seed = 9, geo } = {}) {
  const r = rng(seed);
  const g = geo || new THREE.IcosahedronGeometry(1, 0);
  const mat = phys('#ffffff', rough, { clearcoat: 0.6, clearcoatRoughness: 0.25 });
  const inst = new THREE.InstancedMesh(g, mat, n);
  const m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler(), p = new THREE.Vector3(), s = new THREE.Vector3();
  const col = new THREE.Color();
  for (let i = 0; i < n; i++) {
    const a = r() * Math.PI * 2, d = Math.sqrt(r());
    const x = Math.cos(a) * d * rx, z = Math.sin(a) * d * rz;
    const falloff = 1 - d * d;
    p.set(x, falloff * height * lerp(0.5, 1, r()) + 0.01, z);
    e.set(r() * 6, r() * 6, r() * 6); q.setFromEuler(e);
    const sz = lerp(size[0], size[1], r());
    s.set(sz * lerp(0.8, 1.4, r()), sz * lerp(0.6, 1, r()), sz);
    m4.compose(p, q, s);
    inst.setMatrixAt(i, m4);
    inst.setColorAt(i, col.set(colors[(r() * colors.length) | 0]));
  }
  inst.castShadow = true; inst.receiveShadow = true;
  const grp = new THREE.Group();
  grp.add(inst);
  return grp;
}

export function makeEgg({ R = 0.36, seed = 2 } = {}) {
  const r = rng(seed);
  const s = new THREE.Shape();
  const N = 64;
  for (let i = 0; i <= N; i++) {
    const a = (i / N) * Math.PI * 2;
    const rr = R * (1 + 0.08 * Math.sin(a * 3 + seed) + 0.05 * Math.sin(a * 7 + 1.3) + 0.03 * Math.sin(a * 13));
    const x = Math.cos(a) * rr, y = Math.sin(a) * rr * 0.92;
    i === 0 ? s.moveTo(x, y) : s.lineTo(x, y);
  }
  const geo = new THREE.ExtrudeGeometry(s, { depth: 0.015, bevelEnabled: true, bevelThickness: 0.018, bevelSize: 0.022, bevelSegments: 3, curveSegments: 64 });
  geo.rotateX(-Math.PI / 2);
  const tex = eggWhiteTexture(R);
  const span = R * 2.6;
  tex.repeat.set(1 / span, 1 / span); tex.offset.set(0.5, 0.5);
  const white = new THREE.Mesh(geo, phys('#ffffff', 0.32, { map: tex, clearcoat: 0.5 }));
  // ripple the surface a touch
  const p = geo.attributes.position;
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i), z = p.getZ(i);
    p.setY(i, p.getY(i) + 0.012 * Math.sin(x * 20 + z * 13) + 0.008 * Math.cos(z * 25));
  }
  geo.computeVertexNormals();
  const yolkGeo = new THREE.SphereGeometry(1, 48, 24, 0, Math.PI * 2, 0, Math.PI / 2);
  const yolk = new THREE.Mesh(yolkGeo, phys('#f59f14', 0.12, { clearcoat: 1, clearcoatRoughness: 0.05, sheen: 0.3 }));
  yolk.scale.set(R * 0.42, R * 0.26, R * 0.42);
  yolk.position.set(R * 0.12, 0.03, -R * 0.08);
  const g = new THREE.Group();
  g.add(white, yolk);
  return shadowy(g);
}

// Leaf: bent plane with pointed-ellipse outline and midrib fold.
export function leafGeometry({ L = 0.32, W = 0.13, bend = 0.25, fold = 0.25, segU = 18, segV = 8 } = {}) {
  const pos = [], idx = [], col = [];
  for (let i = 0; i <= segU; i++) {
    const u = i / segU;
    const width = Math.pow(Math.sin(Math.PI * Math.min(1, u * 1.05)), 0.75) * W * (u > 0.97 ? 0.2 : 1);
    for (let j = 0; j <= segV; j++) {
      const v = (j / segV) * 2 - 1;
      const x = u * L;
      const z = v * width * 0.5;
      const y = Math.sin(u * Math.PI) * bend * L * 0.35 - u * u * bend * L * 0.4 + Math.abs(v) * fold * width * 0.5;
      pos.push(x, y, z);
      const mid = 1 - Math.min(1, Math.abs(v) * 5);
      col.push(0.75 + mid * 0.5, 0.85 + mid * 0.35, 0.75 + mid * 0.3);
    }
  }
  for (let i = 0; i < segU; i++) for (let j = 0; j < segV; j++) {
    const a = i * (segV + 1) + j, b = a + segV + 1;
    idx.push(a, b, a + 1, b, b + 1, a + 1);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
  g.setIndex(idx);
  g.computeVertexNormals();
  return g;
}
export function makeLeaves({ n = 6, spread = 0.4, color = '#2f7d32', seed = 3, size = 1, y = 0.02 } = {}) {
  const r = rng(seed);
  const g = new THREE.Group();
  const mat = phys(color, 0.38, { vertexColors: true, side: THREE.DoubleSide, clearcoat: 0.4, sheen: 0.4 });
  for (let i = 0; i < n; i++) {
    const geo = leafGeometry({ L: 0.3 * size * lerp(0.75, 1.15, r()), W: 0.13 * size, bend: lerp(0.1, 0.4, r()), fold: lerp(0.15, 0.4, r()) });
    const m = new THREE.Mesh(geo, mat);
    const a = r() * Math.PI * 2, d = Math.sqrt(r()) * spread;
    m.position.set(Math.cos(a) * d, y + r() * 0.04, Math.sin(a) * d);
    m.rotation.set(lerp(-0.25, 0.25, r()), r() * Math.PI * 2, lerp(-0.2, 0.2, r()));
    g.add(m);
  }
  return shadowy(g);
}
export function makeChili({ n = 8, spread = 0.35, seed = 5 } = {}) {
  const r = rng(seed);
  const g = new THREE.Group();
  const mat = phys('#d7261e', 0.25, { clearcoat: 0.8 });
  const seedMat = std('#f3d27a', 0.6);
  for (let i = 0; i < n; i++) {
    const ring = new THREE.Mesh(new THREE.TorusGeometry(0.035, 0.012, 8, 20), mat);
    ring.scale.set(1, 1, 1.6);
    const a = r() * Math.PI * 2, d = Math.sqrt(r()) * spread;
    ring.position.set(Math.cos(a) * d, 0.02 + r() * 0.05, Math.sin(a) * d);
    ring.rotation.set(Math.PI / 2 + lerp(-0.5, 0.5, r()), 0, r() * 3);
    const sd = new THREE.Mesh(new THREE.SphereGeometry(0.008, 6, 4), seedMat);
    sd.position.copy(ring.position).add(new THREE.Vector3(0.01, 0.005, 0));
    g.add(ring, sd);
  }
  return shadowy(g);
}
export function makeBroccoli({ seed = 6, scale = 1 } = {}) {
  const r = rng(seed);
  const g = new THREE.Group();
  const stem = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.05, 0.16, 12), std('#9cc46b', 0.55));
  stem.position.y = 0.08;
  g.add(stem);
  const budMat = std('#2f6b2b', 0.75);
  const budGeo = new THREE.IcosahedronGeometry(1, 1);
  for (let i = 0; i < 22; i++) {
    const a = r() * Math.PI * 2, d = Math.sqrt(r()) * 0.09;
    const b = new THREE.Mesh(budGeo, budMat);
    const s = lerp(0.035, 0.055, r());
    b.scale.setScalar(s);
    b.position.set(Math.cos(a) * d, 0.17 + (0.09 - d) * 0.6 + r() * 0.02, Math.sin(a) * d);
    g.add(b);
  }
  g.scale.setScalar(scale);
  return shadowy(g);
}
export function makeCarrots({ n = 5, spread = 0.18, seed = 8 } = {}) {
  const r = rng(seed);
  const g = new THREE.Group();
  const outer = phys('#ee7a22', 0.35, { clearcoat: 0.5 });
  const inner = std('#f8a04a', 0.5);
  for (let i = 0; i < n; i++) {
    const s = new THREE.Group();
    const c1 = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, 0.024, 24), outer);
    const c2 = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, 0.026, 16), inner);
    s.add(c1, c2);
    const a = r() * Math.PI * 2, d = Math.sqrt(r()) * spread;
    s.position.set(Math.cos(a) * d, 0.02 + i * 0.006, Math.sin(a) * d);
    s.rotation.set(lerp(-0.4, 0.4, r()), 0, lerp(-0.4, 0.4, r()));
    g.add(s);
  }
  return shadowy(g);
}
export function makeTomatoes({ n = 3, spread = 0.14, seed = 12, color = '#e0321f' } = {}) {
  const r = rng(seed);
  const g = new THREE.Group();
  const mat = phys(color, 0.15, { clearcoat: 1, clearcoatRoughness: 0.06 });
  const calyx = std('#3f7a2a', 0.6);
  for (let i = 0; i < n; i++) {
    const t = new THREE.Group();
    const s = new THREE.Mesh(new THREE.SphereGeometry(0.075, 32, 20), mat);
    s.scale.y = 0.9;
    t.add(s);
    for (let k = 0; k < 5; k++) {
      const leaf = new THREE.Mesh(new THREE.ConeGeometry(0.012, 0.05, 4), calyx);
      leaf.position.set(Math.cos(k * 1.256) * 0.02, 0.068, Math.sin(k * 1.256) * 0.02);
      leaf.rotation.set(Math.sin(k * 1.256) * 1.3, 0, -Math.cos(k * 1.256) * 1.3);
      t.add(leaf);
    }
    const a = r() * Math.PI * 2, d = Math.sqrt(r()) * spread;
    t.position.set(Math.cos(a) * d, 0.07, Math.sin(a) * d);
    t.rotation.set(lerp(-0.3, 0.3, r()), r() * 6, lerp(-0.3, 0.3, r()));
    g.add(t);
  }
  return shadowy(g);
}

export function makeCroissant({ R = 0.32, rmax = 0.13, seed = 1 } = {}) {
  const spine = (t) => {
    const a = lerp(-1.25, 1.25, t);
    return new THREE.Vector3(Math.sin(a) * R, 0, -Math.cos(a) * R + R * 0.6);
  };
  const radius = (t, phi) => {
    const body = Math.pow(Math.sin(Math.PI * (0.03 + t * 0.94)), 0.65);
    const ridges = 0.84 + 0.16 * Math.abs(Math.cos(t * Math.PI * 5.5));
    const r = rmax * body * ridges + 0.012;
    return { rx: r, ry: r * 0.78, flatBottom: 0.35 };
  };
  const geo = sweep(spine, radius, 160, 40);
  geo.translate(0, rmax * 0.3, 0);
  // vertex colours: darker crust on ridges/top
  const p = geo.attributes.position, uv = geo.attributes.uv;
  const col = [];
  const dark = new THREE.Color('#874110'), mid = new THREE.Color('#bf6c1c'), light = new THREE.Color('#e7aa55');
  const c = new THREE.Color();
  for (let i = 0; i < p.count; i++) {
    const t = uv.getX(i);
    const ridge = Math.abs(Math.cos(t * Math.PI * 5.5));
    const top = THREE.MathUtils.clamp((p.getY(i) - 0.02) / (rmax * 1.0), 0, 1);
    c.copy(light).lerp(mid, ridge * 0.9).lerp(dark, top * 0.55 + (1 - Math.sin(Math.PI * t)) * 0.4);
    col.push(c.r, c.g, c.b);
  }
  geo.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
  const m = new THREE.Mesh(geo, phys('#ffffff', 0.38, { vertexColors: true, clearcoat: 0.45, clearcoatRoughness: 0.3 }));
  const g = new THREE.Group();
  g.add(m);
  return shadowy(g);
}

/* ------------------------------------------------------------------ */
/* Rescue-box accessories                                              */
/* ------------------------------------------------------------------ */
export function makeBand({ width = 0.46, outerZ, outerY, label = {} } = {}) {
  const t = 0.022;
  const shape = roundedRectShape(outerZ, outerY, 0.08);
  shape.holes.push(roundedRectPath(outerZ - t * 2, outerY - t * 2, 0.065));
  const geo = new THREE.ExtrudeGeometry(shape, { depth: width, bevelEnabled: true, bevelThickness: 0.005, bevelSize: 0.005, bevelSegments: 1, curveSegments: 12 });
  geo.translate(0, 0, -width / 2);
  geo.rotateY(Math.PI / 2); // extrusion along X; shape x->z, shape y->y
  const mat = std('#0e8a5e', 0.62, { map: kraftTexture(), color: '#13a06c' });
  const band = new THREE.Mesh(geo, mat);
  const g = new THREE.Group();
  g.add(band);
  // printed label on top face
  const tex = labelTexture((c, w, h) => {
    c.fillStyle = '#0f8a5f'; c.fillRect(0, 0, w, h);
    c.fillStyle = '#f6ecd9';
    c.font = '800 70px Syne, sans-serif';
    c.textBaseline = 'middle';
    c.fillText('UNIBITE', 52, 86);
    c.fillText('RESCUE', 52, 160);
    c.font = '500 34px "DM Sans", sans-serif';
    c.fillText(label.line1 || 'PICKUP · BLDG ENG-3', 54, 250);
    c.fillText(label.line2 || 'BEFORE 19:30 TODAY', 54, 296);
    c.fillStyle = '#e7a928';
    c.fillRect(52, 350, 360, 96);
    c.fillStyle = '#1d1a18';
    c.font = '800 64px Syne, sans-serif';
    c.fillText(label.price || '–50%', 72, 400);
    drawPseudoQR(c, 640, 120, 300, 17, '#0b3d2b', '#f6ecd9');
  }, 1024, 512);
  const lw = width - 0.04, ll = outerZ * 0.9;
  const labelMesh = new THREE.Mesh(new THREE.PlaneGeometry(ll, lw), std('#ffffff', 0.55, { map: tex }));
  labelMesh.rotation.set(-Math.PI / 2, 0, Math.PI / 2);
  labelMesh.position.y = outerY / 2 + 0.006;
  g.add(labelMesh);
  return shadowy(g);
}

export function makeTag({ text = '–50%', sub = 'RESCUE PRICE' } = {}) {
  const w = 0.62, h = 0.36;
  const s = roundedRectShape(w, h, 0.06);
  // notch the hole end
  const hole = new THREE.Path(); hole.absarc(-w / 2 + 0.08, 0, 0.03, 0, Math.PI * 2, true);
  s.holes.push(hole);
  const geo = new THREE.ExtrudeGeometry(s, { depth: 0.012, bevelEnabled: true, bevelThickness: 0.008, bevelSize: 0.008, bevelSegments: 2, curveSegments: 24 });
  geo.translate(0, 0, -0.006);
  const mat = phys('#e9ab2a', 0.32, { metalness: 0.35, clearcoat: 0.8, clearcoatRoughness: 0.15 });
  const tag = new THREE.Mesh(geo, mat);
  const tex = labelTexture((c, W, H) => {
    c.clearRect(0, 0, W, H);
    c.fillStyle = '#1d1a18';
    c.textBaseline = 'middle';
    c.font = '800 196px Syne, sans-serif';
    c.fillText(text, 250, 230);
    c.font = '700 54px "DM Sans", sans-serif';
    c.fillText(sub, 262, 400);
  }, 1024, 512);
  const face = new THREE.Mesh(new THREE.PlaneGeometry(w * 0.98, h * 0.98 * (0.36 / 0.36) * 0.98), new THREE.MeshStandardMaterial({ map: tex, transparent: true, roughness: 0.5 }));
  face.scale.set(1, 1, 1);
  face.position.z = 0.0145;
  const back = face.clone(); back.rotation.y = Math.PI; back.position.z = -0.0145;
  const g = new THREE.Group();
  g.add(tag, face, back);
  g.userData.holeLocal = new THREE.Vector3(-w / 2 + 0.08, 0, 0);
  return shadowy(g);
}

export function makeBadge() {
  const g = new THREE.Group();
  const disc = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.2, 0.035, 64), phys('#0f8a5f', 0.3, { clearcoat: 0.8 }));
  const ring = new THREE.Mesh(new THREE.TorusGeometry(0.2, 0.012, 12, 64), phys('#e9ab2a', 0.25, { metalness: 0.5 }));
  ring.rotation.x = Math.PI / 2;
  const leaf = new THREE.Mesh(leafGeometry({ L: 0.26, W: 0.13, bend: 0.1, fold: 0.3 }), phys('#f6ecd9', 0.4, { vertexColors: true, side: THREE.DoubleSide }));
  leaf.position.set(-0.11, 0.022, 0.06);
  leaf.rotation.y = 0.55;
  g.add(disc, ring, leaf);
  return shadowy(g);
}

/* ------------------------------------------------------------------ */
/* Bakery & drinks                                                     */
/* ------------------------------------------------------------------ */
function pleatedLiner({ r0 = 0.16, r1 = 0.2, h = 0.14, color = '#f2e3c6', pleats = 28 } = {}) {
  const geo = new THREE.CylinderGeometry(r1, r0, h, pleats * 4, 1, true);
  const p = geo.attributes.position;
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i), z = p.getZ(i);
    const a = Math.atan2(z, x);
    const k = 1 + 0.035 * Math.cos(a * pleats);
    p.setX(i, x * k); p.setZ(i, z * k);
  }
  geo.computeVertexNormals();
  geo.translate(0, h / 2, 0);
  const m = new THREE.Mesh(geo, std(color, 0.75, { side: THREE.DoubleSide }));
  const base = new THREE.Mesh(new THREE.CircleGeometry(r0, 32), std(color, 0.8));
  base.rotation.x = -Math.PI / 2; base.position.y = 0.002;
  const g = new THREE.Group(); g.add(m, base);
  return g;
}
export function makeBun({ color = '#9fc77a', seed = 1, liner = '#f6ecd9' } = {}) {
  const g = new THREE.Group();
  const geo = new THREE.SphereGeometry(0.22, 48, 32);
  const p = geo.attributes.position;
  for (let i = 0; i < p.count; i++) {
    const y = p.getY(i);
    const a = Math.atan2(p.getZ(i), p.getX(i));
    const k = 1 + 0.025 * Math.sin(a * 5 + seed);
    p.setX(i, p.getX(i) * k); p.setZ(i, p.getZ(i) * k);
    p.setY(i, y > 0 ? y * 0.78 : y * 0.35);
  }
  geo.computeVertexNormals();
  const tex = canvasTex(256, 256, (c, w, h) => {
    const r = rng(seed + 20);
    const grd = c.createLinearGradient(0, 0, 0, h);
    grd.addColorStop(0, '#d9ecc0'); grd.addColorStop(0.5, '#ffffff'); grd.addColorStop(1, '#ffffff');
    c.fillStyle = grd; c.fillRect(0, 0, w, h);
    speckle(c, w, h, 600, ['#ffffff', '#c9dcae'], r, [1, 3], [0.1, 0.3]);
  });
  const bun = new THREE.Mesh(geo, phys(color, 0.48, { map: tex, sheen: 0.6, sheenColor: new THREE.Color('#fff7e0'), clearcoat: 0.25 }));
  bun.position.y = 0.075;
  g.add(pleatedLiner({ r0: 0.17, r1: 0.215, h: 0.1, color: liner }));
  g.add(bun);
  // sesame / coconut flakes on top
  const r = rng(seed);
  const flake = new THREE.SphereGeometry(0.012, 6, 4);
  const fm = std('#fff6dc', 0.6);
  for (let i = 0; i < 18; i++) {
    const a = r() * Math.PI * 2, d = Math.sqrt(r()) * 0.1;
    const f = new THREE.Mesh(flake, fm);
    f.scale.set(1.6, 0.5, 0.9);
    f.position.set(Math.cos(a) * d, 0.075 + 0.22 * 0.78 * Math.sqrt(1 - (d / 0.22) ** 2) - 0.004, Math.sin(a) * d);
    f.rotation.y = r() * 3;
    g.add(f);
  }
  return shadowy(g);
}
export function makeMuffin({ seed = 3 } = {}) {
  const g = new THREE.Group();
  g.add(pleatedLiner({ r0: 0.17, r1: 0.22, h: 0.22, color: '#2b211c', pleats: 30 }));
  const geo = new THREE.SphereGeometry(0.26, 48, 32);
  const p = geo.attributes.position;
  const r = rng(seed);
  for (let i = 0; i < p.count; i++) {
    const y = p.getY(i);
    const n = 0.02 * Math.sin(p.getX(i) * 31 + seed) * Math.cos(p.getZ(i) * 27) + 0.012 * Math.sin(p.getX(i) * 70);
    const k = 1 + n;
    p.setXYZ(i, p.getX(i) * k, (y > 0 ? y * 0.68 : y * 0.15) + n, p.getZ(i) * k);
  }
  geo.computeVertexNormals();
  const top = new THREE.Mesh(geo, phys('#5b3423', 0.62, { clearcoat: 0.15 }));
  top.position.y = 0.21;
  g.add(top);
  const chip = new THREE.ConeGeometry(0.022, 0.03, 8);
  const cm = phys('#22140d', 0.3, { clearcoat: 0.8 });
  for (let i = 0; i < 16; i++) {
    const a = r() * Math.PI * 2, d = Math.sqrt(r()) * 0.2;
    const c = new THREE.Mesh(chip, cm);
    const yy = 0.21 + 0.26 * 0.68 * Math.sqrt(Math.max(0, 1 - (d / 0.26) ** 2));
    c.position.set(Math.cos(a) * d, yy, Math.sin(a) * d);
    c.rotation.set(r() * 0.6, r() * 3, r() * 0.6);
    g.add(c);
  }
  return shadowy(g);
}

function latheProfile(points, segs = 72) {
  return new THREE.LatheGeometry(points.map(([x, y]) => new THREE.Vector2(x, y)), segs);
}
export function makeCup({ liquid = '#d9792a', top = '#f3e3c8', straw = '#0f8a5f', ice = true, seed = 4 } = {}) {
  const g = new THREE.Group();
  const H = 0.9, r0 = 0.2, r1 = 0.28;
  const cupGeo = new THREE.CylinderGeometry(r1, r0, H, 64, 1, true);
  cupGeo.translate(0, H / 2, 0);
  const cupMat = new THREE.MeshPhysicalMaterial({ color: '#ffffff', roughness: 0.05, transparent: true, opacity: 0.12, clearcoat: 1, envMapIntensity: 2.2, depthWrite: false, side: THREE.DoubleSide });
  const cup = new THREE.Mesh(cupGeo, cupMat); cup.renderOrder = 5;
  // liquid with layered gradient
  const lh = H * 0.84;
  const liqGeo = new THREE.CylinderGeometry(lerp(r0, r1, 0.84) - 0.012, r0 - 0.012, lh, 64);
  liqGeo.translate(0, lh / 2 + 0.01, 0);
  const tex = canvasTex(8, 256, (c, w, h) => {
    const grd = c.createLinearGradient(0, 0, 0, h);
    grd.addColorStop(0, top); grd.addColorStop(0.18, top); grd.addColorStop(0.32, liquid); grd.addColorStop(1, liquid);
    c.fillStyle = grd; c.fillRect(0, 0, w, h);
  });
  const liq = new THREE.Mesh(liqGeo, phys('#ffffff', 0.2, { map: tex, clearcoat: 0.6 }));
  g.add(liq);
  if (ice) {
    const r = rng(seed);
    const iceMat = new THREE.MeshPhysicalMaterial({ color: '#ffffff', roughness: 0.1, transparent: true, opacity: 0.55, clearcoat: 1 });
    for (let i = 0; i < 4; i++) {
      const cube = new THREE.Mesh(new RoundedBoxGeometry(0.11, 0.11, 0.11, 2, 0.02), iceMat);
      cube.position.set(lerp(-0.1, 0.1, r()), lh - 0.02 + r() * 0.03, lerp(-0.1, 0.1, r()));
      cube.rotation.set(r() * 3, r() * 3, r() * 3);
      g.add(cube);
    }
  }
  // dome lid
  const dome = new THREE.Mesh(new THREE.SphereGeometry(r1 + 0.012, 64, 24, 0, Math.PI * 2, 0, Math.PI / 2.6), cupMat.clone());
  dome.scale.y = 0.75; dome.position.y = H - 0.02; dome.renderOrder = 6;
  const rim = new THREE.Mesh(new THREE.TorusGeometry(r1 + 0.01, 0.012, 8, 64), phys('#ffffff', 0.2, { transparent: true, opacity: 0.6 }));
  rim.rotation.x = Math.PI / 2; rim.position.y = H;
  // straw
  const strawGeo = new THREE.CylinderGeometry(0.022, 0.022, 1.2, 20);
  const strawM = new THREE.Mesh(strawGeo, phys(straw, 0.3, { clearcoat: 0.6 }));
  strawM.position.set(0.05, 0.85, 0.02); strawM.rotation.z = -0.12;
  // sleeve
  const sleeveGeo = new THREE.CylinderGeometry(lerp(r0, r1, 0.62) + 0.008, lerp(r0, r1, 0.3) + 0.008, H * 0.32, 64, 1, true);
  const sleeveTex = canvasTex(1024, 256, (c, w, h) => {
    c.fillStyle = '#c99c6c'; c.fillRect(0, 0, w, h);
    speckle(c, w, h, 3000, ['#8d6440', '#e2c39b'], rng(2), [0.6, 2], [0.1, 0.3]);
    c.textBaseline = 'middle'; c.textAlign = 'center';
    for (const x of [w * 0.25, w * 0.75]) {
      c.fillStyle = '#0f8a5f'; c.font = '800 54px Syne, sans-serif'; c.fillText('UNIBITE', x, 100);
      c.font = '700 30px "DM Sans", sans-serif'; c.fillStyle = '#1d1a18'; c.fillText('RESCUE DRINK', x, 176);
    }
  });
  const sleeve = new THREE.Mesh(sleeveGeo, std('#ffffff', 0.8, { map: sleeveTex, side: THREE.DoubleSide }));
  sleeve.position.y = H * 0.45;
  sleeve.rotation.y = 0.55 - Math.PI / 2;
  g.add(liq, strawM, cup, dome, rim, sleeve);
  return shadowy(g);
}
export function makeBottle({ liquid = '#f39a1e', cap = '#0f8a5f', label = 'ORANGE', labelBg = '#f6ecd9', fill = 0.86, dark = false } = {}) {
  const g = new THREE.Group();
  const prof = [[0, 0], [0.18, 0], [0.2, 0.02], [0.2, 0.62], [0.17, 0.74], [0.09, 0.86], [0.085, 0.95], [0.085, 0.99]];
  const glassGeo = latheProfile(prof, 72);
  const glass = new THREE.Mesh(glassGeo, new THREE.MeshPhysicalMaterial({ color: '#ffffff', roughness: 0.04, transparent: true, opacity: 0.1, clearcoat: 1, envMapIntensity: 2.4, depthWrite: false, side: THREE.DoubleSide }));
  glass.renderOrder = 5;
  const liqProf = prof.map(([x, y]) => [Math.max(0, x - 0.014), y]).filter(([, y]) => y <= fill).concat([[0, fill]]);
  liqProf[0] = [0, 0.012];
  const liq = new THREE.Mesh(latheProfile(liqProf, 72), phys(liquid, dark ? 0.15 : 0.25, { clearcoat: 0.7, transmission: 0 }));
  const capM = new THREE.Mesh(new THREE.CylinderGeometry(0.095, 0.095, 0.1, 40), phys(cap, 0.35, { clearcoat: 0.5 }));
  capM.position.y = 1.0;
  // ridges on cap
  const capRidge = new THREE.Mesh(new THREE.CylinderGeometry(0.098, 0.098, 0.08, 40, 1, true), std(cap, 0.5, { wireframe: false }));
  capRidge.position.y = 1.0;
  const tex = canvasTex(1024, 384, (c, w, h) => {
    c.fillStyle = labelBg; c.fillRect(0, 0, w, h);
    c.fillStyle = '#0f8a5f'; c.fillRect(0, 0, w, 40); c.fillRect(0, h - 40, w, 40);
    c.fillStyle = '#1d1a18'; c.textBaseline = 'middle'; c.textAlign = 'center';
    c.font = `800 ${label.length > 7 ? 38 : 48}px Syne, sans-serif`;
    c.fillText(label, w / 2, 150);
    c.font = '500 24px "DM Sans", sans-serif';
    c.fillText('RESCUED · COLD-PRESSED', w / 2, 222);
    c.fillStyle = '#e7a928'; c.beginPath(); c.arc(w / 2, 300, 34, 0, Math.PI * 2); c.fill();
    c.fillStyle = '#1d1a18'; c.font = '800 28px Syne, sans-serif'; c.fillText('UB', w / 2, 302);
  });
  const lab = new THREE.Mesh(new THREE.CylinderGeometry(0.203, 0.203, 0.34, 72, 1, true), std('#ffffff', 0.6, { map: tex }));
  lab.position.y = 0.33; lab.rotation.y = -Math.PI + 0.55;
  g.add(liq, glass, capM, lab);
  return shadowy(g);
}

/* ------------------------------------------------------------------ */
/* Noodles, soups & curries                                            */
/* ------------------------------------------------------------------ */
export function makeNoodles({ n = 34, color = '#d4a161', w = 0.06, spread = 0.45, seed = 3, height = 0.18 } = {}) {
  const r = rng(seed);
  const g = new THREE.Group();
  const mat = phys(color, 0.32, { clearcoat: 0.65, clearcoatRoughness: 0.2, side: THREE.DoubleSide });
  for (let i = 0; i < n; i++) {
    const L = lerp(0.4, 0.9, r());
    const geo = new THREE.PlaneGeometry(L, w, 40, 1);
    const p = geo.attributes.position;
    const f1 = lerp(4, 9, r()), f2 = lerp(2, 5, r()), ph = r() * 6;
    for (let k = 0; k < p.count; k++) {
      const x = p.getX(k), y = p.getY(k);
      p.setXYZ(k, x, y * Math.cos(x * f2) , Math.sin(x * f1 + ph) * 0.05 + y * Math.sin(x * f2) * 0.8);
    }
    geo.rotateX(-Math.PI / 2 + lerp(-0.3, 0.3, r()));
    geo.computeVertexNormals();
    const m = new THREE.Mesh(geo, mat);
    const a = r() * Math.PI * 2, d = Math.sqrt(r()) * spread;
    m.position.set(Math.cos(a) * d, 0.03 + r() * height * (1 - d / spread * 0.6), Math.sin(a) * d * 0.85);
    m.rotation.y = r() * Math.PI * 2;
    g.add(m);
  }
  return shadowy(g);
}
export function makeShrimp({ seed = 1 } = {}) {
  const R = 0.11;
  const spine = (t) => {
    const a = lerp(-0.2, Math.PI * 1.25, t);
    return new THREE.Vector3(Math.cos(a) * R, 0, Math.sin(a) * R);
  };
  const radius = (t) => {
    const seg = 0.9 + 0.1 * Math.abs(Math.cos(t * Math.PI * 6));
    const r = 0.05 * Math.pow(Math.sin(Math.PI * (0.08 + t * 0.85)), 0.5) * seg * (1 - t * 0.45);
    return { rx: r, ry: r * 0.9 };
  };
  const geo = sweep(spine, radius, 80, 20);
  const p = geo.attributes.position, uv = geo.attributes.uv;
  const col = [];
  const c = new THREE.Color(), a = new THREE.Color('#ff7a45'), b = new THREE.Color('#fff1e4');
  for (let i = 0; i < p.count; i++) {
    const t = uv.getX(i), ph = uv.getY(i);
    const stripe = Math.abs(Math.cos(t * Math.PI * 6)) ** 3;
    c.copy(b).lerp(a, 0.55 + 0.45 * Math.max(Math.sin(ph * Math.PI * 2), 0) * (0.6 + stripe * 0.4));
    col.push(c.r, c.g, c.b);
  }
  geo.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
  const m = new THREE.Mesh(geo, phys('#ffffff', 0.3, { vertexColors: true, clearcoat: 0.8 }));
  const tail = new THREE.Mesh(new THREE.ConeGeometry(0.04, 0.09, 6), phys('#e2461f', 0.35));
  const end = spine(1);
  tail.position.copy(end); tail.rotation.set(0, 0, 1.2); tail.scale.set(1, 1, 0.4);
  const g = new THREE.Group(); g.add(m, tail);
  return shadowy(g);
}
export function makeMushroom({ seed = 1 } = {}) {
  const g = new THREE.Group();
  const cap = new THREE.Mesh(new THREE.SphereGeometry(0.07, 24, 12, 0, Math.PI * 2, 0, Math.PI / 2), std('#c9a27a', 0.6));
  cap.scale.y = 0.6;
  const under = new THREE.Mesh(new THREE.CircleGeometry(0.07, 24), std('#efe2cc', 0.8, { side: THREE.DoubleSide }));
  under.rotation.x = Math.PI / 2;
  const stem = new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.028, 0.08, 12), std('#f1e6d3', 0.7));
  stem.position.y = -0.04;
  g.add(cap, under, stem);
  return shadowy(g);
}
export function makeSoupSurface({ r = 0.84, color = '#e6662a', oil = '#f3a53c', seed = 2 } = {}) {
  const tex = canvasTex(512, 512, (c, w, h) => {
    const rr = rng(seed);
    c.fillStyle = color; c.fillRect(0, 0, w, h);
    for (let i = 0; i < 140; i++) {
      c.fillStyle = rr() > 0.5 ? oil : 'rgba(255,255,255,0.18)';
      c.globalAlpha = lerp(0.25, 0.7, rr());
      c.beginPath(); c.arc(rr() * w, rr() * h, lerp(3, 18, rr()), 0, Math.PI * 2); c.fill();
    }
    c.globalAlpha = 1;
  });
  const geo = new THREE.CircleGeometry(r, 64);
  geo.rotateX(-Math.PI / 2);
  const m = new THREE.Mesh(geo, phys('#ffffff', 0.08, { map: tex, clearcoat: 1, clearcoatRoughness: 0.02 }));
  m.receiveShadow = true;
  return m;
}

/* ------------------------------------------------------------------ */
/* Study gear                                                          */
/* ------------------------------------------------------------------ */
export function makeNotebook({ cover = '#b7412a', accent = '#f6ecd9', title = 'NOTES', w = 0.9, d = 1.2 } = {}) {
  const g = new THREE.Group();
  const pages = new THREE.Mesh(new RoundedBoxGeometry(w - 0.03, 0.08, d - 0.04, 2, 0.01), std('#f8f3e8', 0.9));
  pages.position.y = 0.055;
  const tex = canvasTex(512, 682, (c, W, H) => {
    c.fillStyle = cover; c.fillRect(0, 0, W, H);
    c.fillStyle = 'rgba(255,255,255,0.08)';
    for (let x = 30; x < W; x += 34) for (let y = 30; y < H; y += 34) { c.beginPath(); c.arc(x, y, 2.2, 0, Math.PI * 2); c.fill(); }
    c.fillStyle = accent;
    c.fillRect(70, 120, W - 140, 150);
    c.fillStyle = cover; c.font = '800 60px Syne, sans-serif'; c.textBaseline = 'middle'; c.textAlign = 'center';
    c.fillText(title, W / 2, 198); c.textAlign = 'left';
    c.fillStyle = accent; c.font = '500 30px "DM Sans", sans-serif';
    c.fillText('DOT GRID · A5 · 80 GSM', 72, H - 90);
  });
  const coverGeo = new RoundedBoxGeometry(w, 0.02, d, 2, 0.008);
  const top = new THREE.Mesh(coverGeo, [std(cover, 0.7), std(cover, 0.7), std('#ffffff', 0.6, { map: tex }), std(cover, 0.7), std(cover, 0.7), std(cover, 0.7)]);
  top.position.y = 0.105;
  const bottom = new THREE.Mesh(coverGeo, std(cover, 0.7));
  bottom.position.y = 0.01;
  // spiral rings along the left edge
  const ringMat = phys('#cfd3d6', 0.2, { metalness: 0.9 });
  for (let i = 0; i < 14; i++) {
    const ring = new THREE.Mesh(new THREE.TorusGeometry(0.065, 0.008, 8, 20, Math.PI * 1.5), ringMat);
    ring.rotation.set(0, Math.PI / 2, Math.PI * 0.75);
    ring.position.set(-w / 2 + 0.02, 0.06, -d / 2 + 0.08 + i * ((d - 0.16) / 13));
    g.add(ring);
  }
  g.add(pages, top, bottom);
  return shadowy(g);
}
export function makeCalculator() {
  const g = new THREE.Group();
  const body = new THREE.Mesh(new RoundedBoxGeometry(0.9, 0.1, 1.5, 4, 0.05), phys('#24211f', 0.45, { clearcoat: 0.3 }));
  body.position.y = 0.05;
  const panel = new THREE.Mesh(new RoundedBoxGeometry(0.8, 0.02, 0.36, 2, 0.01), std('#3a3532', 0.6));
  panel.position.set(0, 0.105, -0.5);
  const screenTex = canvasTex(512, 192, (c, w, h) => {
    c.fillStyle = '#b9c7a8'; c.fillRect(0, 0, w, h);
    c.fillStyle = '#26301f'; c.font = '700 40px "DM Sans", sans-serif'; c.textBaseline = 'middle';
    c.fillText('Σ saved =', 24, 50);
    c.font = '800 84px Syne, sans-serif'; c.textAlign = 'right';
    c.fillText('2.45 kg', w - 24, 128);
  });
  const screen = new THREE.Mesh(new THREE.PlaneGeometry(0.7, 0.26), std('#ffffff', 0.25, { map: screenTex }));
  screen.rotation.x = -Math.PI / 2; screen.position.set(0, 0.117, -0.5);
  g.add(body, panel, screen);
  const keyGeo = new RoundedBoxGeometry(0.13, 0.04, 0.09, 2, 0.015);
  const colors = { n: '#e9e1d3', op: '#c9673f', eq: '#0f8a5f', fn: '#4a4440' };
  for (let row = 0; row < 7; row++) for (let col = 0; col < 5; col++) {
    let c = row < 2 ? colors.fn : (col === 4 ? colors.op : colors.n);
    if (row === 6 && col === 4) c = colors.eq;
    const k = new THREE.Mesh(keyGeo, phys(c, 0.45, { clearcoat: 0.4 }));
    k.position.set(-0.32 + col * 0.16, 0.11, -0.2 + row * 0.125);
    g.add(k);
  }
  const brand = canvasTex(512, 64, (c, w, h) => { c.fillStyle = '#24211f'; c.fillRect(0, 0, w, h); c.fillStyle = '#e7a928'; c.font = '700 36px Syne, sans-serif'; c.textBaseline = 'middle'; c.fillText('UB-SCI 991', 12, 34); });
  const b = new THREE.Mesh(new THREE.PlaneGeometry(0.4, 0.05), std('#ffffff', 0.5, { map: brand }));
  b.rotation.x = -Math.PI / 2; b.position.set(-0.18, 0.102, -0.69);
  g.add(b);
  return shadowy(g);
}
export function makeTote() {
  const g = new THREE.Group();
  const geo = new THREE.BoxGeometry(1.1, 1.2, 0.2, 24, 24, 4);
  const p = geo.attributes.position;
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i), y = p.getY(i), z = p.getZ(i);
    const puff = (1 - (x / 0.55) ** 2) * (1 - ((y) / 0.6) ** 4);
    p.setZ(i, z * (0.4 + puff * 1.6) + Math.sin(x * 9 + y * 4) * 0.006);
    p.setX(i, x * (1 - 0.04 * (y / 0.6)));
  }
  geo.computeVertexNormals();
  geo.translate(0, 0.6, 0);
  const tex = canvasTex(512, 512, (c, w, h) => {
    const r = rng(4);
    c.fillStyle = '#efe4cf'; c.fillRect(0, 0, w, h);
    for (let i = 0; i < 6000; i++) { c.fillStyle = r() > 0.5 ? 'rgba(160,140,110,0.12)' : 'rgba(255,255,255,0.18)'; c.fillRect(r() * w, r() * h, 2, 1); }
    // original print: sun-over-leaf mark + wordmark
    c.fillStyle = '#b7412a'; c.beginPath(); c.arc(256, 210, 92, Math.PI, 0); c.fill();
    c.fillStyle = '#0f8a5f';
    c.beginPath(); c.moveTo(150, 236); c.quadraticCurveTo(256, 150, 362, 236); c.quadraticCurveTo(256, 300, 150, 236); c.fill();
    c.fillStyle = '#1d1a18'; c.font = '800 54px Syne, sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle';
    c.fillText('UNIBITE', 256, 350); c.font = '500 26px "DM Sans", sans-serif'; c.fillText('rescue more, waste less', 256, 400);
  });
  const mat = std('#ffffff', 0.95, { map: tex });
  const bag = new THREE.Mesh(geo, mat);
  g.add(bag);
  const hMat = std('#e4d6bc', 0.9);
  for (const z of [0.06, -0.06]) {
    const handle = new THREE.Mesh(new THREE.TorusGeometry(0.26, 0.025, 10, 40, Math.PI), hMat);
    handle.position.set(0, 1.18, z);
    handle.scale.set(1, 1.25, 1);
    g.add(handle);
  }
  return shadowy(g);
}
export function makeHighlighter({ color = '#f2d34b' } = {}) {
  const g = new THREE.Group();
  const bodyCol = new THREE.Color(color).lerp(new THREE.Color('#ffffff'), 0.12);
  const capCol = new THREE.Color(color).multiplyScalar(0.82);
  const body = new THREE.Mesh(new RoundedBoxGeometry(0.16, 0.95, 0.1, 3, 0.04), phys(bodyCol, 0.4, { clearcoat: 0.5 }));
  body.position.y = 0.475;
  const cap = new THREE.Mesh(new RoundedBoxGeometry(0.17, 0.32, 0.11, 3, 0.045), phys(capCol, 0.35, { clearcoat: 0.6 }));
  cap.position.y = 0.95 + 0.1;
  const clip = new THREE.Mesh(new RoundedBoxGeometry(0.04, 0.26, 0.03, 2, 0.012), phys(color, 0.35));
  clip.position.set(0, 1.03, 0.07);
  const stripe = new THREE.Mesh(new RoundedBoxGeometry(0.162, 0.08, 0.102, 2, 0.03), phys('#f6ecd9', 0.35));
  stripe.position.y = 0.2;
  g.add(body, cap, clip, stripe);
  return shadowy(g);
}

export { THREE };
