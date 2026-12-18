// How Things Run presenters (2026-12-18): more realistic, likeable hosts on the style's Human body.
// A detailed sculpted head (real proportions: smaller eyes at mid-head, a proper nose bridge/tip/nostrils, lips,
// cheekbones, jaw, ears), iris texture + catchlight, eyelashes, movable brows, light stubble (Jake), long hair (Mia).
//   import { presenter } from './core/presenter.js';
//   const jake = presenter('jake');  // or presenter('mia')
//   jake is a normal Human: pose({ head, spine, lid, look, ... }), walk(), spine, head, setBodyMaterial() (x-ray keeps the head)
//   extra: jake.brows(raise, frown)  raise -1..1 (1 = surprised), frown 0..1 (worried / focused)
import * as THREE from 'three';
import { sphere, ellipsoid, capsule, smin, smax, ssub, noise3, mesh, rgb } from './sdf.js';
import { Human } from './human.js';

export const LOOKS = {
  jake: { skin: '#D9A07E', shirt: '#B9532E', pants: '#2C3A56', shoes: '#ECECEC', hair: '#4A3020', iris: '#3E6A8A', lip: '#B9706A', fem: false },
  mia: { skin: '#C98E6E', shirt: '#2E8C86', pants: '#2A2D3A', shoes: '#F2F2F2', hair: '#2B1B14', iris: '#5A3A22', lip: '#B4584F', fem: true, scale: 0.95 },
};
const sst = (a, b, x) => { const t = Math.max(0, Math.min(1, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
const mix = (a, b, k) => [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k, a[2] + (b[2] - a[2]) * k];
const cache = new Map();
const once = (k, fn) => { if (!cache.has(k)) cache.set(k, fn()); return cache.get(k); };

// eye geometry (head-local): centres
const EX = 0.034, EY = 0.15, EZ = 0.09, ER = 0.0152;

function headSDF(fem) {
  const jw = fem ? 0.9 : 1;                                     // jaw width factor
  return (p) => {
    let d = ellipsoid(p, [0, 0.172, -0.012], [0.09, 0.1, 0.102]);                                   // cranium
    d = smin(d, ellipsoid(p, [0, 0.118, 0.036], [0.08 * jw, 0.07, 0.07]), 0.035);                  // face mass
    for (const s of [-1, 1]) {
      d = smin(d, capsule(p, [s * 0.064 * jw, 0.1, 0.01], [s * 0.024, 0.062, 0.075], fem ? 0.024 : 0.028), 0.03);   // jaw line
      d = smin(d, ellipsoid(p, [s * 0.047, 0.13, 0.071], [0.022, 0.015, 0.02]), 0.018);           // cheekbone
      d = smin(d, capsule(p, [s * 0.012, 0.168, 0.098], [s * 0.05, 0.167, 0.086], fem ? 0.008 : 0.0105), 0.014);      // brow ridge
      d = ssub(d, sphere(p, [s * EX, EY, EZ + 0.003], 0.018), 0.006);                             // eye socket
      // ear
      let e = ellipsoid(p, [s * 0.09, 0.145, -0.004], [0.011, 0.027, 0.018]);
      e = ssub(e, ellipsoid(p, [s * 0.097, 0.145, 0.0], [0.006, 0.018, 0.011]), 0.004);
      d = smin(d, e, 0.008);
    }
    // nose: bridge, tip, wings
    d = smin(d, capsule(p, [0, 0.145, 0.102], [0, 0.118, 0.12], 0.0075, 0.0095), 0.012);
    d = smin(d, sphere(p, [0, 0.114, 0.12], fem ? 0.0105 : 0.0118), 0.01);
    for (const s of [-1, 1]) d = smin(d, ellipsoid(p, [s * 0.0135, 0.111, 0.11], [0.0085, 0.0072, 0.0085]), 0.007);
    // mouth area, lips, chin
    d = smin(d, ellipsoid(p, [0, 0.088, 0.093], [0.03, 0.02, 0.02]), 0.02);
    d = smin(d, ellipsoid(p, [0, 0.0915, 0.109], [0.022, fem ? 0.0066 : 0.0055, 0.0085]), 0.006);   // upper lip
    d = smin(d, ellipsoid(p, [0, 0.0805, 0.106], [0.019, fem ? 0.0075 : 0.0065, 0.0095]), 0.006);   // lower lip
    d = ssub(d, capsule(p, [-0.021, 0.0865, 0.116], [0.021, 0.0865, 0.116], 0.0016), 0.002);         // mouth line
    d = ssub(d, ellipsoid(p, [0, 0.1, 0.114], [0.0035, 0.005, 0.003]), 0.003);                     // philtrum
    d = smin(d, ellipsoid(p, [0, 0.062, 0.088], [fem ? 0.02 : 0.025, 0.019, 0.021]), 0.018);         // chin
    d = smin(d, capsule(p, [0, -0.05, -0.012], [0, 0.07, -0.004], fem ? 0.04 : 0.046), 0.035);      // neck
    return d;
  };
}
function headColor(L) {
  const S = rgb(L.skin), LIP = rgb(L.lip), BL = mix(S, rgb('#D9776A'), 0.35), DK = mix(S, rgb('#3A2A22'), 0.42);
  return (p) => {
    let c = S;
    const cheek = Math.exp(-(((Math.abs(p[0]) - 0.045) / 0.02) ** 2 + ((p[1] - 0.118) / 0.018) ** 2));
    c = mix(c, BL, 0.35 * cheek);
    const lips = Math.exp(-((p[0] / 0.021) ** 2 + ((p[1] - 0.086) / 0.0095) ** 2)) * sst(0.098, 0.105, p[2]);
    c = mix(c, LIP, 0.85 * Math.min(1, lips * 1.6));
    if (!L.fem) {                                                                                    // light stubble on jaw, chin, upper lip
      const jaw = sst(0.122, 0.104, p[1]) * sst(0.0, 0.03, p[2]) * (1 - Math.min(1, lips * 2));
      c = mix(c, DK, 0.55 * jaw * (0.75 + 0.25 * noise3(p[0] * 600, p[1] * 600, p[2] * 600)));
    }
    return c;
  };
}
function hairSDF(fem) {
  return (p) => {
    let d = ellipsoid(p, [0, 0.182, -0.014], [0.096, 0.104, 0.108]);
    const front = Math.max(0, Math.min(1, (p[2] + 0.02) / 0.1));
    const line = (fem ? 0.165 : 0.172) + 0.03 * front - (fem ? 0.0 : 0.035 * (1 - front));           // hairline
    d = smax(d, -(p[1] - line), 0.012);
    if (!fem) {
      d = smin(d, ellipsoid(p, [0.01, 0.248, 0.025], [0.08, 0.026, 0.08]), 0.03);                  // textured top, swept
      d = smin(d, ellipsoid(p, [0.025, 0.238, 0.075], [0.05, 0.018, 0.028]), 0.02);
            d += 0.0022 * noise3(p[0] * 90, p[1] * 40, p[2] * 90);
    } else {
      d = smin(d, ellipsoid(p, [-0.012, 0.255, 0.02], [0.085, 0.024, 0.082]), 0.03);                  // volume, side part
      d = smin(d, ellipsoid(p, [0, 0.085, -0.06], [0.094, 0.14, 0.055]), 0.04);                     // long hair down the back
      for (const s of [-1, 1]) d = smin(d, capsule(p, [s * 0.088, 0.2, 0.03], [s * 0.083, 0.02, 0.0], 0.016, 0.02), 0.03);   // strands framing the face
      d = ssub(d, ellipsoid(p, [0, 0.12, 0.07], [0.074, 0.14, 0.07]), 0.01);                        // keep the face clear
      d += 0.0015 * noise3(p[0] * 30, p[1] * 120, p[2] * 30);
    }
    return d;
  };
}
function irisTex(col) {
  return once('iris' + col, () => {
    const c = document.createElement('canvas'); c.width = c.height = 128; const g = c.getContext('2d');
    const base = new THREE.Color(col), dk = base.clone().multiplyScalar(0.45), lt = base.clone().lerp(new THREE.Color('#E8D9B0'), 0.35);
    const gr = g.createRadialGradient(64, 64, 10, 64, 64, 64); gr.addColorStop(0, '#' + lt.getHexString()); gr.addColorStop(0.55, '#' + base.getHexString()); gr.addColorStop(0.92, '#' + dk.getHexString()); gr.addColorStop(1, '#151010');
    g.fillStyle = gr; g.fillRect(0, 0, 128, 128);
    for (let i = 0; i < 90; i++) { const a = (i / 90) * Math.PI * 2; g.strokeStyle = `rgba(${i % 2 ? 255 : 0},${i % 2 ? 240 : 0},${i % 2 ? 200 : 0},0.12)`; g.lineWidth = 1.5; g.beginPath(); g.moveTo(64 + Math.cos(a) * 14, 64 + Math.sin(a) * 14); g.lineTo(64 + Math.cos(a) * 60, 64 + Math.sin(a) * 60); g.stroke(); }
    g.fillStyle = '#060504'; g.beginPath(); g.arc(64, 64, 19, 0, Math.PI * 2); g.fill();
    const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
  });
}

export function presenter(name = 'jake', o = {}) {
  const L = { ...LOOKS[name], ...o };
  const h = new Human({ ...L, face: false });
  // drop the stock head meshes, then build the detailed head
  for (const m of h.parts.filter((p) => p.parent === h.head)) { h.head.remove(m); h.parts.splice(h.parts.indexOf(m), 1); }
  const add = (geo, mat) => { const m = new THREE.Mesh(geo, mat); m.castShadow = true; m.receiveShadow = true; h.head.add(m); h.parts.push(m); return m; };
  const skin = new THREE.MeshPhysicalMaterial({ vertexColors: true, roughness: 0.48, sheen: 0.45, sheenRoughness: 0.6, sheenColor: new THREE.Color('#ffcbb0'), clearcoat: 0.06, clearcoatRoughness: 0.6 });
  add(once('head' + name + L.skin, () => mesh(headSDF(L.fem), [[-0.115, -0.06, -0.125], [0.115, 0.29, 0.145]], 0.0024, headColor(L))), skin);
  const hairM = new THREE.MeshStandardMaterial({ color: L.hair, roughness: 0.7 });
  add(once('hair' + name, () => mesh(hairSDF(L.fem), [[-0.12, L.fem ? -0.07 : 0.1, -0.13], [0.12, 0.31, 0.13]], 0.003)), hairM).userData.hair = true;
  // eyes
  const white = new THREE.MeshPhysicalMaterial({ color: '#F4EFEA', roughness: 0.15, clearcoat: 1, clearcoatRoughness: 0.05 });
  const irisM = new THREE.MeshStandardMaterial({ map: irisTex(L.iris), roughness: 0.25 });
  const lidM = new THREE.MeshPhysicalMaterial({ color: L.skin, roughness: 0.5, sheen: 0.4, sheenColor: new THREE.Color('#ffcbb0') });
  const lashM = new THREE.MeshStandardMaterial({ color: '#141010', roughness: 0.6 });
  h.eyes = []; h.lids = [];
  for (const s of [-1, 1]) {
    const e = new THREE.Group(); e.position.set(s * EX, EY, EZ); h.head.add(e); h.eyes.push(e);
    e.add(new THREE.Mesh(new THREE.SphereGeometry(ER, 32, 24), white));
    const ir = new THREE.Mesh(new THREE.CircleGeometry(ER * 0.56, 40), irisM); ir.position.z = ER * 0.985; e.add(ir);
    const hl = new THREE.Mesh(new THREE.CircleGeometry(ER * 0.09, 12), new THREE.MeshBasicMaterial({ color: '#FFFFFF' })); hl.position.set(ER * 0.18, ER * 0.2, ER * 1.0); e.add(hl);
    const lid = new THREE.Mesh(new THREE.SphereGeometry(ER * 1.07, 32, 16, 0, Math.PI * 2, 0, Math.PI * 0.45), lidM); lid.position.set(s * EX, EY, EZ); lid.rotation.x = 0.12; h.head.add(lid); h.lids.push(lid);
    const lash = new THREE.Mesh(new THREE.TorusGeometry(ER * 1.08, L.fem ? 0.0012 : 0.0008, 6, 24, Math.PI * 0.9), lashM); lash.rotation.set(Math.PI / 2 - 0.05, 0, Math.PI * 0.05); lash.position.set(0, 0, 0); lash.rotation.order = 'YXZ';
    const lashPivot = new THREE.Group(); lashPivot.rotation.x = Math.PI * 0.45; lashPivot.add(lash); lid.add(lashPivot);
    const low = new THREE.Mesh(new THREE.SphereGeometry(ER * 1.06, 32, 16, 0, Math.PI * 2, Math.PI * 0.66, Math.PI * 0.34), lidM); low.rotation.x = -0.25; low.position.copy(lid.position); h.head.add(low);
  }
  // brows (separate, so they move)
  const browM = new THREE.MeshStandardMaterial({ color: L.hair, roughness: 0.8 });
  const browGeo = once('brow' + L.fem, () => mesh((p) => capsule(p, [-0.017, 0, 0], [0.017, L.fem ? 0.003 : 0.001, -0.004], L.fem ? 0.0028 : 0.0038, L.fem ? 0.0016 : 0.0026), [[-0.025, -0.008, -0.012], [0.025, 0.01, 0.008]], 0.0012));
  const bro = [];
  for (const s of [-1, 1]) { const b = new THREE.Mesh(browGeo, browM); b.scale.x = s; b.position.set(s * 0.034, 0.172, 0.11); b.rotation.y = s * 0.25; h.head.add(b); bro.push(b); }
  h.brows = (raise = 0, frown = 0) => bro.forEach((b, i) => { const s = i ? 1 : -1; b.position.y = 0.172 + 0.006 * raise - 0.002 * frown; b.rotation.z = s * (-0.08 * raise + 0.22 * frown) * -1; });
  h.brows(0.1, 0);
  h.head.scale.setScalar(1.08);
  return h;
}
