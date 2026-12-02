// The single continuous hero shot: a rescue meal box that starts as floating,
// separated layers and assembles as t goes 0 -> 1. Fully deterministic in t,
// so scrolling backwards simply plays the same frames in reverse.
import * as THREE from 'three';
import * as P from './props.js';

const clamp01 = (x) => Math.min(1, Math.max(0, x));
const smooth = (a, b, x) => { const t = clamp01((x - a) / (b - a)); return t * t * (3 - 2 * t); };
const easeInOut = (t) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);
const easeOutBack = (t, s = 1.4) => 1 + (s + 1) * Math.pow(t - 1, 3) + s * Math.pow(t - 1, 2);
const win = (t, a, b) => clamp01((t - a) / (b - a));
const lerp = (a, b, t) => a + (b - a) * t;

export function buildRescueBox({ withExtras = true } = {}) {
  const { BOX } = P;
  const root = new THREE.Group();
  const layers = {};
  const add = (name, obj, pos, extra = {}) => {
    const holder = new THREE.Group();
    holder.add(obj);
    root.add(holder);
    layers[name] = { holder, home: new THREE.Vector3(...pos), homeRot: new THREE.Euler(...(extra.rot || [0, 0, 0])), ...extra };
    holder.position.copy(layers[name].home);
    holder.rotation.copy(layers[name].homeRot);
    return holder;
  };

  const mainX = (-BOX.W / 2 + BOX.wall + BOX.split) / 2 - 0.01;
  const sideX = (BOX.split + BOX.W / 2 - BOX.wall) / 2 + 0.02;

  add('tray', P.makeTray(), [0, 0, 0]);
  add('rice', P.makeRice({ w: 1.3, d: 1.38, h: 0.27 }), [mainX, 0.05, 0]);
  add('chicken', P.makePile({ n: 170, rx: 0.36, rz: 0.46, height: 0.13 }), [mainX + 0.2, 0.26, 0.08]);
  add('egg', P.makeEgg({ R: 0.33 }), [mainX - 0.26, 0.3, -0.18], { rot: [-0.06, 0.4, 0.05] });
  const herbs = new THREE.Group();
  herbs.add(P.makeLeaves({ n: 7, spread: 0.32, seed: 4 }));
  const chili = P.makeChili({ n: 7, spread: 0.3 });
  herbs.add(chili);
  add('herbs', herbs, [mainX + 0.18, 0.33, 0.1]);

  const sides = new THREE.Group();
  const b1 = P.makeBroccoli({ seed: 2, scale: 1.15 }); b1.position.set(-0.12, 0, 0.32);
  const b2 = P.makeBroccoli({ seed: 9, scale: 0.95 }); b2.position.set(0.1, 0, 0.2); b2.rotation.y = 1.2;
  const car = P.makeCarrots({ n: 5, spread: 0.12 }); car.position.set(0.1, 0, 0.5);
  const tom = P.makeTomatoes({ n: 2, spread: 0.08 }); tom.position.set(-0.12, 0, 0.55);
  sides.add(b1, b2, car, tom);
  add('sides', sides, [sideX, 0.04, 0]);

  const croissant = P.makeCroissant({ R: 0.3, rmax: 0.125 });
  add('croissant', croissant, [sideX, 0.05, -0.33], { rot: [0, Math.PI / 2 + 0.1, 0] });

  const lid = P.makeLid();
  add('lid', lid, [0, BOX.H - 0.005, 0]);
  const lidTop = BOX.H + lid.userData.height;

  const outerZ = BOX.D * 1.07 + 0.2, outerY = lidTop + 0.06;
  const band = P.makeBand({ width: 0.44, outerZ, outerY });
  add('band', band, [BOX.split, outerY / 2 - 0.035, 0]);

  if (withExtras) {
    const tag = P.makeTag({});
    add('tag', tag, [BOX.split + 0.02, 0.36, outerZ / 2 + 0.03], { rot: [0.02, 0.05, -0.22] });
    const badge = P.makeBadge();
    add('badge', badge, [-0.68, lidTop + 0.035, -0.36], { rot: [0.04, 0.5, -0.03] });
  }
  return { root, layers, dims: { outerZ, outerY, lidTop } };
}

