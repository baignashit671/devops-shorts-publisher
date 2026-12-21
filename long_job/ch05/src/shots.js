// Ch 5 · #4 Fly Geyser, the accidental geyser (midpoint twist + subscribe line)
import * as P from './core/places.js';
const { THREE, V3, fact, tag, screenOf, seg, lerp } = P;

export function buildShots(E) {
  const FG = P.flyGeyser(E), S = FG.scene;
  // the 1964 well site, off to the side at x = 30
  const WX = 30, WZ = 0, WY = P.dropY(FG, WX, WZ);
  const steel = new THREE.MeshStandardMaterial({ color: '#B8452A', roughness: 0.5, metalness: 0.4 });
  const rig = new THREE.Group(); rig.position.set(WX, WY, WZ); S.add(rig);
  for (const [x, z] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) { const l = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.08, 8.2, 8), steel); l.position.set(x * 0.6, 4, z * 0.6); l.rotation.set(z * 0.07, 0, -x * 0.07); l.castShadow = true; rig.add(l); }
  for (let i = 1; i < 7; i++) { const w = 1.25 - i * 0.12; const b = new THREE.Mesh(new THREE.BoxGeometry(w * 2, 0.06, w * 2), steel); b.position.y = i * 1.15; rig.add(b); }
  const shed = new THREE.Mesh(new THREE.BoxGeometry(2.4, 1.4, 1.6), new THREE.MeshStandardMaterial({ color: '#D8C9A8', roughness: 0.8 })); shed.position.set(3, 0.7, 1); rig.add(shed);
  const pipe = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.12, 0.6, 16), new THREE.MeshStandardMaterial({ color: '#7A6A5A', metalness: 0.5, roughness: 0.4 })); pipe.position.set(WX, WY + 0.3, WZ); S.add(pipe);
  const gush = P.particles(S, { n: 160, size: 0.3, opacity: 0.6, box: [[WX - 0.08, WY + 0.6, WZ - 0.08], [WX + 0.08, WY + 2.4, WZ + 0.08]], life: 1.1, spread: 0.5 });
  const prof = []; for (let i = 0; i <= 20; i++) { const u = i / 20; prof.push(new THREE.Vector2(lerp(2.6, 0.14, u) * (1 - 0.15 * Math.sin(u * 18)), u * 2.2)); }
  const lg = new THREE.LatheGeometry(prof, 48), lp = lg.attributes.position, lc = new Float32Array(lp.count * 3);
  for (let i = 0; i < lp.count; i++) { const y = lp.getY(i) / 2.2, c = new THREE.Color(y > 0.75 ? '#4F8A3A' : (Math.floor(y * 9) % 2 ? '#B3402A' : '#E07B2C')); lc[i * 3] = c.r; lc[i * 3 + 1] = c.g; lc[i * 3 + 2] = c.b; }
  lg.setAttribute('color', new THREE.BufferAttribute(lc, 3)); lg.computeVertexNormals();
  const mini = new THREE.Mesh(lg, new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.8 })); mini.position.set(WX, WY, WZ); mini.castShadow = true; S.add(mini);
  const well = (st) => { rig.visible = st === 'rig'; pipe.visible = st !== 'rig'; gush.pts.visible = st === 'gush' || st === 'grow'; mini.visible = st === 'grow'; };
  const off = () => { FG.max.group.visible = false; };
  const maxShock = (lt) => { const j = seg(lt, 0.2, 0.5); P.place(FG, -4.2, 5.2, -0.49, { head: [-8 * j, 0, 0], spine: [-5 * j, 0, 0], lid: -0.4 * j }); };
  const maxCone = () => P.place(FG, 3.9, 1.6, -0.9, { head: [4, -25, 0] });
  const maxTalk = (lt) => P.place(FG, -4.2, 5.2, -0.49, { head: [-3, 8 * Math.sin(lt * 0.6), 0], lid: -0.05 });
  const U = (st, m) => (lt, d, t, k) => { well(st); (m || off)(lt, d, t, k); if (st === 'gush' || st === 'grow') gush.update(t); };

  return P.run(E, [
    { line: 0, set: FG, a: [5.2, 0.9, 8.2], b: [4.2, 1.0, 6.6], la: [0.4, 1.5, 0], note: 'HOOK: low angle up at the rainbow mound spraying water', upd: U('none'), badge: true, cues: [['impact', 0.1]] },
    { line: 1, set: FG, a: [-22, 12, 26], b: [-12, 10, 22], la: [0, 1, 0], note: 'aerial: alone in the Nevada desert', upd: U('none'), over: (lt) => fact('BLACK ROCK DESERT, NEVADA', 1430, 180, lt, 0.4) },
    { line: 2, set: FG, a: [6.5, 2.4, 5.5], b: [-5.5, 2.4, 6.5], la: [0.3, 1.3, 0], note: 'orbit the colourful mounds', upd: U('none') },
    { line: 3, set: FG, a: [3.4, 2.2, 3.0], b: [2.8, 2.4, 2.0], la: [2.2, 1.9, 0], note: 'close: a jet of hot water + steam', upd: U('none'), over: (lt) => fact('HOT ENOUGH TO SCALD', 1480, 180, lt, 0.6, '#FF8A5A') },
    { line: 4, set: FG, a: [-6.6, 1.75, 9.6], b: [-6.2, 1.7, 9.0], la: [-4.2, 1.6, 5.2], note: 'TWIST: Max shocked, mound behind him', upd: U('none', maxShock), shakeAt: 1.2, focusDist: 4.3, over: (lt) => fact('NOT NATURAL', 1500, 180, lt, 1.2, '#FF5A5A'), cues: [['boom', 1.15]] },
    { line: 5, set: FG, a: [WX + 9, 3, WZ + 10], b: [WX + 6, 6, WZ + 9], la: [WX, 3.5, WZ], note: '1964: an energy company drilling rig', upd: U('rig'), over: (lt) => fact('1964', 1560, 180, lt, 0.4, '#FFD43B', 70), cues: [['impact', 0.5]] },
    { line: 6, set: FG, a: [WX + 3, 1.4, WZ + 4], b: [WX + 6, 2.4, WZ + 7], la: [WX, 0.4, WZ], note: 'rig gone: only the wellhead pipe left, pull back', upd: U('pipe'), over: (lt) => fact('NOT HOT ENOUGH FOR POWER', 1440, 180, lt, 0.5) },
    { line: 7, set: FG, a: [WX + 2.6, 1.0, WZ + 3.2], b: [WX + 2.0, 1.3, WZ + 2.4], la: [WX, 1.2, WZ], note: 'the unsealed well gushes water', upd: U('gush'), over: (lt) => fact('NEVER SEALED PROPERLY', 1460, 180, lt, 1.4, '#FF8A8A'), cues: [['bubbles', 0.8, { dur: 2.5 }]] },
    { line: 8, set: FG, a: [WX + 6, 2.0, WZ + 6], b: [WX - 5, 3.0, WZ + 7], la: [WX, 1.0, WZ], note: 'time-lapse: minerals pile up into a mound, orbit', upd: (lt, d, t, k) => { U('grow')(lt, d, t, k); mini.scale.set(lerp(0.2, 1, k), lerp(0.05, 1, k), lerp(0.2, 1, k)); },
      over: (lt, d) => fact(`${1964 + Math.round(60 * P.clamp(lt / (d * 0.9)))}`, 1560, 180, 9, 0, '#FFD43B', 70), cues: [['ticks', 0.2, { dur: 3.6 }]] },
    { line: 9, set: FG, a: [7.5, 1.8, 4.5], b: [7.2, 1.9, 3.4], la: [2.6, 1.3, 0.6], note: 'Max beside a cone for scale', upd: U('none', maxCone), over: (lt) => fact('CONES ≈ 6 FT TALL', 1490, 180, lt, 0.6, '#FFD43B') },
    { line: 10, set: FG, a: [4.8, 1.3, 3.2], b: [4.0, 1.7, 2.5], la: [2.4, 0.9, 0.8], note: 'macro: red and green microbe colours on the rock', upd: U('none'), look: { aperture: 0.003 }, over: (lt, d, t, k, cam) => tag('HEAT-LOVING MICROBES', 1440, 220, ...screenOf(V3(2.6, 1.4, 0.9), cam), lt, 1.6) },
    { line: 11, set: FG, a: [14, 9, -10], b: [16, 8, 10], la: [0, 1.5, 0], note: 'wide orbit: one of the most unreal sights, by mistake', upd: U('none'), over: (lt) => fact('MADE BY ACCIDENT', 1480, 180, lt, 1.2, '#FF8A8A') },
    { line: 12, set: FG, a: [-6.7, 1.75, 9.7], b: [-6.3, 1.72, 9.1], la: [-4.2, 1.6, 5.2], note: 'subscribe line: Max talks to us at the geyser', upd: U('none', maxTalk), focusDist: 4.3, over: (lt) => { if (lt > 3.4) fact('SUBSCRIBE · HOW THINGS RUN', 1430, 180, lt, 3.4, '#FFD43B'); } },
    { line: 14, set: FG, a: [0, 3, 9], b: [0, 11, 20], la: [0, 1.5, 0], note: 'bridge: rise up through the steam', upd: U('none'), cues: [['riser', 2.4, { dur: 1.2 }]] },
  ], { badge: [4, 'THE ACCIDENTAL GEYSER', 'Fly Geyser, Nevada'] });
}
