// How Things Run long video "8 Unreal Places on Earth": shared sets + a tiny shot DSL (copied into every chapter).
import * as THREE from 'three';
import { ctx, clamp, lerp, seg } from './lib.js';
import { L, Wd } from './timing.js';
import { camera, lightRig } from './engine.js';
import { noise3 } from './sdf.js';
import { pill, label } from './look2d.js';
import { smooth, backOut, shake } from './ease.js';
import { host } from './host.js';

export const V3 = (x, y, z) => new THREE.Vector3(x, y, z);
const std = (color, rough = 0.85, o = {}) => new THREE.MeshStandardMaterial({ color, roughness: rough, ...o });
const sh = (m, c = true, r = true) => { m.castShadow = c; m.receiveShadow = r; return m; };
export function canvasTex(w, h, draw, rep = [1, 1]) { const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d'), w, h); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(...rep); t.anisotropy = 8; return t; }
export const grad = (stops) => canvasTex(4, 512, (g, w, h) => { const gr = g.createLinearGradient(0, 0, 0, h); stops.forEach(([o, c]) => gr.addColorStop(o, c)); g.fillStyle = gr; g.fillRect(0, 0, w, h); });
const fbm = (x, z, s = 1) => noise3(x * s, 0.3, z * s) * 0.6 + noise3(x * s * 2.1, 1.7, z * s * 2.1) * 0.3 + noise3(x * s * 4.3, 3.1, z * s * 4.3) * 0.1;
const C = (h) => new THREE.Color(h);

/** world: scene with sky gradient, fog, warm sun rig */
export function world(E, { sky = ['#6FB4E8', '#D6ECF7', '#F3E4C8'], fog = '#D6ECF7', near = 20, far = 90, sun = '#FFE1B8', sunI = 3.4, sunPos = [8, 10, 6], hemi = 0.9, env = 0.35, shadowBox = 14 } = {}) {
  const scene = new THREE.Scene(); scene.environment = E.envMap; scene.environmentIntensity = env;
  scene.background = grad(sky.map((c, i) => [i / (sky.length - 1), c])); scene.fog = new THREE.Fog(fog, near, far);
  const rig = lightRig(scene, { key: sun, keyI: sunI, keyPos: sunPos, target: [0, 0, 0], rimCol: '#CFE2FF', rimI: 1.0, hemiI: hemi, shadowBox });
  return { scene, key: rig.key };
}
/** terrain: displaced plane with vertex colours. h(x,z) height, col(x,z,y) -> THREE.Color */
export function terrain(scene, { size = 80, seg: n = 180, h, col, rough = 0.95 }) {
  const g = new THREE.PlaneGeometry(size, size, n, n); g.rotateX(-Math.PI / 2);
  const p = g.attributes.position, cols = new Float32Array(p.count * 3);
  for (let i = 0; i < p.count; i++) { const x = p.getX(i), z = p.getZ(i), y = h(x, z); p.setY(i, y); const c = col(x, z, y); cols[i * 3] = c.r; cols[i * 3 + 1] = c.g; cols[i * 3 + 2] = c.b; }
  g.setAttribute('color', new THREE.BufferAttribute(cols, 3)); g.computeVertexNormals();
  const m = sh(new THREE.Mesh(g, new THREE.MeshStandardMaterial({ vertexColors: true, roughness: rough })), false, true); scene.add(m); return m;
}
/** flat water/pool surface (circle or plane) */
export function water(scene, { r = 5, w = 0, d = 0, y = 0, color = '#2A9DB5', opacity = 0.92, rough = 0.12, emissive = '#000000', ei = 0, pos = [0, 0, 0], map = null }) {
  const geo = w ? new THREE.PlaneGeometry(w, d) : new THREE.CircleGeometry(r, 72); geo.rotateX(-Math.PI / 2);
  const m = new THREE.Mesh(geo, new THREE.MeshPhysicalMaterial({ color, roughness: rough, clearcoat: 1, transparent: opacity < 1, opacity, emissive, emissiveIntensity: ei, map }));
  m.position.set(pos[0], y, pos[2]); m.receiveShadow = true; scene.add(m); return m;
}
/** soft particles (steam, spray, bubbles). update(t) moves them */
export function particles(scene, { n = 200, color = '#FFFFFF', size = 0.6, opacity = 0.35, box = [[-1, 0, -1], [1, 3, 1]], rise = 0.4, spread = 0.2, life = 4 }) {
  const sprite = canvasTex(64, 64, (g) => { const r = g.createRadialGradient(32, 32, 0, 32, 32, 32); r.addColorStop(0, 'rgba(255,255,255,1)'); r.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = r; g.fillRect(0, 0, 64, 64); });
  const pos = new Float32Array(n * 3), seed = [];
  for (let i = 0; i < n; i++) seed.push([Math.random(), Math.random(), Math.random(), Math.random()]);
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  const pts = new THREE.Points(g, new THREE.PointsMaterial({ color, size, map: sprite, transparent: true, opacity, depthWrite: false, sizeAttenuation: true, fog: true }));
  scene.add(pts); const [a, b] = box;
  return { pts, update(t) { for (let i = 0; i < n; i++) { const s = seed[i], k = ((t / life + s[3]) % 1); pos[i * 3] = lerp(a[0], b[0], s[0]) + Math.sin(t * 0.7 + i) * spread * k; pos[i * 3 + 1] = lerp(a[1], b[1], k) * rise / 0.4; pos[i * 3 + 2] = lerp(a[2], b[2], s[1]) + Math.cos(t * 0.5 + i) * spread * k; } g.attributes.position.needsUpdate = true; } };
}
/** height of a set's ground at (x, z) */
const _rc = new THREE.Raycaster();
export function dropY(set, x, z) { _rc.set(V3(x, 80, z), V3(0, -1, 0)); const h = _rc.intersectObject(set.ground, false)[0]; return h ? h.point.y : 0; }
/** put Max at (x, z) on the ground facing angle ry, with a pose */
export function place(set, x, z, ry = 0, pose = {}) { const m = set.max; m.group.visible = true; m.group.position.set(x, dropY(set, x, z), z); m.group.rotation.y = ry; m.pose(pose); return m.group.position.clone(); }
/** a lumpy rock */
export function rock(scene, { s = 0.4, color = '#5B4E45', pos = [0, 0, 0], seed = 1 }) {
  const g = new THREE.IcosahedronGeometry(s, 2), p = g.attributes.position;
  for (let i = 0; i < p.count; i++) { const v = V3(p.getX(i), p.getY(i), p.getZ(i)); const k = 1 + 0.25 * noise3(v.x * 3 + seed, v.y * 3, v.z * 3); v.multiplyScalar(k); v.y *= 0.7; p.setXYZ(i, v.x, v.y, v.z); }
  g.computeVertexNormals(); const m = sh(new THREE.Mesh(g, std(color, 0.9))); m.position.set(pos[0], pos[1] + s * 0.45, pos[2]); scene.add(m); return m;
}
export function tree(scene, { pos = [0, 0, 0], s = 1, leaf = '#3F7A3A', trunk = '#5A4030' }) {
  const g = new THREE.Group(); const tr = sh(new THREE.Mesh(new THREE.CylinderGeometry(0.08 * s, 0.12 * s, 1.6 * s, 8), std(trunk))); tr.position.y = 0.8 * s; g.add(tr);
  for (let i = 0; i < 4; i++) { const b = sh(new THREE.Mesh(new THREE.IcosahedronGeometry(0.6 * s * (1 - i * 0.12), 1), std(leaf, 0.8, { flatShading: true }))); b.position.set(Math.sin(i * 2.3) * 0.35 * s, (1.6 + i * 0.35) * s, Math.cos(i * 2.3) * 0.35 * s); g.add(b); }
  g.position.set(...pos); scene.add(g); return g;
}

// ═════════════ THE EIGHT PLACES ═════════════
/** 8 · Blood Falls: brown dry valley, white glacier cliff, red falls + stain */
export function glacier(E) {
  const W = world(E, { sky: ['#5E9FD8', '#BFDDF2', '#EEF4F8'], fog: '#D9E8F2', sun: '#FFF1DE', sunI: 3.2, sunPos: [-6, 7, 8] });
  W.ground = terrain(W.scene, { h: (x, z) => (z < -6 ? 0 : fbm(x, z, 0.15) * 0.8) + Math.max(0, Math.abs(x) - 18) * 0.4, col: (x, z, y) => C('#7A6150').lerp(C('#A8927C'), clamp(fbm(x, z, 0.4) + 0.5)) });
  const ice = new THREE.Group(); W.scene.add(ice);
  const iceM = std('#BCD3E3', 0.55, { emissive: '#5F86A8', emissiveIntensity: 0.06 });
  const gg = new THREE.BoxGeometry(40, 9, 30, 80, 30, 2), p = gg.attributes.position;
  for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i), z = p.getZ(i); if (z > 14) p.setZ(i, z + noise3(x * 0.4, y * 0.4, 0) * 1.4); if (y > 4) p.setY(i, y + noise3(x * 0.2, 0, z * 0.2) * 0.8); }
  gg.computeVertexNormals(); const gm = sh(new THREE.Mesh(gg, iceM)); gm.position.set(0, 4.5, -22); ice.add(gm);
  const fallTex = canvasTex(64, 256, (g, w, h) => { for (let y = 0; y < h; y += 4) { const l = 110 + Math.random() * 80; g.fillStyle = `rgb(${l + 40},${l * 0.15},${l * 0.12})`; g.fillRect(0, y, w, 4); } }, [1, 2]);
  const fg = new THREE.PlaneGeometry(3.2, 7.2, 12, 24), fp = fg.attributes.position; for (let i = 0; i < fp.count; i++) { const yn = fp.getY(i) / 7.2 + 0.5; fp.setX(i, fp.getX(i) * lerp(1.5, 0.35, yn) + Math.sin(yn * 9) * 0.15); fp.setZ(i, (1 - yn) * (1 - yn) * 2.2); } fg.computeVertexNormals();
  const falls = new THREE.Mesh(fg, new THREE.MeshStandardMaterial({ map: fallTex, color: '#9A3414', roughness: 0.5, emissive: '#3A0E04', emissiveIntensity: 0.12, side: THREE.DoubleSide }));
  falls.position.set(1, 3.4, -6.7); W.scene.add(falls);
  const stain = new THREE.Mesh(new THREE.CircleGeometry(1, 48), new THREE.MeshStandardMaterial({ color: '#A8321F', roughness: 0.6 })); stain.rotation.x = -Math.PI / 2; stain.scale.set(4.2, 3, 1); stain.position.set(1, 0.06, -4.6); W.scene.add(stain);
  const max = host(); max.group.position.set(-3.2, 0, 4); max.group.rotation.y = Math.PI + 0.35; W.scene.add(max.group);
  return { ...W, max, focus: V3(1, 3, -6.7), update(t) { fallTex.offset.y = -t * 0.6; }, look: { aperture: 0.0004, maxblur: 0.006, bloom: 0.15, bloomThreshold: 0.9 } };
}
/** 7 · Lake Hillier: green island, pink lake, white salt rim, blue ocean */
export function pinkLake(E) {
  const W = world(E, { sky: ['#4FA3E3', '#BFE3F6', '#E8F3F7'], fog: '#CFE8F5', far: 140, sunPos: [10, 14, 6] });
  const isl = (x, z) => 1.6 - Math.hypot(x / 26, z / 16) * 1.6 + fbm(x, z, 0.12) * 0.9, lake = (x, z) => Math.hypot((x + 2) / 9, (z - 1) / 4.2);
  W.ground = terrain(W.scene, { size: 140, seg: 220, h: (x, z) => { const i = isl(x, z); return i < 0 ? i * 2 : (lake(x, z) < 1.25 ? lerp(-0.3, i, clamp((lake(x, z) - 0.9) / 0.35)) : i); },
    col: (x, z, y) => { const l = lake(x, z); if (l < 1.12) return C('#F2EFEA'); if (y < 0.15) return C('#E9D7AE'); return C('#2F5E2B').lerp(C('#5C8A3A'), clamp(fbm(x, z, 0.5) + 0.5)); } });
  const pinkTex = canvasTex(256, 256, (g, w, h) => { const r = g.createRadialGradient(128, 128, 10, 128, 128, 128); r.addColorStop(0, '#FF7FB8'); r.addColorStop(1, '#F39AC4'); g.fillStyle = r; g.fillRect(0, 0, w, h); });
  const lk = water(W.scene, { r: 1, y: 0.05, color: '#FF8EC2', opacity: 1, rough: 0.2, map: pinkTex, emissive: '#B83B78', ei: 0.12 }); lk.scale.set(9.4, 1, 4.5); lk.position.set(-2, 0.05, 1);
  const sea = water(W.scene, { w: 400, d: 400, y: -0.02, color: '#1E6FA8', opacity: 1, rough: 0.15 });
  for (let i = 0; i < 40; i++) { const a = i * 2.4, r = 11 + (i % 7) * 1.3; tree(W.scene, { pos: [-2 + Math.cos(a) * r * 1.5, 0.9, 1 + Math.sin(a) * r * 0.6], s: 0.9 + (i % 3) * 0.2, leaf: i % 2 ? '#2E5E2A' : '#3D6E31' }); }
  const glass = new THREE.Group(); const gl = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.075, 0.24, 32, 1, true), new THREE.MeshPhysicalMaterial({ color: '#FFFFFF', transmission: 0.9, roughness: 0.05, transparent: true, opacity: 0.35, side: THREE.DoubleSide })); glass.add(gl);
  const liq = new THREE.Mesh(new THREE.CylinderGeometry(0.085, 0.072, 0.17, 32), std('#FF7FB8', 0.2, { emissive: '#B83B78', emissiveIntensity: 0.15 })); liq.position.y = -0.03; glass.add(liq); W.scene.add(glass);
  const max = host(); W.scene.add(max.group);
  return { ...W, max, glass, focus: V3(-2, 0, 1), update() {}, look: { aperture: 0.001, maxblur: 0.006, bloom: 0.12, bloomThreshold: 0.9 } };
}
/** 6 · Kelimutu: volcano summit with three crater lakes */
export function kelimutu(E) {
  const W = world(E, { sky: ['#78B6E0', '#DCEBF3', '#F4E7CF'], fog: '#DCE8EE', near: 25, far: 120, sunPos: [6, 9, 10] });
  const LK = [[-9, 2, 4.2], [0.5, -4, 4.6], [9.5, 1.5, 4.0]];
  const h = (x, z) => { let y = 4 - Math.hypot(x, z) * 0.09 + fbm(x, z, 0.1) * 1.2; for (const [cx, cz, r] of LK) { const d = Math.hypot(x - cx, z - cz) / r; if (d < 1.6) y = Math.min(y, lerp(-1.5, y, smooth(clamp((d - 0.7) / 0.9)))); } return y; };
  W.ground = terrain(W.scene, { size: 120, seg: 220, h, col: (x, z, y) => { const near = Math.min(...LK.map(([cx, cz, r]) => Math.hypot(x - cx, z - cz) / r)); if (near < 1.45) return C('#9C8F80').lerp(C('#C2B39E'), clamp(fbm(x, z, 0.6) + 0.5)); return C('#3E6B34').lerp(C('#6E8B45'), clamp(fbm(x, z, 0.3) + 0.5)); } });
  const lakes = LK.map(([x, z, r]) => water(W.scene, { r: r * 0.86, y: -0.9, pos: [x, 0, z], color: '#3FD0C9', opacity: 1, rough: 0.4 }));
  const setCols = (a) => lakes.forEach((l, i) => { l.material.color.set(a[i]); });
  setCols(['#2FB7B0', '#2A6FB0', '#8E1D1D']);
  for (let i = 0; i < 50; i++) { const a = i * 2.39996, r = 22 + (i % 9) * 2.2; tree(W.scene, { pos: [Math.cos(a) * r, h(Math.cos(a) * r, Math.sin(a) * r) - 0.1, Math.sin(a) * r], s: 1.1 }); }
  const max = host(); W.scene.add(max.group);
  return { ...W, max, lakes, setCols, LK, h, focus: V3(0, 0, 0), update() {}, look: { aperture: 0.0008, maxblur: 0.006, bloom: 0.12, bloomThreshold: 0.9 } };
}
/** 5 · Grand Prismatic: rainbow spring with steam + boardwalk */
export function prismatic(E) {
  const W = world(E, { sky: ['#6EAEE0', '#D2E7F4', '#F2E6D2'], fog: '#DCE7EE', near: 25, far: 110, sunPos: [7, 10, 5] });
  W.ground = terrain(W.scene, { size: 120, h: (x, z) => fbm(x, z, 0.08) * 0.5 + Math.max(0, Math.hypot(x, z) - 35) * 0.15, col: (x, z) => { const d = Math.hypot(x, z); if (d < 16) return C('#C9762E').lerp(C('#8A5A2E'), clamp((d - 11) / 5)); return C('#C8B79A').lerp(C('#8E9A6A'), clamp((d - 20) / 20)); } });
  const ring = canvasTex(512, 512, (g, w, h) => { const r = g.createRadialGradient(256, 256, 0, 256, 256, 256); [[0, '#1E4FA0'], [0.42, '#2F8FC4'], [0.52, '#7FC6B5'], [0.6, '#E8D04A'], [0.74, '#F09A2E'], [0.88, '#C2562A'], [1, '#8A4A2A']].forEach(([o, c]) => r.addColorStop(o, c)); g.fillStyle = r; g.fillRect(0, 0, w, h); g.globalAlpha = 0.25; for (let i = 0; i < 180; i++) { const a = i / 180 * Math.PI * 2; g.strokeStyle = i % 2 ? '#8A3A1A' : '#F6C24A'; g.lineWidth = 3; g.beginPath(); g.moveTo(256 + Math.cos(a) * 150, 256 + Math.sin(a) * 150); g.lineTo(256 + Math.cos(a) * 256, 256 + Math.sin(a) * 256); g.stroke(); } });
  const spring = water(W.scene, { r: 12, y: 0.04, color: '#FFFFFF', opacity: 1, rough: 0.55, map: ring }); spring.material.clearcoat = 0.2;
  const steam = particles(W.scene, { n: 110, size: 2.4, opacity: 0.07, box: [[-7, 0.6, -7], [7, 9, 7]], life: 7, spread: 1.2 });
  const wood = std('#6B4A32', 0.8); for (let i = 0; i < 18; i++) { const b = sh(new THREE.Mesh(new THREE.BoxGeometry(1.4, 0.08, 1.2), wood)); b.position.set(-14 + i * 1.35, 0.35, 15); W.scene.add(b); }
  const max = host(); max.group.position.set(-3, 0.39, 15); max.group.rotation.y = Math.PI; W.scene.add(max.group);
  return { ...W, max, steam, focus: V3(0, 0, 0), update(t) { steam.update(t); }, look: { aperture: 0.0008, maxblur: 0.006, bloom: 0.08, bloomThreshold: 0.95, exposure: 0.85 } };
}
/** 4 · Fly Geyser: desert, colourful terraced mound, cones spraying */
export function flyGeyser(E) {
  const W = world(E, { sky: ['#5DA7E4', '#CDE6F5', '#F5DFC0'], fog: '#E9DCC8', near: 25, far: 120, sunPos: [9, 8, 5] });
  const mound = (x, z) => Math.max(0, 1 - Math.hypot(x / 5, z / 3.4)) * 2.6 + Math.max(0, 1 - Math.hypot((x - 2.2) / 1.5, z / 1.3)) * 1.6 + Math.max(0, 1 - Math.hypot((x + 1.6) / 1.3, (z + 0.6) / 1.1)) * 1.3;
  W.ground = terrain(W.scene, { size: 120, seg: 240, h: (x, z) => mound(x, z) * 0.55 * (1 + fbm(x, z, 1.5) * 0.08) + fbm(x, z, 0.1) * 0.3,
    col: (x, z, y) => { if (y < 0.25) return C('#CDB894').lerp(C('#A99272'), clamp(fbm(x, z, 0.3) + 0.5)); if (y > 1.25) return C('#4F8A3A').lerp(C('#2F6A2A'), clamp(fbm(x, z, 0.8) + 0.5)); return (Math.floor(y * 7 + fbm(x, z, 0.6) * 1.5) % 2) ? C('#B3402A') : C('#E07B2C'); } });
  water(W.scene, { r: 1, y: 0.28, color: '#5DB7C9', opacity: 0.85, pos: [0, 0, 4.4] }).scale.set(6, 1, 1.6);
  const jets = [[2.2, 0, 0], [-1.6, 0, -0.6], [0.4, 0, 0.3]].map(([x, , z]) => [x, mound(x, z) * 0.55 + 0.1, z]).map(([x, y, z]) => particles(W.scene, { n: 120, size: 0.35, opacity: 0.55, box: [[x - 0.1, y, z - 0.1], [x + 0.1, y + 1.6, z + 0.1]], life: 1.2, spread: 0.4, rise: 0.4 }));
  const steam = particles(W.scene, { n: 90, size: 2, opacity: 0.12, box: [[-3, 1.8, -1.5], [3, 6, 1.5]], life: 5, spread: 1 });
  const max = host(); W.scene.add(max.group);
  return { ...W, max, mound, focus: V3(0, 1.4, 0), update(t) { jets.forEach((j) => j.update(t)); steam.update(t); }, look: { aperture: 0.001, maxblur: 0.006, bloom: 0.12, bloomThreshold: 0.9 } };
}
/** 3 · Dallol: salt crust, neon yellow/green pools, ochre */
export function dallol(E) {
  const W = world(E, { sky: ['#8DB8D8', '#E8E2CE', '#F6E3B8'], fog: '#EFE3C4', near: 15, far: 80, sun: '#FFE8C2', sunI: 2.6, sunPos: [6, 12, 4], hemi: 0.7 });
  const POOLS = [[0, 0, 1.6, '#C9F23A'], [3.2, -1.4, 1.1, '#F2E23A'], [-2.6, -2.2, 1.0, '#6EDB8A'], [1.4, 2.6, 0.8, '#E8F06A'], [-3.6, 1.6, 0.7, '#3FC9A0']];
  const pd = (x, z) => Math.min(...POOLS.map(([px, pz, r]) => Math.hypot(x - px, z - pz) / r));
  W.ground = terrain(W.scene, { size: 90, seg: 240, h: (x, z) => (fbm(x, z, 0.6) * 0.35 + Math.abs(noise3(x * 0.8, 2, z * 0.8)) * 0.4) * clamp(pd(x, z) - 0.9) + 0.3 * clamp(1.6 - pd(x, z)),
    col: (x, z) => { const k = fbm(x, z, 0.35) + 0.5, d = Math.min(...POOLS.map(([px, pz, r]) => Math.hypot(x - px, z - pz) / r)); if (d < 1.5) return C('#F4E04A').lerp(C('#D8A12E'), clamp(d - 1)); return k > 0.62 ? C('#B8742E') : k > 0.45 ? C('#E9D9A8') : C('#F3EEDC'); } });
  const pools = POOLS.map(([x, z, r, c]) => { const w = water(W.scene, { r, y: 0.42, pos: [x, 0, z], color: c, opacity: 0.95, emissive: c, ei: 0.08, rough: 0.5 }); w.material.clearcoat = 0.15; return w; });
  for (let i = 0; i < 26; i++) { const ch = sh(new THREE.Mesh(new THREE.ConeGeometry(0.12 + (i % 3) * 0.05, 0.5 + (i % 4) * 0.2, 7), std(i % 2 ? '#E6C84A' : '#C98A3A', 0.8))); ch.position.set(Math.sin(i * 3.7) * 7, 0.3, Math.cos(i * 2.9) * 5); W.scene.add(ch); }
  const steam = particles(W.scene, { n: 120, size: 1.2, opacity: 0.14, box: [[-4, 0.2, -3], [4, 3, 3]], life: 4, spread: 0.5 });
  const max = host(); W.scene.add(max.group);
  return { ...W, max, pools, focus: V3(0, 0.2, 0), update(t) { steam.update(t); }, look: { aperture: 0.0012, maxblur: 0.008, bloom: 0.1, bloomThreshold: 0.95, exposure: 0.82 } };
}
/** 2 · Boiling River: jungle valley, steaming river */
export function boilingRiver(E) {
  const W = world(E, { sky: ['#9CC4D8', '#DCE8DF', '#E9EEDC'], fog: '#D8E4DA', near: 10, far: 60, sun: '#FFF0D2', sunI: 2.8, sunPos: [4, 10, 6], hemi: 1.1 });
  const bank = (x, z) => Math.abs(x + Math.sin(z * 0.18) * 2.2);
  W.ground = terrain(W.scene, { size: 100, seg: 220, h: (x, z) => { const b = bank(x, z); return b < 3 ? -0.6 + b * 0.05 : -0.45 + (b - 3) * 0.5 + fbm(x, z, 0.3) * 0.6; }, col: (x, z) => { const b = bank(x, z); return b < 3.4 ? C('#6E6458') : C('#4E6B33').lerp(C('#6E5A3A'), clamp(fbm(x, z, 0.5) + 0.3)); } });
  const flow = canvasTex(256, 256, (g, w, h) => { g.fillStyle = '#7FA9A0'; g.fillRect(0, 0, w, h); for (let i = 0; i < 90; i++) { g.fillStyle = `rgba(235,245,240,${0.15 + Math.random() * 0.25})`; g.fillRect(Math.random() * w, Math.random() * h, 30 + Math.random() * 60, 2); } }, [1, 8]);
  const riv = new THREE.Mesh(new THREE.PlaneGeometry(6.4, 100, 20, 200), new THREE.MeshPhysicalMaterial({ map: flow, color: '#B8D8CF', roughness: 0.15, clearcoat: 1 }));
  riv.rotation.x = -Math.PI / 2; const rp = riv.geometry.attributes.position; for (let i = 0; i < rp.count; i++) { const z = -rp.getY(i); rp.setX(i, rp.getX(i) - Math.sin(z * 0.18) * 2.2); } riv.position.y = -0.38; W.scene.add(riv);
  const steam = particles(W.scene, { n: 320, size: 2.4, opacity: 0.2, box: [[-3, -0.3, -30], [3, 4, 20]], life: 5, spread: 0.8 });
  for (let i = 0; i < 70; i++) { const z = -40 + (i % 35) * 2.3, side = i < 35 ? 1 : -1, x = -Math.sin(z * 0.18) * 2.2 + side * (5 + (i * 7 % 5)); tree(W.scene, { pos: [x, (bank(x, z) - 3) * 0.5 - 0.45, z], s: 1.4 + (i % 4) * 0.3, leaf: ['#2F5E2A', '#3E7334', '#28502A'][i % 3] }); }
  for (let i = 0; i < 14; i++) rock(W.scene, { s: 0.3 + (i % 3) * 0.15, color: '#5E564C', pos: [-Math.sin((i * 3 - 10) * 0.18) * 2.2 + Math.sin(i * 5) * 2.5, -0.55, i * 3 - 10], seed: i });
  const max = host(); W.scene.add(max.group);
  return { ...W, max, bank, focus: V3(0, 0, 0), update(t) { flow.offset.y = t * 0.12; steam.update(t); }, look: { aperture: 0.0012, maxblur: 0.008, bloom: 0.1, bloomThreshold: 0.92 } };
}
/** 1 · Racetrack Playa: cracked flat playa, mountains, rocks with trails, optional pond + ice */
export function racetrack(E) {
  const W = world(E, { sky: ['#5E9ED6', '#CFE2F0', '#F2DFC4'], fog: '#E6DCCB', near: 25, far: 140, sun: '#FFE0B4', sunI: 3.6, sunPos: [-8, 7, 6] });
  const mud = canvasTex(1024, 1024, (g, w, h) => { g.fillStyle = '#D9CBB0'; g.fillRect(0, 0, w, h); g.strokeStyle = 'rgba(120,100,75,0.55)'; g.lineWidth = 2; for (let i = 0; i < 260; i++) { let x = Math.random() * w, y = Math.random() * h; g.beginPath(); g.moveTo(x, y); for (let k = 0; k < 4; k++) { x += (Math.random() - 0.5) * 90; y += (Math.random() - 0.5) * 90; g.lineTo(x, y); } g.stroke(); } }, [24, 24]);
  const ground = new THREE.Mesh(new THREE.PlaneGeometry(200, 200), new THREE.MeshStandardMaterial({ map: mud, roughness: 0.95 })); ground.rotation.x = -Math.PI / 2; ground.receiveShadow = true; W.scene.add(ground);
  W.ground = terrain(W.scene, { size: 200, seg: 160, h: (x, z) => { const d = Math.hypot(x, z * 1.3); return d < 45 ? -0.2 : (d - 45) * 0.35 + fbm(x, z, 0.05) * 6; }, col: (x, z, y) => C('#8A6E55').lerp(C('#6A5848'), clamp(y / 12)) });
  const RK = [[0, 0, 0.45, -0.5], [-4, -3, 0.35, -0.7], [3.5, -5, 0.3, -0.3], [-1.5, -9, 0.4, -0.6], [5.5, 1.5, 0.28, -0.9]];
  const rocks = RK.map(([x, z, s, a], i) => ({ m: rock(W.scene, { s, pos: [x, 0, z], seed: i + 2, color: '#4A4038' }), x, z, a }));
  const trailM = new THREE.MeshStandardMaterial({ color: '#9C8868', roughness: 1 });
  const trails = rocks.map(({ x, z, a }, i) => { const len = 6 + i * 2.2; const t = new THREE.Mesh(new THREE.PlaneGeometry(0.32, len), trailM); t.rotation.x = -Math.PI / 2; t.rotation.z = a; t.position.set(x - Math.sin(a) * len / 2 * -1, 0.012, z + Math.cos(a) * len / 2); W.scene.add(t); return t; });
  const pond = water(W.scene, { w: 120, d: 120, y: 0.05, color: '#9FC6D6', opacity: 0.55 }); pond.visible = false;
  const iceM = new THREE.MeshPhysicalMaterial({ color: '#CFEFFF', roughness: 0.1, transparent: true, opacity: 0.8, clearcoat: 1, emissive: '#5FA8D0', emissiveIntensity: 0.12 });
  const ice = []; for (let i = 0; i < 9; i++) { const p = new THREE.Mesh(new THREE.BoxGeometry(3 + (i % 3), 0.05, 2.5 + (i % 2)), iceM); p.position.set(-6 + (i % 3) * 4.2, 0.12, -6 + Math.floor(i / 3) * 3.4); p.rotation.y = i * 0.4; p.visible = false; W.scene.add(p); ice.push(p); }
  const max = host(); W.scene.add(max.group);
  return { ...W, max, rocks, trails, pond, ice, focus: V3(0, 0.3, 0), update() {}, look: { aperture: 0.001, maxblur: 0.006, bloom: 0.1, bloomThreshold: 0.92 } };
}
/** dark "lab" / cutaway stage for macro + underground explanations */
export function lab(E) {
  const scene = new THREE.Scene(); scene.background = grad([[0, '#14202A'], [1, '#05090D']]);
  scene.add(new THREE.HemisphereLight('#BFE6FF', '#0A0F14', 0.9)); const k = new THREE.DirectionalLight('#FFFFFF', 2.2); k.position.set(3, 5, 4); scene.add(k);
  const slab = new THREE.Mesh(new THREE.CylinderGeometry(6, 6, 0.2, 64), std('#1C2830', 0.6)); slab.position.y = -0.1; scene.add(slab);
  return { scene, key: k, focus: V3(0, 0.6, 0), update() {}, look: { aperture: 0.002, maxblur: 0.01, bloom: 0.3, bloomThreshold: 0.6, vignette: 0.5 } };
}
/** layered ground cutaway (for brine under ice, faults under the river, vents under lakes) */
export function cutaway(scene, { layers = [['#7A6A58', 1.2], ['#5E4F42', 1.4], ['#3E342D', 1.8]], w = 6, d = 2.4, top = 0 } = {}) {
  const g = new THREE.Group(); let y = top;
  for (const [c, hgt] of layers) { const b = new THREE.Mesh(new THREE.BoxGeometry(w, hgt, d), std(c, 0.9)); b.position.y = y - hgt / 2; g.add(b); y -= hgt; }
  scene.add(g); return g;
}

