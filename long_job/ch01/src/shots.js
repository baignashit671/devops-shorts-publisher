// Ch 1 · cold open + #8 Blood Falls
import * as P from './core/places.js';
const { THREE, V3, fact, tag, screenOf, seg, backOut } = P;
import { ctx } from './core/lib.js';

function titleCard(lt) {
  const k = backOut(seg(lt, 0.15, 0.6)); if (k <= 0) return;
  ctx.save(); ctx.translate(960, 470); ctx.scale(k, k); ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.lineJoin = 'round';
  ctx.font = '900 120px Inter'; ctx.lineWidth = 18; ctx.strokeStyle = '#111'; ctx.strokeText('8 UNREAL PLACES', 0, -60); ctx.fillStyle = '#FFFFFF'; ctx.fillText('8 UNREAL PLACES', 0, -60);
  ctx.font = '900 84px Inter'; ctx.strokeText('ON EARTH', 0, 60); ctx.fillStyle = '#FFD43B'; ctx.fillText('ON EARTH', 0, 60); ctx.restore();
}

export function buildShots(E) {
  const TH = location.search.includes('thumb');
  const G = P.glacier(E), PK = P.pinkLake(E), R = P.boilingRiver(E), D = P.dallol(E), RT = P.racetrack(E), LB = P.lab(E);
  PK.max.group.visible = false; R.max.group.visible = false; D.max.group.visible = false; RT.max.group.visible = false;
  const lab = LB.scene, grp = (n) => { const g = new THREE.Group(); g.name = n; lab.add(g); return g; };
  const crystals = grp('crystals'); for (let i = 0; i < 9; i++) { const c = new THREE.Mesh(new THREE.OctahedronGeometry(0.22 + (i % 3) * 0.08), new THREE.MeshStandardMaterial({ color: '#B0302A', roughness: 0.3, metalness: 0.2 })); c.position.set(Math.sin(i * 2.4) * 0.9, 0.3 + (i % 3) * 0.1, Math.cos(i * 2.4) * 0.6); c.rotation.set(i, i * 0.7, 0); crystals.add(c); }
  const sample = grp('sample'); const disc = new THREE.Mesh(new THREE.CylinderGeometry(1.2, 1.2, 0.08, 64), new THREE.MeshStandardMaterial({ color: '#9E2E1E', roughness: 0.8 })); disc.position.y = 0.05; sample.add(disc);
  const nano = grp('nano'); for (let i = 0; i < 70; i++) { const s = new THREE.Mesh(new THREE.SphereGeometry(0.06 + (i % 4) * 0.025, 20, 14), new THREE.MeshStandardMaterial({ color: '#C8562A', roughness: 0.35, emissive: '#6A1E0A', emissiveIntensity: 0.3 })); const a = i * 2.39996, r = 0.15 + Math.sqrt(i) * 0.12; s.position.set(Math.cos(a) * r, 0.5 + Math.sin(i * 1.3) * 0.25, Math.sin(a) * r); nano.add(s); }
  const cut = grp('cut'); P.cutaway(cut, { layers: [['#9FD3EE', 1.6], ['#6E5E50', 1.0], ['#4A3F36', 1.2]], w: 6, d: 2.4, top: 2.2 });
  const brine = new THREE.Mesh(new THREE.SphereGeometry(1, 40, 24), new THREE.MeshStandardMaterial({ color: '#B8441E', roughness: 0.3, emissive: '#5A1808', emissiveIntensity: 0.35 })); brine.scale.set(1.6, 0.42, 1.6); brine.position.set(-0.4, 0.55, 0); cut.add(brine);
  const microbes = []; for (let i = 0; i < 26; i++) { const m = new THREE.Mesh(new THREE.CapsuleGeometry(0.02, 0.05, 4, 10), new THREE.MeshStandardMaterial({ color: '#9BF2B0', emissive: '#3FBF6A', emissiveIntensity: 0.45 })); m.position.set(-0.4 + Math.sin(i * 2.7) * 0.75, 0.55 + Math.sin(i * 1.9) * 0.08, 1.24); m.rotation.set(i, i * 2, 0); m.visible = false; cut.add(m); microbes.push(m); }
  const show = (...names) => lab.children.forEach((c) => { if (c.name) c.visible = names.includes(c.name); });
  const brineOn = (k) => microbes.forEach((m, i) => (m.visible = k > i / 26));
  const setMax = (x, z, ry, pose) => { G.max.group.position.set(x, 0, z); G.max.group.rotation.y = ry; G.max.pose(pose || {}); };

  return P.run(E, [
    { line: 0, set: G, ...(TH ? { a: [-1.2, 2.2, 8.5], la: [5.2, 3.6, -6.7], look: { aperture: 0.0004 } } : { a: [9.5, 2.6, 12], b: [7.5, 2.9, 9.5], la: [1, 3.4, -6.7] }), note: 'HOOK: red falls pouring from white glacier', upd: () => setMax(-3.2, 4, Math.PI + 0.35), cues: [['boom', 0.05]] },
    { line: 1, set: G, a: [-5.8, 1.3, 8.6], b: [-5.2, 3.0, 9.2], la: [-0.3, 2.6, -5.5], note: 'over Max shoulder: crane up to the falls', upd: () => setMax(-3.2, 4, Math.PI + 0.35, { head: [-8, 0, 0] }) },
    { line: 2, set: G, a: [-18, 13, 22], b: [14, 13, 24], la: [0, 2, -10], note: 'aerial orbit of the glacier tongue', over: (lt) => fact('100+ YEARS UNSOLVED', 1480, 180, lt, 0.4, '#FFD43B') },
    { line: 3, set: G, a: [-9, 1.3, 6], b: [7, 1.7, 6.5], la: [1, 3, -6.7], note: 'low lateral track along the ice front' },
    { line: 4, set: PK, a: [10, 17, 24], b: [3, 15, 22], la: [-2, 0, 1], note: 'tease: pink lake aerial' },
    { line: 5, set: R, a: [0.6, 1.3, 13], b: [0.3, 1.0, 7], la: [0, 0, -12], note: 'tease: steaming river, push' },
    { line: 6, set: D, a: [7, 3.6, 8], b: [-4.5, 3.2, 9], la: [0, 0, 0], note: 'tease: Dallol neon pools, orbit' },
    { line: 7, set: RT, a: [1.6, 0.55, 6.2], b: [0.9, 0.45, 3.4], la: [0, 0.3, 0], note: 'tease: rock and its trail, low push' },
    { line: 8, set: RT, a: [6, 2, 10], b: [10, 9, 18], la: [0, 0, -3], note: 'racetrack crane up: rocks + trails', over: (lt) => fact('DEATH VALLEY, CALIFORNIA', 1440, 180, lt, 0.5) },
    { line: 9, set: G, a: [10, 4, 14], b: [5.5, 3.4, 8], la: [1, 3, -6.7], note: 'title card over the glacier, then #8 badge', upd: () => setMax(-3.2, 4, Math.PI + 0.35),
      over: (lt) => { if (lt < 1.7) titleCard(lt); else P.badgeCard(8, 'BLOOD FALLS', 'Antarctica', lt - 1.7); }, cues: [['impact', 0.15]] },
    { line: 11, set: G, a: [2.8, 1.7, 3.4], b: [2.2, 1.75, 2.6], la: [-0.6, 1.9, -3], note: 'Max on the left third, falls behind him', upd: (lt) => setMax(-1.2, -1.4, 0.65, { head: [0, -20 + 10 * Math.sin(lt * 0.6), 0], lid: -0.1 }), over: (lt) => fact('FOUND IN 1911', 1500, 200, lt, 0.5, '#FFD43B') },
    { line: 12, set: LB, a: [2.6, 1.6, 2.6], b: [-2.4, 1.5, 2.8], la: [0, 0.4, 0], note: 'lab: red crystals = the old guess, orbit', upd: () => show('crystals'), over: (lt) => fact('OLD GUESS: A RED MINERAL', 1460, 200, lt, 0.4, '#FF8A8A') },
    { line: 13, set: LB, a: [0.4, 3.2, 2.6], b: [0.1, 0.9, 0.7], la: [0, 0.05, 0], note: 'lab: microscope dive into the red sample, spheres appear', upd: (lt, d, t, k) => { show('sample', 'nano'); nano.scale.setScalar(Math.max(0.01, seg(k, 0.55, 1) * 0.6)); nano.position.y = 0.05; }, over: (lt) => fact('JOHNS HOPKINS · 2023', 1480, 200, lt, 0.4) },
    { line: 14, set: LB, a: [1.4, 0.9, 1.6], b: [-1.2, 0.7, 1.7], la: [0, 0.5, 0], note: 'iron-rich nanospheres, orbit', upd: (lt) => { show('nano'); nano.scale.setScalar(1); nano.position.y = 0; nano.rotation.y = lt * 0.2; }, over: (lt, d, t, k, cam) => tag('IRON NANOSPHERES', 1450, 220, ...screenOf(V3(0.3, 0.6, 0.2), cam), lt, 0.6), cues: [['impact', 0.1]] },
    { line: 15, set: LB, a: [-2.4, 1.4, 4.6], b: [1.8, 1.2, 4.6], la: [-0.4, 0.8, 1.2], note: 'cutaway: ice on top, ancient salty iron lake below', upd: () => { show('cut'); brineOn(0); }, over: (lt, d, t, k, cam) => { tag('GLACIER ICE', 380, 200, ...screenOf(V3(-1.5, 1.6, 1.2), cam), lt, 0.4); tag('SALTY, IRON-RICH BRINE', 1450, 700, ...screenOf(V3(0.3, 0.55, 1.2), cam), lt, 1.2); } },
    { line: 16, set: G, a: [3.2, 0.7, -1.6], b: [3.0, 2.2, -1.2], la: [1, 1.2, -6.4], note: 'falls meeting the air: rust-red ice, crane up', over: (lt) => fact('IRON + AIR = RUST', 1480, 200, lt, 0.6, '#FF8A5A') },
    { line: 17, set: LB, a: [0.9, 1.1, 3.2], b: [-0.9, 0.9, 3.0], la: [-0.4, 0.55, 0.9], note: 'brine pocket fills with glowing microbes', upd: (lt) => { show('cut'); brineOn(seg(lt, 0.8, 4)); }, over: (lt) => fact('ALIVE IN THE DARK', 1500, 200, lt, 1.0, '#9BF2B0'), cues: [['heartbeat', 0.2, { dur: 3 }]] },
    { line: 19, set: G, a: [-2, 2.2, 10], b: [-6, 6, 20], la: [0, 2.6, -6], note: 'bridge: pull back from Max at the glacier', upd: () => setMax(-3.2, 4, Math.PI + 0.35), cues: [['riser', 2.85, { dur: 1.2 }]] },
  ]);
}
