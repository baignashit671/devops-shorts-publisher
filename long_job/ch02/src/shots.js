// Ch 2 · #7 Lake Hillier, the pink lake
import * as P from './core/places.js';
const { THREE, V3, fact, tag, screenOf, seg } = P;

export function buildShots(E) {
  const PK = P.pinkLake(E), LB = P.lab(E), lab = LB.scene;
  const grp = (n) => { const g = new THREE.Group(); g.name = n; lab.add(g); return g; };
  const show = (...names) => lab.children.forEach((c) => { if (c.name) c.visible = names.includes(c.name); });
  // salt crystals + the glass on the salt rim
  const GL = V3(5.6, P.dropY(PK, 5.6, 3.4), 3.4); PK.glass.position.set(GL.x, GL.y + 0.12, GL.z);
  const saltM = new THREE.MeshStandardMaterial({ color: '#FAF7F2', roughness: 0.35 });
  for (let i = 0; i < 40; i++) { const c = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.06, 0.06), saltM); c.position.set(GL.x - 0.5 + Math.sin(i * 3.3) * 0.45, GL.y + 0.03, GL.z + 0.35 + Math.cos(i * 2.1) * 0.3); c.rotation.set(i, i * 0.5, i * 0.2); c.scale.setScalar(0.6 + (i % 4) * 0.35); PK.scene.add(c); }
  // lab: pink water with microbes, DNA, one Dunaliella cell
  const drop = grp('drop'); const ball = new THREE.Mesh(new THREE.SphereGeometry(1.1, 48, 32), new THREE.MeshPhysicalMaterial({ color: '#FF9CC8', roughness: 0.1, transmission: 0.4, transparent: true, opacity: 0.45 })); ball.position.y = 1.1; drop.add(ball);
  const bugs = []; const BC = ['#FF5A8A', '#FF8A3A', '#E0306A', '#FFB0D0'];
  for (let i = 0; i < 40; i++) { const m = new THREE.Mesh(new THREE.CapsuleGeometry(0.04, 0.1, 4, 10), new THREE.MeshStandardMaterial({ color: BC[i % 4], emissive: BC[i % 4], emissiveIntensity: 0.25 })); const a = i * 2.39996, r = 0.25 + (i % 7) * 0.1; m.position.set(Math.cos(a) * r, 1.1 + Math.sin(i * 1.7) * 0.6, Math.sin(a) * r); m.rotation.set(i, i * 1.3, 0); drop.add(m); bugs.push(m); }
  const dna = grp('dna'); for (let i = 0; i < 44; i++) { for (const s of [0, Math.PI]) { const b = new THREE.Mesh(new THREE.SphereGeometry(0.07, 14, 10), new THREE.MeshStandardMaterial({ color: s ? '#4FD1E8' : '#FF7FB8', emissive: s ? '#1E6F88' : '#8A2A5A', emissiveIntensity: 0.3 })); b.position.set(Math.cos(i * 0.45 + s) * 0.45, 0.2 + i * 0.06, Math.sin(i * 0.45 + s) * 0.45); dna.add(b); } if (i % 2 === 0) { const r = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.02, 0.9, 6), new THREE.MeshStandardMaterial({ color: '#DDE6EE' })); r.position.set(0, 0.2 + i * 0.06, 0); r.rotation.set(0, -i * 0.45, Math.PI / 2); dna.add(r); } }
  const cell = grp('cell'); const body = new THREE.Mesh(new THREE.SphereGeometry(0.8, 48, 32), new THREE.MeshStandardMaterial({ color: '#E8742E', roughness: 0.4, emissive: '#7A2A0A', emissiveIntensity: 0.25 })); body.scale.set(1, 1.25, 1); body.position.y = 1.2; cell.add(body);
  for (const s of [-1, 1]) { const pts = []; for (let k = 0; k < 20; k++) pts.push(V3(s * (0.1 + k * 0.04), 2.15 + k * 0.05, Math.sin(k * 0.6) * 0.08)); const f = new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 40, 0.015, 6), new THREE.MeshStandardMaterial({ color: '#F6C08A' })); f.name = 'fl'; cell.add(f); }
  const sun = new THREE.Mesh(new THREE.SphereGeometry(0.35, 24, 16), new THREE.MeshBasicMaterial({ color: '#FFD45A' })); sun.position.set(-2.6, 3.4, -1.5); cell.add(sun);
  const maxSwim = () => { P.place(PK, 1.2, 2.0, 0.5, { shL: [0, 0, 25], shR: [0, 0, 25], head: [4, 10, 0] }); PK.max.group.position.y = -0.75; };
  const away = () => { PK.max.group.visible = false; };

  return P.run(E, [
    { line: 0, set: PK, a: [-1, 30, 13], b: [5, 27, 15], la: [-2, 0, 1], note: 'HOOK: bubblegum-pink lake from above', upd: away, cues: [['impact', 0.1]] },
    { line: 1, set: PK, a: [30, 3, 32], b: [19, 5, 21], la: [-2, 0, 1], note: 'fly in over the blue ocean to the island', upd: away, badge: true },
    { line: 2, set: PK, a: [11.5, 2.6, 7.5], b: [10.8, 2.4, 6.6], la: [4.5, 1.6, 2.6], note: 'Max on the salt rim, pink lake behind him', upd: (lt) => P.place(PK, 5.0, 2.8, 1.1, { head: [0, -25 + 8 * Math.sin(lt), 0], lid: -0.15 }), over: (lt) => fact('ABOUT 2,000 FT LONG', 1480, 180, lt, 0.5, '#FF9CC8') },
    { line: 3, set: PK, a: [-6, 15, -24], b: [2, 15, -22], la: [-2, 0, 2], note: 'aerial: pink lake right beside the blue ocean, lateral track', upd: away },
    { line: 4, set: PK, a: [-7.5, 1.5, 4.6], b: [-5.5, 1.2, 3.8], la: [-2, 0.1, 1], note: 'low over the pink water: paint? pollution? light?', upd: away,
      over: (lt) => { fact('PAINT?', 1500, 180, lt, 0.25, '#FF8A8A'); fact('POLLUTION?', 1500, 300, lt, 0.95, '#FF8A8A'); fact('A TRICK OF THE LIGHT?', 1450, 420, lt, 1.75, '#FF8A8A'); if (lt > 3.3) fact('NONE OF THEM', 1460, 560, lt, 3.3, '#FFD43B'); } },
    { line: 6, set: PK, a: [GL.x + 0.9, GL.y + 0.45, GL.z + 0.9], b: [GL.x - 0.2, GL.y + 0.35, GL.z + 1.1], la: [GL.x, GL.y + 0.15, GL.z], note: 'a glass of lake water on the salt: still pink', upd: away, look: { aperture: 0.004 }, cues: [['pop', 0.4]] },
    { line: 7, set: PK, a: [GL.x - 0.2, GL.y + 0.25, GL.z + 1.3], b: [GL.x - 0.7, GL.y + 0.55, GL.z + 1.0], la: [GL.x - 0.5, GL.y + 0.04, GL.z + 0.35], note: 'macro: salt crystals on the shore, crane up', upd: away, look: { aperture: 0.004 }, over: (lt) => fact('28% SALT  ·  OCEAN: 3.5%', 1440, 180, lt, 0.6, '#FFFFFF') },
    { line: 8, set: LB, a: [2.8, 1.8, 3.2], b: [1.9, 1.3, 2.3], la: [0, 1.1, 0], note: 'lab: a drop of lake water, a few microbes', upd: (lt) => { show('drop'); bugs.forEach((b, i) => (b.visible = i < 8)); }, over: (lt) => fact('ONLY TOUGH MICROBES', 1480, 180, lt, 0.8) },
    { line: 9, set: LB, a: [-2.2, 1.4, 3.2], b: [2.2, 2.4, 3.0], la: [0, 1.5, 0], note: 'lab: DNA helix spinning (they read the DNA)', upd: (lt) => { show('dna'); dna.rotation.y = lt * 0.6; }, over: (lt) => fact('SAMPLED IN 2015', 1500, 180, lt, 0.4, '#4FD1E8'), cues: [['impact', 0.3]] },
    { line: 10, set: LB, a: [0.2, 1.3, 4.2], b: [0.1, 1.2, 2.4], la: [0, 1.1, 0], note: 'lab: drop fills with pink, orange, red microbes, push', upd: (lt, d, t, k) => { show('drop'); bugs.forEach((b, i) => { b.visible = i < 8 + k * 32; b.rotation.y = t + i; }); }, over: (lt) => fact('RED + PINK PIGMENTS', 1490, 180, lt, 1.0, '#FF8AB8') },
    { line: 11, set: LB, a: [2.6, 1.6, 3.4], b: [-1.4, 1.9, 3.6], la: [0, 1.4, 0], note: 'one Dunaliella cell under a sun, pigment as sunscreen', upd: (lt) => { show('cell'); body.rotation.y = lt * 0.3; },
      over: (lt, d, t, k, cam) => { tag('DUNALIELLA SALINA', 1460, 200, ...screenOf(V3(0.5, 1.5, 0.4), cam), lt, 0.6); fact('COLOR = SUNSCREEN', 460, 200, lt, 2.4, '#FFD43B'); } },
    { line: 12, set: PK, a: [-2, 2.5, 4], b: [-2, 24, 17], la: [-2, 0, 1], note: 'zoom out: billions of them = the whole lake', upd: away, cues: [['whoosh', 0.1]] },
    { line: 13, set: PK, a: [5.5, 1.9, 7.5], b: [4.6, 1.7, 6.6], la: [1.2, 1.0, 2.0], note: 'Max wading in the pink lake', upd: maxSwim, over: (lt) => fact('SAFE TO SWIM', 1500, 180, lt, 0.5, '#7CF29A') },
    { line: 14, set: PK, a: [-3, 6, 12], b: [-14, 10, 34], la: [-2, 0, 0], note: 'bridge: pull back past the island over the ocean', upd: maxSwim, cues: [['riser', 2.85, { dur: 1.2 }]] },
  ], { badge: [7, 'THE PINK LAKE', 'Lake Hillier, Australia'] });
}
