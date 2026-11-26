// DevOps Genius Zone channel host "Max": the SAME 3D presenter in every Deep Dive Short.
// Built on the style's Human, with a proper haircut (side part + volume + fade), trimmed beard and moustache,
// thicker brows, and the channel hoodie (purple, lime drawstrings, hood around the neck).
//   import { host } from './core/host.js';  const max = host();  scene.add(max.group);
//   max is a normal Human: pose(), walk(), head, spine, arm, eyes, lids, setBodyMaterial() (x-ray keeps the head).
//   host({ xray: true }) -> body already in x-ray glass is NOT done here: call max.setBodyMaterial(SETS.xrayMaterial()) as usual.
import * as THREE from 'three';
import { sphere, ellipsoid, capsule, torus, smin, smax, ssub, noise3, mesh, rgb } from './sdf.js';
import { Human, SKIN_MAT } from './human.js';

export const HOST_LOOK = { skin: '#C98A68', shirt: '#6A4CF0', pants: '#262A3D', shoes: '#F2F2F2', hair: '#1C1218', iris: '#3B2414' };
const cache = new Map();
const once = (k, fn) => { if (!cache.has(k)) cache.set(k, fn()); return cache.get(k); };

export function host(o = {}) {
  const h = new Human({ ...HOST_LOOK, ...o });
  const HA = rgb(HOST_LOOK.hair), LIME = rgb('#C6FF3D'), HOOD = rgb('#5236D8');

  // 1) drop the stock hair (second sculpted part on the head) and sculpt a real haircut
  const headParts = h.parts.filter((p) => p.parent === h.head);
  if (headParts[1]) { h.head.remove(headParts[1]); h.parts.splice(h.parts.indexOf(headParts[1]), 1); }
  const hairMat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.9, metalness: 0 });
  const addHead = (geo, mat = hairMat) => { const m = new THREE.Mesh(geo, mat); m.castShadow = true; h.head.add(m); h.parts.push(m); m.userData.hair = true; return m; };

  addHead(once('hair', () => mesh((p) => {
    let d = ellipsoid(p, [0, 0.166, -0.01], [0.1165, 0.137, 0.128]);
    // hairline: forehead line high in front, temples, down to the nape at the back; ears stay free
    const front = 0.205 - 0.03 * Math.min(1, Math.abs(p[0]) / 0.09);
    const line = p[2] > 0.0 ? 0.11 + (front - 0.11) * Math.min(1, p[2] / 0.09) : 0.11 - 0.07 * Math.min(1, -p[2] / 0.1);
    d = smax(d, -(p[1] - line), 0.012);
    d = ssub(d, ellipsoid(p, [0.118, 0.105, -0.005], [0.03, 0.05, 0.04]), 0.01);   // around the ears
    d = ssub(d, ellipsoid(p, [-0.118, 0.105, -0.005], [0.03, 0.05, 0.04]), 0.01);
    d = smin(d, ellipsoid(p, [0.012, 0.252, 0.03], [0.09, 0.036, 0.085]), 0.03);  // a little volume on top
    d = smin(d, ellipsoid(p, [0.04, 0.228, 0.096], [0.055, 0.022, 0.026]), 0.025);  // swept front
    d = ssub(d, capsule(p, [-0.042, 0.29, 0.09], [-0.048, 0.29, -0.06], 0.005), 0.007); // side part
    d += 0.0028 * noise3(p[0] * 70, p[1] * 20, p[2] * 70);                          // combed strands
    return d;
  }, [[-0.16, 0.0, -0.17], [0.16, 0.34, 0.17]], 0.0036, () => HA)));

  // 2) brows, trimmed beard, moustache
  addHead(once('face-hair', () => mesh((p) => {
    let d = 1;
    for (const s of [-1, 1]) d = Math.min(d, capsule(p, [s * 0.018, 0.157, 0.121], [s * 0.066, 0.163, 0.107], 0.0085, 0.006));
    let jaw = smin(ellipsoid(p, [0, 0.072, 0.03], [0.0995, 0.0875, 0.0975]), ellipsoid(p, [0, 0.018, 0.058], [0.0485, 0.0385, 0.0435]), 0.04);
    jaw = smax(jaw, p[1] - (0.074 - 0.35 * Math.max(0, 0.05 - Math.abs(p[0]))), 0.014);  // cheek line (low, trimmed)
    jaw = smax(jaw, -(p[2] + 0.01), 0.01);                                              // front half only
    jaw = ssub(jaw, ellipsoid(p, [0, 0.041, 0.115], [0.027, 0.0095, 0.03]), 0.004);      // keep the lips free
    jaw += 0.0005 * noise3(p[0] * 120, p[1] * 120, p[2] * 120);
    d = Math.min(d, jaw);
    d = Math.min(d, capsule(p, [-0.028, 0.053, 0.114], [0.028, 0.053, 0.114], 0.0052));   // moustache
    return d;
  }, [[-0.14, -0.04, -0.03], [0.14, 0.2, 0.16]], 0.0022, () => HA)));

  // 3) hoodie details on the chest: hood around the neck + lime drawstrings
  const addSpine = (geo) => { const m = new THREE.Mesh(geo, h.mat); m.castShadow = true; h.spine.add(m); h.parts.push(m); return m; };
  addSpine(once('hood', () => mesh((p) => {
    return torus(p, [0, 0.488, 0.006], 0.066, 0.0095);   // ribbed hoodie collar around the neck
  }, [[-0.19, 0.42, -0.19], [0.19, 0.6, 0.13]], 0.005, () => HOOD)));
  addSpine(once('strings', () => mesh((p) => {
    let d = 1;
    for (const s of [-1, 1]) {
      d = Math.min(d, capsule(p, [s * 0.026, 0.486, 0.072], [s * 0.03, 0.42, 0.116], 0.0046));
      d = Math.min(d, capsule(p, [s * 0.03, 0.42, 0.116], [s * 0.034, 0.335, 0.127], 0.0046));
      d = Math.min(d, sphere(p, [s * 0.034, 0.33, 0.127], 0.009));
    }
    return d;
  }, [[-0.07, 0.3, 0.05], [0.07, 0.5, 0.15]], 0.003, () => LIME)));

  // 4) long hoodie sleeves: recolour each forearm down to the wrist (hand stays skin), with a darker cuff
  const SH = rgb(HOST_LOOK.shirt), CUFF = rgb('#4A30C8');
  for (const k of ['L', 'R']) {
    const m = h.parts.find((q) => q.parent === h.arm[k].el); if (!m) continue;
    const g = m.geometry.clone(), P = g.attributes.position, C = g.attributes.color;
    for (let i = 0; i < P.count; i++) { const y = P.getY(i); if (y > -0.212) C.setXYZ(i, ...SH); else if (y > -0.236) C.setXYZ(i, ...CUFF); }
    C.needsUpdate = true; m.geometry = g;
  }
  // upper arm: the stock sculpt is skin above the sleeve line? recolour all of it to the hoodie
  for (const k of ['L', 'R']) {
    const m = h.parts.find((q) => q.parent === h.arm[k].sh); if (!m) continue;
    const g = m.geometry.clone(), C = g.attributes.color; for (let i = 0; i < C.count; i++) C.setXYZ(i, ...SH); C.needsUpdate = true; m.geometry = g;
  }
  // hair keeps its matte material in x-ray / night looks only when the head is untouched
  const setAll = h.setAllMaterial.bind(h); h.setAllMaterial = (mat) => setAll(mat);
  h.isHost = true;
  return h;
}
