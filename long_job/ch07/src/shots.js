// Ch 7 · #2 The Boiling River (Shanay-timpishka, Peru)
import * as P from './core/places.js';
const { THREE, V3, fact, tag, screenOf, seg, lerp } = P;

export function buildShots(E) {
  const R = P.boilingRiver(E), LB = P.lab(E), lab = LB.scene;
  const rx = (z) => -Math.sin(z * 0.18) * 2.2;
  // an egg at the water's edge
  const egg = new THREE.Mesh(new THREE.SphereGeometry(0.06, 24, 16), new THREE.MeshStandardMaterial({ color: '#F4EDE0', roughness: 0.5 })); egg.scale.set(1, 1.3, 1); egg.position.set(rx(0.5) + 2.3, -0.36, 0.5); R.scene.add(egg);
  // lab: ground cutaway with a fault; rainwater sinks, heats, rises into the river
  const cut = new THREE.Group(); lab.add(cut);
  P.cutaway(cut, { layers: [['#5E7A3A', 0.3], ['#7A6A58', 1.1], ['#5E4F42', 1.3], ['#3E342D', 1.1]], w: 6, d: 2.4, top: 2.2 });
  const riverTop = new THREE.Mesh(new THREE.BoxGeometry(1.2, 0.12, 2.42), new THREE.MeshStandardMaterial({ color: '#7FA9A0', roughness: 0.2 })); riverTop.position.set(1.6, 2.2, 0); cut.add(riverTop);
  const heat = new THREE.Mesh(new THREE.BoxGeometry(6.02, 0.5, 2.42), new THREE.MeshStandardMaterial({ color: '#5A1A0A', emissive: '#C8401A', emissiveIntensity: 0.0 })); heat.position.y = -1.3; cut.add(heat);
  const path = new THREE.CatmullRomCurve3([V3(-1.8, 2.2, 1.22), V3(-1.4, 1.0, 1.22), V3(-1.0, -0.2, 1.22), V3(-0.2, -1.1, 1.22), V3(0.6, -1.0, 1.22), V3(1.2, 0.1, 1.22), V3(1.4, 1.2, 1.22), V3(1.6, 2.15, 1.22)]);
  const fault = new THREE.Mesh(new THREE.TubeGeometry(path, 120, 0.06, 8), new THREE.MeshStandardMaterial({ color: '#1A1512', roughness: 0.9 })); cut.add(fault);
  const drops = []; for (let i = 0; i < 36; i++) { const m = new THREE.Mesh(new THREE.SphereGeometry(0.06, 14, 10), new THREE.MeshStandardMaterial({ color: '#4FA8FF', emissive: '#1A4A8A', emissiveIntensity: 0.3 })); m.position.z = 1.32; cut.add(m); drops.push(m); }
  const flow = (t, from, to) => drops.forEach((m, i) => { const u = lerp(from, to, ((t * 0.12 + i / 36) % 1)); const p = path.getPoint(u); m.position.set(p.x, p.y, 1.32); m.material.color.set('#4FA8FF').lerp(new THREE.Color('#FF5A2A'), P.clamp((u - 0.4) / 0.2)); m.material.emissive.set(u > 0.5 ? '#8A2A0A' : '#1A4A8A'); });
  const steamUp = P.particles(lab, { n: 60, size: 0.5, opacity: 0.25, box: [[1.1, 2.3, -0.8], [2.1, 3.6, 0.8]], life: 2.5, spread: 0.3 });
  const off = () => { R.max.group.visible = false; };
  const MB = V3(rx(4) + 4.4, 0, 4);
  const maxBank = (lt) => P.place(R, MB.x, MB.z, -1.9, { head: [14, 0, 0], lid: -0.2 });
  const maxFace = (lt) => P.place(R, MB.x, MB.z, 0.9, { head: [-4, 10 * Math.sin(lt * 0.6), 0], lid: -0.1 });
  const MY = () => R.max.group.position.y;

  return P.run(E, [
    { line: 0, set: R, a: [-1.0, 0.9, 14], b: [-0.6, 0.8, 7], la: [0, -0.2, -12], note: 'HOOK: low over the steaming river, push upstream', upd: off, badge: true, cues: [['impact', 0.1]] },
    { line: 1, set: R, a: [12, 16, 18], b: [5, 14, 6], la: [0, 0, -6], note: 'aerial: river ribbon through the rainforest', upd: off, over: (lt) => fact('PERUVIAN AMAZON', 1500, 180, lt, 0.6, '#9BE27A') },
    { line: 3, set: R, a: [-6, 6.5, 18], b: [-4, 5.5, 4], la: [0, 0, 0], lb: [0, 0, -14], note: 'track through the jungle edge: a family legend', upd: off, over: (lt) => fact('A STORY FROM GRANDPA', 1470, 180, lt, 2.4, '#FFD43B') },
    { line: 4, set: R, a: [MB.x + 2.2, 2.6, MB.z + 3.4], b: [MB.x + 1.6, 2.3, MB.z + 2.6], la: [rx(0), 0, 0], note: 'over Max shoulder: the river is real', upd: maxBank, over: (lt) => fact('2011: IT WAS REAL', 1490, 180, lt, 1.6, '#7CF29A') },
    { line: 5, set: R, a: [6, 12, 22], b: [6, 12, -14], la: [0, 0, 10], lb: [0, 0, -26], note: 'aerial track along the hot stretch', upd: off, over: (lt) => fact('NEARLY 4 MILES HOT', 1490, 180, lt, 0.6, '#FF8A5A') },
    { line: 6, set: R, a: [rx(-2) + 2.6, 0.5, 0], b: [rx(-2) + 1.6, 0.35, -1.5], la: [rx(-4), -0.38, -4], note: 'skimming the surface through the steam', upd: off, over: (lt) => fact('200°F+', 1540, 180, lt, 1.4, '#FF6A5A', 70) },
    { line: 7, set: R, a: [rx(0.5) + 2.9, 0.0, 1.2], b: [rx(0.5) + 2.7, 0.05, 0.95], la: [rx(0.5) + 2.3, -0.36, 0.5], note: 'an egg at the edge of the boiling water', upd: off, look: { aperture: 0.006 }, over: (lt) => { if (lt > 1.9) fact('DO NOT TOUCH', 1500, 180, lt, 1.9, '#FF5A5A'); } },
    { line: 9, set: R, a: [-20, 22, 20], b: [20, 22, 20], la: [0, 0, -6], note: 'very high orbit: no volcano anywhere', upd: off, over: (lt) => fact('NO ACTIVE VOLCANO NEARBY', 1440, 180, lt, 1.0, '#FFFFFF') },
    { line: 10, set: LB, a: [-2.6, 2.0, 6.4], b: [-1.4, 1.2, 5.6], la: [-0.6, 0.6, 1.2], note: 'cutaway: rainwater sinks down a fault', upd: (lt, d, t) => { heat.material.emissiveIntensity = 0; flow(t, 0, 0.45); steamUp.update(t); }, over: (lt, d, t, k, cam) => tag('FAULT', 420, 260, ...screenOf(V3(-1.2, 0.9, 1.25), cam), lt, 1.6) },
    { line: 12, set: LB, a: [0.2, -0.2, 5.4], b: [-0.2, -0.6, 4.6], la: [0, -0.9, 1.2], note: "deep down: Earth's heat glows, the water heats", upd: (lt, d, t, k) => { heat.material.emissiveIntensity = 0.5 * k; flow(t, 0.3, 0.7); }, over: (lt) => fact("EARTH'S OWN HEAT", 1490, 180, lt, 0.4, '#FF8A5A') },
    { line: 13, set: LB, a: [2.4, 0.6, 5.2], b: [2.0, 2.6, 5.0], la: [1.2, 1.4, 1.2], note: 'hot water rises up the fault into the river, crane up', upd: (lt, d, t) => { heat.material.emissiveIntensity = 0.5; flow(t, 0.55, 1); steamUp.update(t); }, over: (lt) => fact('HOT SPRINGS → RIVER', 1480, 180, lt, 0.6, '#FF8A5A') },
    { line: 14, set: R, a: [MB.x + 1.6, 2.0, MB.z + 3.8], b: [MB.x + 1.2, 2.0, MB.z + 3.4], la: [MB.x, 1.9, MB.z], note: 'Max faces us by the steaming river', upd: maxFace, focusDist: 3.9, over: (lt) => fact('NO VOLCANO NEEDED', 1500, 180, lt, 0.5, '#7CF29A') },
    { line: 15, set: R, a: [0, 3, 10], b: [0, 22, 26], la: [0, 0, -6], note: 'bridge: rise above the canopy', upd: off, cues: [['riser', 2.55, { dur: 1.2 }]] },
  ], { badge: [2, 'THE BOILING RIVER', 'Shanay-timpishka, Peru'] });
}
