// Ch 8 · #1 Racetrack Playa, the rocks that move (payoff + ending)
import * as P from './core/places.js';
const { THREE, V3, fact, tag, screenOf, seg, lerp } = P;
import { ctx } from './core/lib.js';
import { L, Wd } from './core/timing.js';

export function buildShots(E) {
  const BZ = Wd('bulldozed', 17) - L(17) + 0.08;
  const RT = P.racetrack(E), G = P.glacier(E), S = RT.scene;
  G.max.group.visible = false;
  const R0 = RT.rocks[0].m, R0Y = R0.position.y;
  // research kit: GPS boxes on rocks, weather station, camera
  const gps = RT.rocks.map(({ m }) => { const b = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.06, 0.08), new THREE.MeshStandardMaterial({ color: '#FFD43B', emissive: '#7A5A00', emissiveIntensity: 0.3 })); b.position.copy(m.position).add(V3(0, 0.33, 0)); S.add(b); return b; });
  const station = new THREE.Group(); station.position.set(2.2, 0, -1.6); S.add(station);
  const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, 2.4, 8), new THREE.MeshStandardMaterial({ color: '#C8CCD2', metalness: 0.6, roughness: 0.3 })); pole.position.y = 1.2; station.add(pole);
  const cups = new THREE.Group(); cups.position.y = 2.45; station.add(cups); for (let i = 0; i < 3; i++) { const arm = new THREE.Mesh(new THREE.CylinderGeometry(0.01, 0.01, 0.3, 6), pole.material); arm.rotation.z = Math.PI / 2; arm.rotation.y = i * 2.094; arm.position.set(Math.cos(i * 2.094) * 0.15, 0, -Math.sin(i * 2.094) * 0.15); cups.add(arm); const c = new THREE.Mesh(new THREE.SphereGeometry(0.05, 12, 8, 0, Math.PI), new THREE.MeshStandardMaterial({ color: '#E8ECF0' })); c.position.set(Math.cos(i * 2.094) * 0.3, 0, -Math.sin(i * 2.094) * 0.3); cups.add(c); }
  const camRig = new THREE.Group(); camRig.position.set(-2.4, 0, 2.6); S.add(camRig); for (let i = 0; i < 3; i++) { const l = new THREE.Mesh(new THREE.CylinderGeometry(0.015, 0.015, 1.3, 6), pole.material); l.position.set(Math.cos(i * 2.094) * 0.18, 0.6, Math.sin(i * 2.094) * 0.18); l.rotation.set(Math.sin(i * 2.094) * 0.25, 0, -Math.cos(i * 2.094) * 0.25); camRig.add(l); }
  const body = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.16, 0.3), new THREE.MeshStandardMaterial({ color: '#22262C' })); body.position.y = 1.3; camRig.add(body);
  const kit = (on) => { gps.forEach((b) => (b.visible = on)); station.visible = on; camRig.visible = on; };
  // pond + ice states
  const ICE0 = RT.ice.map((p) => p.position.clone());
  const sheet = new THREE.Mesh(new THREE.PlaneGeometry(120, 120), new THREE.MeshPhysicalMaterial({ color: '#E6F4FF', roughness: 0.05, transparent: true, opacity: 0.5, clearcoat: 1 })); sheet.rotation.x = -Math.PI / 2; sheet.position.y = 0.09; S.add(sheet);
  const state = (s, k = 0) => {
    RT.pond.visible = s !== 'dry'; RT.pond.material.opacity = s === 'fill' ? 0.55 * k : 0.55; sheet.visible = s === 'frozen';
    RT.ice.forEach((p, i) => { p.visible = s === 'panels' || s === 'push' || s === 'slide'; p.position.copy(ICE0[i]); if (s === 'push' || s === 'slide') p.position.z += lerp(3.2, 0, s === 'push' ? k : 0) - (s === 'slide' ? k * 1.4 : 0); });
    R0.position.z = s === 'slide' ? -k * 1.4 : 0; R0.position.y = R0Y;
    RT.key.intensity = s === 'frozen' ? 0.7 : 3.6;
  };
  const P0 = new THREE.Mesh(new THREE.BoxGeometry(3, 0.05, 2.5), RT.ice[0].material); P0.position.set(0, 0.12, 1.6); S.add(P0);
  const p0 = (s, k) => { P0.visible = s === 'panels' || s === 'push' || s === 'slide'; P0.position.z = s === 'push' ? lerp(4.6, 1.6, k) : s === 'slide' ? 1.6 - k * 1.4 : 1.9; };
  const trail0 = new THREE.Mesh(new THREE.PlaneGeometry(0.34, 1), new THREE.MeshStandardMaterial({ color: '#8C7858', roughness: 1 })); trail0.rotation.x = -Math.PI / 2; trail0.position.y = 0.014; S.add(trail0);
  const grow = (k) => { trail0.visible = k > 0; trail0.scale.y = Math.max(0.01, k * 1.4); trail0.position.z = -k * 1.4 / 2 + 0.2; };
  const off = () => { RT.max.group.visible = false; };
  const maxAt = (x, z, ry, pose) => () => { const m = RT.max; m.group.visible = true; m.group.position.set(x, 0, z); m.group.rotation.y = ry; m.pose(pose || {}); };
  const U = (s, m, extra) => (lt, d, t, k) => { kit(false); state(s, k); p0(s, k); grow(0); (m || off)(lt, d, t, k); extra && extra(lt, d, t, k); };
  const rec = (lt) => { if (Math.floor(lt * 2) % 2) return; ctx.fillStyle = '#FF3B3B'; ctx.beginPath(); ctx.arc(1640, 120, 16, 0, 7); ctx.fill(); ctx.font = '800 40px Inter'; ctx.fillStyle = '#FFFFFF'; ctx.fillText('REC', 1668, 134); };

  return P.run(E, [
    { line: 0, set: RT, a: [1.3, 0.42, 5.2], b: [0.9, 0.42, 3.1], la: [0, 0.3, -1], note: 'HOOK: a lone rock and its long trail, low push', upd: U('dry'), badge: true, cues: [['impact', 0.1]] },
    { line: 1, set: RT, a: [-30, 24, 42], b: [-8, 21, 46], la: [0, 0, 0], note: 'aerial: flat playa ringed by mountains', upd: U('dry'), over: (lt) => fact('DEATH VALLEY, CALIFORNIA', 1440, 180, lt, 0.6) },
    { line: 2, set: RT, a: [4.4, 1.6, 4.6], b: [4.0, 1.55, 3.8], la: [0.4, 1.0, 0.3], note: 'Max beside the biggest rock for scale', upd: U('dry', maxAt(0.95, 0.75, -1.8, { head: [24, 0, 0], lid: -0.1 })), over: (lt) => fact('UP TO 700 LB', 1530, 180, lt, 2.6, '#FFD43B'), cues: [['impact', 2.6]] },
    { line: 3, set: RT, a: [9, 6, 12], b: [-7, 6, 12], la: [0, 0, -3], note: 'aerial track over rocks and their trails', upd: U('dry') },
    { line: 4, set: RT, a: [0.4, 0.35, 15], b: [0.35, 0.4, 9.5], la: [0, 0.25, 0], note: 'down the length of a trail toward its rock', upd: U('dry') },
    { line: 5, set: RT, a: [-2.2, 0.9, 2.6], b: [-2.0, 0.9, 2.4], la: [0, 0.35, 0], note: 'static: the rock just sits there, nothing moves', upd: U('dry'), over: (lt) => fact('NOBODY EVER SAW IT', 1480, 180, lt, 0.5, '#FF8A8A') },
    { line: 7, set: RT, a: [12, 8, 0], b: [0, 8, 13], la: [0, 0, -3], note: 'orbit: studied since the 1940s', upd: U('dry'), over: (lt) => fact('STUDIED SINCE THE 1940s', 1450, 180, lt, 0.6, '#FFD43B') },
    { line: 8, set: RT, a: [-1.6, 0.7, 4], b: [1.6, 0.7, 4], la: [0, 0.3, 0], note: 'theories pop up: wind, magnetism, prank', upd: U('dry'),
      over: (lt) => { fact('HURRICANE WINDS?', 1500, 170, lt, 0.2, '#FF8A8A'); fact('MAGNETISM?', 1500, 290, lt, 1.4, '#FF8A8A'); fact('A PRANK?', 1500, 410, lt, 2.3, '#FF8A8A'); } },
    { line: 9, set: RT, a: [5, 2.2, 6], b: [-3, 2.4, 7], la: [0.5, 0.8, -0.5], note: 'GPS boxes on rocks, weather station, camera: Max waits', upd: (lt, d, t, k) => { U('dry', maxAt(1.4, 1.6, -0.6, { head: [6, 0, 0] }))(lt, d, t, k); kit(true); cups.rotation.y = t * 3; }, over: (lt) => fact('WINTER 2011', 1530, 180, lt, 0.6, '#FFD43B') },
    { line: 10, set: RT, a: [-2.3, 1.35, 2.3], b: [-2.0, 1.3, 1.6], la: [0, 0.3, -1], note: "the camera's view: recording, December 2013", upd: (lt, d, t, k) => { U('dry')(lt, d, t, k); kit(true); camRig.visible = false; cups.rotation.y = t * 3; }, over: (lt) => { rec(lt); fact('DECEMBER 2013', 1480, 280, lt, 0.5, '#FFFFFF'); } },
    { line: 11, set: RT, a: [8, 3.4, 9], b: [6, 3.0, 7], la: [0, 0, -2], note: 'rain: a shallow pond spreads over the playa', upd: U('fill'), over: (lt) => fact('A FEW INCHES DEEP', 1490, 180, lt, 1.2, '#7FDDF2'), cues: [['bubbles', 0.3, { dur: 3 }]] },
    { line: 12, set: RT, a: [-6, 2.2, 6], b: [-4, 2.0, 5], la: [0, 0, -1], note: 'night: the pond freezes into a thin sheet', upd: U('frozen'), look: { exposure: 0.55 }, over: (lt) => fact('ICE < 1/4 INCH THICK', 1470, 180, lt, 0.6, '#BFE6FF') },
    { line: 13, set: RT, a: [3, 0.6, 5.5], b: [2.2, 0.55, 4.4], la: [0, 0.1, -1], note: 'morning: ice cracks into floating panels', upd: U('panels'), cues: [['impact', 0.5, { gain: 0.6 }]] },
    { line: 14, set: RT, a: [5, 1.4, 3], b: [4.2, 1.2, 1.6], la: [0, 0.1, 0.5], note: 'a light breeze pushes the panels into the rock', upd: U('push'), over: (lt) => fact('≈ 10 MPH BREEZE', 1500, 180, lt, 0.6, '#FFFFFF'), cues: [['whoosh', 0.2, { gain: 0.4 }]] },
    { line: 15, set: RT, a: [1.6, 0.55, 1.8], b: [1.4, 0.55, 0.4], la: [0, 0.3, -0.4], lb: [0, 0.3, -1.6], note: 'the rock slides, carving its trail, camera follows', upd: (lt, d, t, k) => { U('slide')(lt, d, t, k); grow(k); }, over: (lt) => fact('A FEW INCHES PER SECOND', 1450, 180, lt, 0.6, '#FFD43B') },
    { line: 16, set: RT, a: [-1.8, 0.4, -0.6], b: [-1.6, 0.6, -1.6], la: [0, 0.3, -1.2], note: 'low side: still sliding, minutes on the clock', upd: (lt, d, t, k) => { U('slide')(lt, d, t, 1); grow(1); },
      over: (lt, d) => fact(`${String(Math.round(16 * P.clamp(lt / (d * 0.85)))).padStart(2, '0')}:00 MIN`, 1520, 180, 9, 0, '#FFD43B', 64), cues: [['ticks', 0.1, { dur: 2.4 }]] },
    { line: 17, set: RT, a: [1.0, 0.5, 0.6], b: [0.8, 0.45, 0.2], la: [0, 0.25, -1.0], note: 'BIG REVEAL: the ice shoves the rock (shake)', upd: (lt, d, t, k) => { U('slide')(lt, d, t, 0.6 + k * 0.4); grow(0.6 + k * 0.4); }, shakeAt: BZ, over: (lt) => fact('PUSHED BY ICE', 1500, 180, lt, BZ, '#7FDDF2', 60), cues: [['boom', BZ - 0.05]] },
    { line: 18, set: RT, a: [-3.2, 1.7, 3.2], b: [-2.8, 1.7, 2.6], la: [-0.4, 1.4, 0.2], note: 'Max at dawn by the rock, mystery solved', upd: U('dry', maxAt(-0.6, 0.4, 2.3, { head: [-4, 0, 0], lid: -0.05 })), focusDist: 3.9, over: (lt) => fact('MYSTERY SOLVED', 1500, 180, lt, 1.6, '#7CF29A') },
    { line: 19, set: G, a: [8, 2.8, 10], b: [6.5, 3.0, 8.5], la: [1, 3.3, -6.7], note: 'callback: the bleeding glacier from the start', upd: () => {} },
    { line: 20, set: RT, a: [2, 1.4, 6], b: [5, 5, 16], la: [0, 0.5, 0], note: 'pull back over the playa', upd: U('dry', maxAt(-0.6, 0.4, 2.3)) },
    { line: 21, set: RT, a: [-9, 3.2, 12], b: [-9.5, 3.4, 12.6], la: [-5.5, 1.2, 0], note: 'end screen: calm wide, subject on the left, right half free', upd: U('dry', maxAt(-0.6, 0.4, 2.3)) },
  ], { badge: [1, 'THE ROCKS THAT MOVE', 'Racetrack Playa, California'] });
}