export function buildHero(stage) {
  const { scene } = stage;
  const { root, layers, dims } = buildRescueBox({ withExtras: true });
  const world = new THREE.Group();
  world.add(root);
  scene.add(world);

  // explode offsets (vertical exploded-view column) + chapter-1 scatter
  const r = P.rng(21);
  const plan = {
    tray: { up: 0.0, win: [0.4, 0.47] },
    rice: { up: 0.62, win: [0.42, 0.5] },
    sides: { up: 0.95, win: [0.45, 0.54] },
    chicken: { up: 1.12, win: [0.47, 0.55] },
    croissant: { up: 1.45, win: [0.5, 0.58] },
    egg: { up: 1.62, win: [0.52, 0.59] },
    herbs: { up: 1.95, win: [0.54, 0.6] },
    lid: { up: 2.45, win: [0.58, 0.67] },
  };
  for (const k of Object.keys(plan)) {
    plan[k].scatter = new THREE.Vector3((r() - 0.5) * 1.6, (r() - 0.5) * 0.5, (r() - 0.5) * 1.3);
    plan[k].spin = new THREE.Euler((r() - 0.5) * 1.1, (r() - 0.5) * 1.6, (r() - 0.5) * 0.9);
    plan[k].phase = r() * Math.PI * 2;
  }
  plan.tray.scatter.multiplyScalar(0.4);

  // impact rings + floating leaves for chapter 5
  const rings = [];
  const ringCols = ['#13a06c', '#e9ab2a', '#13a06c'];
  for (let i = 0; i < 3; i++) {
    const ring = new THREE.Mesh(new THREE.TorusGeometry(1, 0.012 + i * 0.004, 8, 160), new THREE.MeshBasicMaterial({ color: ringCols[i], transparent: true, opacity: 0, depthWrite: false, toneMapped: false }));
    ring.rotation.x = Math.PI / 2;
    ring.position.y = 0.0;
    world.add(ring);
    rings.push(ring);
  }
  const floaters = [];
  const leafMat = new THREE.MeshPhysicalMaterial({ color: '#0b7a52', roughness: 0.35, vertexColors: true, side: THREE.DoubleSide, clearcoat: 0.6 });
  for (let i = 0; i < 6; i++) {
    const m = new THREE.Mesh(P.leafGeometry({ L: 0.36, W: 0.17, bend: 0.3, fold: 0.3 }), leafMat);
    m.castShadow = true;
    world.add(m);
    floaters.push({ m, a0: (i / 6) * Math.PI * 2 + r() * 0.4, rad: 1.85 + r() * 0.3, y0: 0.9 + r() * 0.9, sp: 0.8 + r() * 0.5 });
  }

  // camera path, keyed in spherical coords (azimuth°, elevation°, distance) so it always orbits
  const D2R = Math.PI / 180;
  const camKeys = [
    [9, 20, 10.6], [22, 17, 9.9], [44, 22, 8.9], [34, 33, 8.7], [-30, 29, 7.5], [-22, 27, 8.3],
  ].map((p) => new THREE.Vector3(...p));
  const tgtPts = [
    [0.1, 1.62, 0], [0.25, 1.5, 0], [0.15, 1.05, 0], [0.05, 0.85, 0], [0.05, 0.5, 0], [0.0, 0.55, 0],
  ].map((p) => new THREE.Vector3(...p));
  const camCurve = new THREE.CatmullRomCurve3(camKeys, false, 'catmullrom', 0.5);
  const tgtCurve = new THREE.CatmullRomCurve3(tgtPts, false, 'catmullrom', 0.5);
  const camPos = (u) => {
    const k = camCurve.getPoint(u), tg = tgtCurve.getPoint(u);
    const az = k.x * D2R, el = k.y * D2R, d = k.z;
    return { pos: new THREE.Vector3(tg.x + Math.sin(az) * Math.cos(el) * d, tg.y + Math.sin(el) * d, tg.z + Math.cos(az) * Math.cos(el) * d), tg };
  };

  const cool = new THREE.Color('#9fb3d9'), warm = new THREE.Color('#ffe0b6');
  const tagStart = new THREE.Vector3(3.4, 3.6, 1.6);
  const tagHover = new THREE.Vector3(1.25, 2.05, -0.9);
  const bandStart = new THREE.Vector3(1.55, 1.2, 0.3);
  const tmp = new THREE.Vector3();
  const q0 = new THREE.Quaternion(), q1 = new THREE.Quaternion();

  function setT(t) {
    const scatterAmt = 1 - smooth(0.06, 0.36, t);
    const columnSquash = lerp(1, 0.82, smooth(0.2, 0.4, t));
    const bobAmt = 1 - smooth(0.55, 0.75, t);

    for (const [name, pl] of Object.entries(plan)) {
      const L = layers[name];
      const a = easeInOut(win(t, pl.win[0], pl.win[1]));
      const exploded = 1 - a;
      const bob = Math.sin(t * Math.PI * 6 + pl.phase) * 0.05 * exploded * bobAmt;
      tmp.copy(L.home);
      tmp.y += pl.up * columnSquash * exploded + bob;
      tmp.addScaledVector(pl.scatter, scatterAmt * exploded);
      L.holder.position.copy(tmp);
      const spinAmt = Math.max(scatterAmt, 0.18) * exploded;
      L.holder.rotation.set(
        L.homeRot.x + pl.spin.x * spinAmt,
        L.homeRot.y + pl.spin.y * spinAmt + Math.sin(t * 4 + pl.phase) * 0.08 * exploded,
        L.homeRot.z + pl.spin.z * spinAmt,
      );
    }
    // lid hinge feel: tilt while descending
    const lidA = win(t, 0.58, 0.67);
    layers.lid.holder.rotation.x += Math.sin(lidA * Math.PI) * -0.12;

    // band slides in along -x from off-frame right (chapter 4)
    {
      const L = layers.band;
      const a = win(t, 0.63, 0.76);
      const slide = 1 - Math.pow(1 - a, 3);
      L.holder.visible = t > 0.62;
      L.holder.position.set(lerp(3.6, L.home.x, slide), L.home.y + Math.sin(Math.PI * a) * 0.12, L.home.z);
      L.holder.rotation.set((1 - slide) * 0.12, (1 - slide) * 0.35, (1 - slide) * -0.1);
    }
    // gold tag: swings in (ch2), hovers, then hangs on the band (ch4)
    {
      const L = layers.tag;
      const enter = easeOutBack(win(t, 0.2, 0.34), 1.1);
      const attach = easeInOut(win(t, 0.72, 0.8));
      const visible = smooth(0.19, 0.23, t);
      L.holder.scale.setScalar(Math.max(0.001, visible) * lerp(1.35, 1, attach));
      const hover = tmp.copy(tagStart).lerp(tagHover, enter);
      hover.y += Math.sin(t * Math.PI * 7) * 0.05 * (1 - attach);
      L.holder.position.lerpVectors(hover, L.home, attach);
      L.holder.position.addScaledVector(new THREE.Vector3(0.15, 0.25, 0.7), Math.sin(Math.PI * attach));
      const spinY = (1 - enter) * Math.PI * 3 - 0.45;
      q0.setFromEuler(new THREE.Euler(0.15, spinY, 0.18 + Math.sin(t * 9) * 0.06));
      q1.setFromEuler(L.homeRot);
      L.holder.quaternion.slerpQuaternions(q0, q1, attach);
    }
    // badge pops in (ch5)
    {
      const L = layers.badge;
      const a = win(t, 0.83, 0.9);
      const s = a <= 0 ? 0.001 : Math.max(0.001, easeOutBack(a, 2.2));
      L.holder.scale.setScalar(s);
      L.holder.position.copy(L.home); L.holder.position.y += (1 - a) * 0.5;
      L.holder.rotation.set(L.homeRot.x, L.homeRot.y + (1 - a) * 3, L.homeRot.z);
    }
    // rings
    rings.forEach((ring, i) => {
      const a = win(t, 0.84 + i * 0.03, 0.97 + i * 0.01);
      const e = 1 - Math.pow(1 - a, 3);
      const target = [1.5, 1.67, 1.84][i];
      ring.scale.setScalar(lerp(0.9, target, e));
      ring.material.opacity = e * [0.85, 0.7, 0.35][i];
      ring.visible = a > 0;
    });
    // floating leaves orbit up around the box
    floaters.forEach((f, i) => {
      const a = win(t, 0.8 + i * 0.015, 0.95 + i * 0.008);
      const s = Math.max(0.001, easeOutBack(a, 1.6));
      const ang = f.a0 + t * f.sp * 2.4;
      f.m.position.set(Math.cos(ang) * f.rad, f.y0 + a * 0.25, Math.sin(ang) * f.rad * 0.85);
      f.m.rotation.set(0.4 + Math.sin(ang) * 0.5, -ang, 0.3);
      f.m.scale.setScalar(s);
      f.m.visible = a > 0;
    });

    // whole object slow turn
    world.rotation.y = lerp(-0.38, 0.22, easeInOut(t));

    // lighting mood: cold & flat (waste) -> warm & glossy (rescued)
    const warmth = smooth(0.12, 0.36, t);
    stage.key.color.copy(cool).lerp(warm, warmth);
    stage.key.intensity = lerp(1.55, 2.7, warmth);
    stage.rim.intensity = lerp(0.5, 1.5, warmth) + smooth(0.82, 0.95, t) * 0.4;
    stage.scene.environmentIntensity = lerp(0.6, 0.88, warmth);
    stage.ground.material.opacity = lerp(0.12, 0.3, smooth(0.4, 0.62, t));
    const blobScale = lerp(1.6, 3.6, smooth(0.35, 0.6, t));
    stage.blob.scale.set(blobScale * 1.15, blobScale * 0.85, 1);
    stage.blob.material.opacity = lerp(0.35, 1, smooth(0.38, 0.62, t));

    // camera
    const u = clamp01(t);
    const cp = camPos(u);
    stage.camera.position.copy(cp.pos);
    stage.camera.lookAt(cp.tg);
    stage.camera.updateProjectionMatrix();

    // export grading for this frame (desaturated "waste" mood in chapter 1)
    const sat = lerp(0.42, 1.04, smooth(0.08, 0.34, t));
    const bri = lerp(0.9, 1, smooth(0.08, 0.34, t));
    return `saturate(${sat.toFixed(3)}) brightness(${bri.toFixed(3)})`;
  }

  return { setT, world, layers, dims };
}