// ═════════════ shot DSL ═════════════
/** run(E, views): one shot per view, starting just before its line (or on a word). view = { line, word?, set, a, b, la, lb?, note, upd?(lt,d,t), over?(lt,d,t), fov?, cues? } */
export function run(E, views, { badge = null } = {}) {
  const S = [], CUES = [], cam = camera(32);
  const at = (v) => (v.word ? Wd(v.word, v.line) - 0.08 : v.line === 0 ? 0 : L(v.line) - 0.08);
  views.forEach((v, i) => {
    const st = at(v);
    S.push({ id: `S${String(i + 1).padStart(2, '0')}`, at: st, note: v.note || '', draw(lt, d, t, blit) {
      const k = smooth(clamp(lt / d)), set = v.set;
      set.update && set.update(t); v.upd && v.upd(lt, d, t, k);
      cam.fov = v.fov || 32; cam.updateProjectionMatrix();
      const pos = V3(...v.a).lerp(V3(...(v.b || v.a)), k), look = V3(...v.la).lerp(V3(...(v.lb || v.la)), k);
      if (v.shakeAt != null) { const [sx, sy] = shake(lt - v.shakeAt, 0.06); pos.x += sx; pos.y += sy; }
      cam.position.copy(pos); cam.lookAt(look);
      E.render(set.scene, cam, { ...set.look, ...(v.look || {}), focus: v.focusDist || pos.distanceTo(v.focus ? V3(...v.focus) : look) }); blit();
      if (badge && v.badge) badgeCard(badge[0], badge[1], badge[2], lt);
      v.over && v.over(lt, d, t, k, cam);
    } });
    if (i > 0 && views[i - 1].set !== v.set) CUES.push({ t: +st.toFixed(3), type: 'whoosh', gain: 0.5 });
    (v.cues || []).forEach(([type, dt, o]) => CUES.push({ t: +(st + dt).toFixed(3), type, ...(o || {}) }));
  });
  return { shots: S, cues: CUES };
}
/** countdown badge: big "#8" + place name + where, top-left third */
export function badgeCard(num, name, where, lt) {
  const k = backOut(seg(lt, 0.1, 0.55)), out = 1 - seg(lt, 3.6, 4.0); if (k <= 0 || out <= 0) return;
  ctx.save(); ctx.globalAlpha = out; ctx.translate(110, 120); ctx.scale(k, k);
  ctx.font = '900 150px Inter'; const nx = ctx.measureText(`#${num}`).width + 30; ctx.font = '900 54px Inter'; const nw = ctx.measureText(name).width; ctx.font = '700 38px Inter'; const ww = ctx.measureText(where).width;
  ctx.fillStyle = 'rgba(10,12,16,0.78)'; ctx.beginPath(); ctx.roundRect(-30, -40, nx + Math.max(nw, ww) + 70, 210, 28); ctx.fill();
  ctx.font = '900 150px Inter'; ctx.fillStyle = '#FFD43B'; ctx.textBaseline = 'top'; ctx.fillText(`#${num}`, 0, -22);
  ctx.font = '900 54px Inter'; ctx.fillStyle = '#FFFFFF'; ctx.fillText(name, nx, 8);
  ctx.font = '700 38px Inter'; ctx.fillStyle = '#BFD3E0'; ctx.fillText(where, nx, 84);
  ctx.restore();
}
/** fact pill on the free side (x ~1500 right third or ~420 left third), y 160-760 */
export const fact = (text, x, y, lt, from = 0.25, col = '#FFFFFF', size = 52) => pill(text, x, y, backOut(seg(lt, from, from + 0.35)), col, 'rgba(10,12,16,0.82)', size);
export const tag = (text, x, y, tx, ty, lt, from = 0.3) => label(text, x, y, tx, ty, backOut(seg(lt, from, from + 0.35)));
export function screenOf(p, cam) { const v = p.clone().project(cam); return [(v.x + 1) / 2 * 1920, (1 - v.y) / 2 * 1080]; }
export { THREE, lerp, clamp, seg, smooth, backOut };
