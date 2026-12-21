// Ch 6 · #3 Dallol, the place with no life
import * as P from './core/places.js';
const { THREE, V3, fact, tag, screenOf, seg, lerp } = P;

export function buildShots(E) {
  const D = P.dallol(E), LB = P.lab(E), lab = LB.scene;
  const grp = (n) => { const g = new THREE.Group(); g.name = n; lab.add(g); return g; };
  const show = (...names) => lab.children.forEach((c) => { if (c.name) c.visible = names.includes(c.name); });
  const bub = P.particles(D.scene, { n: 60, color: '#FFFFE0', size: 0.12, opacity: 0.8, box: [[-1, 0.43, -1], [1, 0.6, 1]], life: 0.8, spread: 0.1 });
  // lab: beaker of Dallol brine + salt; a microscope view with nothing alive; iron turning to rust
  const beaker = grp('beaker');
  const glass = new THREE.Mesh(new THREE.CylinderGeometry(0.7, 0.7, 1.6, 48, 1, true), new THREE.MeshPhysicalMaterial({ color: '#FFFFFF', transparent: true, opacity: 0.25, roughness: 0.05, side: THREE.DoubleSide })); glass.position.y = 0.8; beaker.add(glass);
  const liq = new THREE.Mesh(new THREE.CylinderGeometry(0.66, 0.66, 1.1, 48), new THREE.MeshStandardMaterial({ color: '#C9F23A', emissive: '#6A8A10', emissiveIntensity: 0.3, transparent: true, opacity: 0.85 })); liq.position.y = 0.56; beaker.add(liq);
  for (let i = 0; i < 14; i++) { const c = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.16, 0.16), new THREE.MeshStandardMaterial({ color: '#F6F2E6', roughness: 0.3 })); c.position.set(1.2 + Math.sin(i * 2.1) * 0.4, 0.08, 0.3 + Math.cos(i * 2.1) * 0.4); c.rotation.y = i; beaker.add(c); }
  const iron = grp('iron'); const ironBalls = []; for (let i = 0; i < 60; i++) { const s = new THREE.Mesh(new THREE.SphereGeometry(0.09, 16, 12), new THREE.MeshStandardMaterial({ color: '#C9E23A', roughness: 0.5 })); const a = i * 2.39996, r = Math.sqrt(i) * 0.13; s.position.set(Math.cos(a) * r, 0.2 + Math.abs(Math.sin(i)) * 0.25, Math.sin(a) * r); iron.add(s); ironBalls.push(s); }
  const o2 = []; for (let i = 0; i < 16; i++) { const g = new THREE.Group(); for (const s of [-1, 1]) { const b = new THREE.Mesh(new THREE.SphereGeometry(0.06, 12, 8), new THREE.MeshStandardMaterial({ color: '#FF5A5A' })); b.position.x = s * 0.055; g.add(b); } iron.add(g); o2.push(g); }
  const rust = (k) => { ironBalls.forEach((b, i) => b.material.color.set('#C9E23A').lerp(new THREE.Color('#8A3A14'), P.clamp(k * 1.6 - (i % 10) * 0.06))); o2.forEach((g, i) => { const a = i * 0.9; g.position.set(Math.cos(a) * lerp(2.2, 0.7, k), lerp(1.6, 0.5, k) + Math.sin(i) * 0.2, Math.sin(a) * lerp(2.2, 0.7, k)); g.rotation.z = i + k * 3; }); };
  const off = () => { D.max.group.visible = false; };
  const maxHot = (lt) => P.place(D, -5.5, 4, 0.64, { head: [-6, 8 * Math.sin(lt * 0.8), 0], lid: 0.25, shR: [-40, 0, 20], elR: 110 });
  const maxSample = () => P.place(D, 4.9, -0.3, -1.9, { spine: [28, 0, 0], head: [20, 0, 0], shR: [-60, 0, 10], elR: 20, shL: [-20, 0, 10] });
  const maxLook = () => P.place(D, -5.5, 4, Math.PI - 0.9, { head: [4, 0, 0] });
  const u = (m) => (lt, d, t, k) => { (m || off)(lt, d, t, k); bub.update(t); };

  return P.run(E, [
    { line: 0, set: D, a: [4.2, 1.2, 5.2], b: [-2.2, 1.4, 6.2], la: [0, 0.4, 0], note: 'HOOK: neon pools steaming, low orbit', upd: u(), badge: true, cues: [['impact', 0.1]] },
    { line: 1, set: D, a: [6, 4, 8], b: [10, 22, 26], la: [0, 0, 0], note: 'crane up: a vast salt depression', upd: u(), over: (lt) => fact('≈ 400 FT BELOW SEA LEVEL', 1440, 180, lt, 1.4, '#7FDDF2') },
    { line: 2, set: D, a: [-2.4, 1.75, 8.2], b: [-2.8, 1.7, 7.6], la: [-5.5, 1.6, 4], note: 'Max in the heat, shading his eyes', upd: u(maxHot), focusDist: 4.9, over: (lt) => fact('HOTTEST + DRIEST', 1500, 180, lt, 0.5, '#FF8A5A') },
    { line: 3, set: D, a: [1.9, 1.0, 2.3], b: [1.2, 0.85, 1.6], la: [0, 0.42, 0], note: 'close: a hot spring bubbling through salt', upd: u(), look: { aperture: 0.003 }, cues: [['bubbles', 0.2, { dur: 2.6 }]] },
    { line: 4, set: D, a: [-6.5, 2.3, 5.5], b: [6.5, 2.3, 4.5], la: [-3, 0.3, 0], lb: [3, 0.3, 0], note: 'lateral track across the neon colours', upd: u(),
      over: (lt) => { fact('NEON YELLOW', 1500, 170, lt, 0.5, '#F2E23A'); fact('LIME GREEN', 1500, 280, lt, 1.3, '#9BE24A'); fact('ORANGE + RUST', 1500, 390, lt, 2.6, '#E8903A'); } },
    { line: 5, set: D, a: [-3.2, 1.1, -0.2], b: [-2.8, 0.75, -1.4], la: [-2.6, 0.42, -2.2], note: 'push into a green pool… it is not alive', upd: u(), look: { aperture: 0.003 }, over: (lt) => { if (lt > 2.7) fact('NOT ALIVE', 1500, 180, lt, 2.7, '#FF5A5A'); }, cues: [['impact', 2.7]] },
    { line: 7, set: D, a: [6.2, 3.2, 2.6], b: [6.4, 2.8, 1.6], la: [3.0, 0.42, -1.4], note: 'steam over the hottest pool', upd: u(), over: (lt) => fact('226°F+', 1540, 180, lt, 0.4, '#FF6A5A', 70) },
    { line: 8, set: LB, a: [2.6, 1.6, 3.0], b: [-1.6, 1.4, 3.2], la: [0.4, 0.6, 0], note: 'lab: beaker of brine + salt, orbit', upd: () => show('beaker'), over: (lt) => { fact('10× SALTIER THAN SEAWATER', 1440, 170, lt, 0.3, '#FFFFFF'); fact('pH BELOW 0', 1500, 290, lt, 2.6, '#C9F23A'); } },
    { line: 9, set: D, a: [7.8, 1.4, 1.6], b: [7.2, 1.6, 0.6], la: [4.4, 0.8, -0.8], note: 'Max kneels at a pool, sampling (2019 study)', upd: u(maxSample), over: (lt) => fact('2019 STUDY', 1530, 180, lt, 0.5, '#FFD43B') },
    { line: 10, set: LB, a: [0, 3.0, 1.0], b: [0, 1.7, 0.2], la: [0, 1.0, 0], note: 'look down into the beaker: empty of life', upd: () => show('beaker'), over: (lt) => fact('NO LIFE FOUND', 1500, 180, lt, 1.0, '#FF5A5A'), cues: [['boom', 1.0]] },
    { line: 11, set: D, a: [8, 6, 8], b: [-8, 6, 9], la: [0, 0, 0], note: 'orbit over the colours: so where from?', upd: u(), over: (lt) => { if (lt > 1.9) fact('NOT MICROBES', 1500, 180, lt, 1.9, '#FF8A8A'); } },
    { line: 13, set: LB, a: [2.2, 1.3, 2.4], b: [1.4, 0.9, 1.6], la: [0, 0.35, 0], note: 'lab: iron meets oxygen and turns rust-coloured', upd: (lt, d, t, k) => { show('iron'); rust(k); }, over: (lt) => fact('IRON + AIR = COLOR', 1480, 180, lt, 0.5, '#E8903A') },
    { line: 14, set: D, a: [-7.5, 1.9, 7.6], b: [-8.5, 3.4, 9.5], la: [0, 0.3, 0], note: 'behind Max looking out over Dallol, crane up', upd: u(maxLook) },
    { line: 15, set: D, a: [0, 5, 9], b: [0, 18, 24], la: [0, 0, 0], note: 'bridge: rise into the hot sky', upd: u(), cues: [['riser', 3.6, { dur: 1.2 }]] },
  ], { badge: [3, 'THE PLACE WITH NO LIFE', 'Dallol, Ethiopia'] });
}
