// Ch 3 · #6 Kelimutu, lakes that change color
import * as P from './core/places.js';
const { THREE, V3, fact, tag, screenOf, seg, lerp } = P;

export function buildShots(E) {
  const K = P.kelimutu(E), LB = P.lab(E), lab = LB.scene;
  const BASE = ['#2A6FB0', '#2FB7B0', '#8E1D1D']; K.setCols(BASE);
  const lakeP = K.LK.map(([x, z]) => V3(x, -0.9, z));
  const mix = (a, b, k) => new THREE.Color(a).lerp(new THREE.Color(b), k).getStyle();
  // six colour changes through 2016 (time-lapse)
  const SEQ = [BASE, ['#2A6FB0', '#4FBF7A', '#6E2A1A'], ['#3F8F6A', '#2FB7B0', '#1A1410'], ['#2A6FB0', '#7FC9A0', '#2A4A2A'], ['#1E5A8A', '#2FB7B0', '#5A1A12'], ['#2A6FB0', '#3FA0C0', '#7A2A18'], BASE];
  const timeLapse = (k) => { const f = k * 6, i = Math.min(5, Math.floor(f)), u = P.smooth(f - i); K.setCols([0, 1, 2].map((j) => mix(SEQ[i][j], SEQ[i + 1][j], u))); };
  // lab: lake cutaway with a vent, gas bubbles, mineral plume, oxygen
  const cut = new THREE.Group(); lab.add(cut);
  P.cutaway(cut, { layers: [['#2E6FA8', 1.5], ['#6A5A4C', 1.0], ['#4A3F36', 1.4]], w: 6, d: 2.4, top: 2.2 });
  const vent = new THREE.Mesh(new THREE.ConeGeometry(0.35, 0.6, 16), new THREE.MeshStandardMaterial({ color: '#3A2E26', emissive: '#8A2A0A', emissiveIntensity: 0.4 })); vent.position.set(0, 0.95, 1.0); cut.add(vent);
  const gas = P.particles(lab, { n: 70, color: '#FFF2A8', size: 0.16, opacity: 0.8, box: [[-0.25, 1.0, 1.26], [0.25, 2.2, 1.3]], life: 2.2, spread: 0.15 });
  const plume = P.particles(lab, { n: 160, color: '#C8762A', size: 0.32, opacity: 0.55, box: [[-1.2, 0.8, 1.24], [1.2, 2.2, 1.3]], life: 4, spread: 0.4 });
  const o2 = new THREE.Group(); lab.add(o2); for (let i = 0; i < 18; i++) { const g = new THREE.Group(); for (const s of [-1, 1]) { const b = new THREE.Mesh(new THREE.SphereGeometry(0.07, 14, 10), new THREE.MeshStandardMaterial({ color: '#FF5A5A', emissive: '#8A1A1A', emissiveIntensity: 0.3 })); b.position.x = s * 0.06; g.add(b); } g.position.set(-2.4 + (i % 6) * 0.95, 1.0 + Math.floor(i / 6) * 0.38, 1.32); g.rotation.z = i; o2.add(g); }
  const labMode = (m, k = 0) => { gas.pts.visible = m >= 1; plume.pts.visible = m >= 2; o2.visible = m === 3; o2.children.forEach((g, i) => (g.visible = k > i / 18)); };
  const maxOff = () => { K.max.group.visible = false; };
  const maxView = (lt) => { const y = K.h(-4.5, 9); K.max.group.visible = true; K.max.group.position.set(-4.5, y, 9); K.max.group.rotation.y = Math.PI + 0.3; K.max.pose({ head: [6, 0, 0] }); };
  const maxFace = (lt) => { const y = K.h(-4.5, 9); K.max.group.visible = true; K.max.group.position.set(-4.5, y, 9); K.max.group.rotation.y = 0.7; K.max.pose({ head: [-4, 20 * Math.sin(lt * 0.5), 0], lid: -0.05 }); };
  const H = K.h(-4.5, 9);
  const upd = (fn) => (lt, d, t, k) => { K.setCols(BASE); fn && fn(lt, d, t, k); };

  return P.run(E, [
    { line: 0, set: K, a: [0, 26, 30], b: [8, 24, 26], la: [0, -1, 0], note: 'HOOK: three crater lakes from above', upd: upd(maxOff), badge: true, cues: [['impact', 0.1]] },
    { line: 1, set: K, a: [-6.5, H + 3.2, 15], b: [-5.6, H + 2.2, 12.5], la: [0, -0.5, 0], note: 'over Max shoulder at the viewpoint', upd: upd(maxView) },
    { line: 2, set: K, a: [-15, 10, 17], b: [15, 10, 15], la: [0, -1, 1], note: 'lateral track past the three colours', upd: upd(maxOff),
      over: (lt, d, t, k, cam) => { tag('TURQUOISE', 960, 200, ...screenOf(lakeP[1], cam), lt, 0.6); tag('BLUE', 420, 260, ...screenOf(lakeP[0], cam), lt, 1.3); tag('BLOOD RED', 1500, 260, ...screenOf(lakeP[2], cam), lt, 2.3); } },
    { line: 3, set: K, a: [20, 18, 20], b: [-20, 18, 20], la: [0, -1, 0], note: 'time-lapse orbit: colours change six times', upd: (lt, d, t, k) => { maxOff(); timeLapse(P.clamp((lt - 1.4) / (d - 1.8))); },
      over: (lt, d) => fact(`2016: ${Math.min(6, Math.max(0, Math.floor(P.clamp((lt - 1.4) / (d - 1.8)) * 6 + 0.001)))} COLOR CHANGES`, 1450, 180, lt, 1.2, '#FFD43B'), cues: [['ticks', 1.4, { dur: 5 }]] },
    { line: 5, set: K, a: [-1.4, H + 1.75, 13.0], b: [-1.9, H + 1.7, 12.2], la: [-4.5, H + 1.6, 9], note: 'Max faces us, the lakes behind him', upd: upd(maxFace), focusDist: 4.6, over: (lt) => fact('RESTING PLACE OF SOULS', 1460, 180, lt, 0.8, '#C9B6FF') },
    { line: 6, set: K, a: [6, 22, 22], b: [-6, 20, 22], la: [0, -1, 0], note: 'aerial: young / old / wicked labels', upd: upd(maxOff),
      over: (lt, d, t, k, cam) => { tag('THE OLD', 380, 240, ...screenOf(lakeP[0], cam), lt, 0.6); tag('THE YOUNG', 960, 170, ...screenOf(lakeP[1], cam), lt, 0.3); tag('THE WICKED', 1540, 240, ...screenOf(lakeP[2], cam), lt, 2.3); } },
    { line: 7, set: K, a: [9.5, 3.2, 8], b: [9.5, 0.1, 4.2], la: [9.5, -0.9, 1.0], note: 'dive down to the red lake surface', upd: upd(maxOff), cues: [['whoosh', 2.6]] },
    { line: 8, set: LB, a: [-2.6, 1.6, 6], b: [1.6, 1.4, 5.6], la: [0, 1.2, 1.2], note: 'cutaway: vent at the bottom pumps out gas', upd: (lt, d, t) => { labMode(1); gas.update(t); }, over: (lt, d, t, k, cam) => { tag('VOLCANIC VENT', 400, 700, ...screenOf(V3(0, 1.05, 1.25), cam), lt, 0.5); fact('SULFUR DIOXIDE', 1500, 180, lt, 2.0, '#FFF2A8'); } },
    { line: 9, set: LB, a: [1.8, 0.6, 5.2], b: [1.4, 2.6, 5.4], la: [0, 1.4, 1.2], note: 'mineral-rich water plume rises, crane up', upd: (lt, d, t) => { labMode(2); gas.update(t); plume.update(t); }, over: (lt) => fact('MINERAL-RICH WATER ↑', 1480, 180, lt, 0.6, '#E8A05A') },
    { line: 10, set: LB, a: [0, 1.8, 6.6], b: [0, 1.6, 4.8], la: [0, 1.4, 1.2], note: 'oxygen molecules appear in the water, push', upd: (lt, d, t, k) => { labMode(3, k * 1.3); gas.update(t); plume.update(t); }, over: (lt) => fact('OXYGEN LEVEL', 1500, 180, lt, 0.4, '#FF8A8A') },
    { line: 11, set: K, a: [-3, 6.5, 10], b: [-7, 7.5, 11.5], la: [-9, -0.9, 2], note: 'low oxygen: lake shifts blue-green, track', upd: (lt, d, t, k) => { maxOff(); K.setCols([mix('#2A6FB0', '#2F9F8A', k), BASE[1], BASE[2]]); }, over: (lt) => fact('LOW OXYGEN = BLUE / GREEN', 1450, 180, lt, 0.4, '#7FDDF2') },
    { line: 12, set: K, a: [16, 6.5, 10], b: [13.5, 6, 8.5], la: [9.5, -0.9, 1.5], note: 'high oxygen: red lake darkens to cola black', upd: (lt, d, t, k) => { maxOff(); K.setCols([BASE[0], BASE[1], mix('#B02A1A', '#1A1210', seg(k, 0.4, 1))]); }, over: (lt) => fact('HIGH OXYGEN = RED / BLACK', 1450, 180, lt, 0.4, '#FF8A8A') },
    { line: 13, set: K, a: [-18, 22, 18], b: [18, 22, 18], la: [0, -1, 0], note: 'high orbit, colours slowly breathing: the mood ring', upd: (lt, d, t, k) => { maxOff(); timeLapse(k * 0.5); }, over: (lt) => fact('SUMMIT: 5,377 FT', 1490, 180, lt, 0.6) },
    { line: 14, set: K, a: [0, 8, 24], b: [0, 22, 46], la: [0, 0, 0], note: 'bridge: pull back and up into the sky', upd: upd(maxOff), cues: [['riser', 2.65, { dur: 1.2 }]] },
  ], { badge: [6, 'LAKES THAT CHANGE', 'Kelimutu, Indonesia'] });
}
