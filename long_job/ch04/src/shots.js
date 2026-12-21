// Ch 4 · #5 Grand Prismatic Spring
import * as P from './core/places.js';
const { THREE, V3, fact, tag, screenOf, seg } = P;

export function buildShots(E) {
  const PR = P.prismatic(E), LB = P.lab(E), lab = LB.scene;
  const grp = (n) => { const g = new THREE.Group(); g.name = n; lab.add(g); return g; };
  const show = (...names) => lab.children.forEach((c) => { if (c.name) c.visible = names.includes(c.name); });
  // lab 1: microbe groups sorted by temperature over a hot→cool bar
  const temp = grp('temp');
  const bar = new THREE.Mesh(new THREE.BoxGeometry(5, 0.12, 0.5), new THREE.MeshBasicMaterial({ map: P.canvasTex(256, 4, (g, w, h) => { const gr = g.createLinearGradient(0, 0, w, 0); gr.addColorStop(0, '#FF3B2B'); gr.addColorStop(1, '#2B7BFF'); g.fillStyle = gr; g.fillRect(0, 0, w, h); }) })); bar.position.y = 0.1; temp.add(bar);
  const GC = [['#E8F4FF', 0.35], ['#F2D43A', 0.0], ['#F08A2E', 0.0], ['#6E8A3A', 0.0]];
  GC.forEach(([c], j) => { for (let i = 0; i < 14; i++) { const m = new THREE.Mesh(new THREE.CapsuleGeometry(0.05, 0.12, 4, 10), new THREE.MeshStandardMaterial({ color: c, roughness: 0.4, transparent: j === 0, opacity: j === 0 ? 0.55 : 1, emissive: c, emissiveIntensity: 0.15 })); m.position.set(-1.9 + j * 1.27 + Math.sin(i * 2.3) * 0.32, 0.45 + Math.abs(Math.sin(i * 1.7)) * 0.5, Math.cos(i * 2.3) * 0.2); m.rotation.set(i, i * 2, 0); temp.add(m); } });
  // lab 2: layered microbial mat slab
  const mat = grp('mat'); ['#8A4A2A', '#C2562A', '#F09A2E', '#E8D04A', '#7FC6B5'].forEach((c, i) => { const b = new THREE.Mesh(new THREE.BoxGeometry(3.2, 0.16, 2), new THREE.MeshStandardMaterial({ color: c, roughness: 0.7 })); b.position.y = 0.08 + i * 0.17; b.scale.x = 1 - i * 0.06; mat.add(b); });
  const ringP = (r) => V3(r * 0.7, 0.05, r * 0.7);
  const maxBoard = () => P.place(PR, -3, 15, Math.PI, { head: [8, 0, 0] });
  const maxFace = (lt) => P.place(PR, -3, 15, 2.08, { head: [-4, 10 * Math.sin(lt * 0.7), 0], lid: -0.05 });
  const off = () => { PR.max.group.visible = false; };

  return P.run(E, [
    { line: 0, set: PR, a: [0.5, 40, 3], b: [-0.5, 33, 2], la: [0, 0, 0], note: 'HOOK: the giant eye from straight above', upd: off, badge: true, cues: [['impact', 0.1]] },
    { line: 1, set: PR, a: [-5.5, 2.6, 19.5], b: [-4, 2.2, 18.6], la: [0, 0.4, 0], note: 'over Max on the boardwalk, steam rising', upd: maxBoard },
    { line: 2, set: PR, a: [-24, 12, 16], b: [8, 12, 26], la: [0, 0, 0], note: 'wide aerial track: size', upd: off, over: (lt) => fact('UP TO 330 FT ACROSS', 1490, 180, lt, 0.8, '#FFD43B') },
    { line: 3, set: PR, a: [0.2, 7, 4], b: [0.1, 1.2, 0.8], la: [0, -4, 0], focusDist: 2, note: 'plunge toward the deep blue center', upd: off, over: (lt) => fact('121+ FT DEEP', 1500, 180, lt, 0.4, '#7FDDF2'), cues: [['whoosh', 0.1]] },
    { line: 4, set: PR, a: [3, 6, 9], b: [3, 26, 15], la: [0, 0, 0], note: 'crane up to the rainbow, rings labelled', upd: off,
      over: (lt, d, t, k, cam) => { tag('BLUE', 420, 200, ...screenOf(V3(0, 0.05, 0), cam), lt, 2.4); tag('YELLOW', 420, 330, ...screenOf(ringP(6.6), cam), lt, 3.2); tag('ORANGE', 1500, 200, ...screenOf(ringP(8.6), cam), lt, 3.9); tag('BROWN', 1500, 330, ...screenOf(ringP(10.8), cam), lt, 4.6); } },
    { line: 6, set: PR, a: [12, 1.0, 3], b: [9.8, 0.5, 2.2], la: [7, 0, 1.2], note: 'low push over the orange mat: it is alive', upd: off, look: { aperture: 0.003 }, over: (lt) => fact('THERMOPHILES = HEAT LOVERS', 1440, 180, lt, 2.4, '#F09A2E') },
    { line: 8, set: LB, a: [-2.6, 1.8, 4.2], b: [2.4, 1.6, 4.4], la: [0, 0.4, 0], note: 'lab: microbe groups sorted along a hot→cool bar', upd: () => show('temp'),
      over: (lt) => { fact('HOT', 520, 200, lt, 0.5, '#FF6A5A'); fact('COOL', 1400, 200, lt, 1.0, '#7FB0FF'); } },
    { line: 9, set: PR, a: [3, 1.6, 6], b: [1.6, 1.2, 3.6], la: [0, 0, 0], note: 'steam over the hot blue center', upd: off, over: (lt) => fact('HOTTEST WATER', 1490, 180, lt, 0.6, '#FF8A5A') },
    { line: 10, set: PR, a: [0, 14, 0.5], b: [0, 6, 0.2], la: [0, 0, 0], note: 'top-down push into clear blue water', upd: off },
    { line: 11, set: PR, a: [0, 6.5, 1], b: [0, 6.5, 12], la: [0, 0, 6], lb: [0, 0, 17], note: 'fly outward across the rings as they change', upd: off, look: { aperture: 0.0003 },
      over: (lt) => { fact('YELLOW', 1500, 180, lt, 0.8, '#F2D43A'); fact('ORANGE', 1500, 300, lt, 3.8, '#F09A2E'); fact('BROWN + GREEN', 1460, 420, lt, 5.0, '#B0A060'); } },
    { line: 13, set: LB, a: [2.6, 1.4, 2.8], b: [-2.4, 1.2, 3.0], la: [0, 0.45, 0], note: 'lab: layered microbial mat, orbit', upd: () => show('mat'), over: (lt, d, t, k, cam) => tag('MICROBIAL MATS', 1450, 200, ...screenOf(V3(0.6, 0.85, 0.6), cam), lt, 0.5) },
    { line: 14, set: PR, a: [1.5, 2.3, 12.2], b: [0.9, 2.2, 12.8], la: [-3, 2.0, 15], note: 'Max on the boardwalk, facing us', upd: maxFace, focusDist: 5.3, over: (lt) => fact('BILLIONS OF LIVING THINGS', 1440, 180, lt, 2.2, '#7CF29A') },
    { line: 15, set: PR, a: [-6, 5, 22], b: [-10, 30, 40], la: [0, 0, 0], note: 'bridge: pull up and away', upd: maxBoard, cues: [['riser', 1.62, { dur: 1.2 }]] },
  ], { badge: [5, 'GRAND PRISMATIC', 'Yellowstone, Wyoming'] });
}
