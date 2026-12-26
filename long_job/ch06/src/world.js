// Neutron star long video: shared sets + shot helpers (16:9). Copied into every chapter's src/.
import * as THREE from 'three';
import { ctx, W, H, clamp, lerp, seg, eo, eio, eob, rnd } from './core/lib.js';
import { L, Wd, T } from './core/timing.js';
import { camera, lightRig } from './core/engine.js';
import { Human } from './core/human.js';
import { host } from './core/host.js';
import * as SETS from './core/sets.js';
import { label, pill, warning, blackout } from './core/look2d.js';
import { smooth, backOut, expoIn, slam, logLerp, shake, hit } from './core/ease.js';

export const V3 = (x, y, z) => new THREE.Vector3(x, y, z);
export const lerpV = (a, b, k) => a.clone().lerp(b, k);
export function screen(p, cam) { const v = p.clone().project(cam); return [(v.x + 1) / 2 * W, (1 - v.y) / 2 * H]; }
const CY = '#4FD1E8', RED = '#FF4D4D', GOLD = '#FFC94A', AMB = '#FFB648';

function canvasTex(w, h, draw) { const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d'), w, h); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t; }
function glowTex(inner, outer) { return canvasTex(256, 256, (g) => { const gr = g.createRadialGradient(128, 128, 0, 128, 128, 128); gr.addColorStop(0, inner); gr.addColorStop(0.25, outer); gr.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = gr; g.fillRect(0, 0, 256, 256); }); }
function sprite(tex, s, op = 1) { const m = new THREE.Sprite(new THREE.SpriteMaterial({ map: tex, blending: THREE.AdditiveBlending, depthWrite: false, transparent: true, opacity: op })); m.scale.set(s, s, 1); return m; }
function stars(n, r, seed = 1) {
  const p = new Float32Array(n * 3), c = new Float32Array(n * 3);
  for (let i = 0; i < n; i++) { const u = rnd(i * 3.1 + seed) * 2 - 1, a = rnd(i * 7.7 + seed) * Math.PI * 2, s = Math.sqrt(1 - u * u); p.set([r * s * Math.cos(a), r * u, r * s * Math.sin(a)], i * 3); const w = 0.35 + 0.65 * rnd(i * 1.3 + seed) ** 3, warm = rnd(i * 5.1); c.set([w * (warm > 0.7 ? 1 : 0.8), w * 0.88, w * (warm > 0.7 ? 0.75 : 1)], i * 3); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(p, 3)); g.setAttribute('color', new THREE.BufferAttribute(c, 3));
  return new THREE.Points(g, new THREE.PointsMaterial({ size: r * 0.0035, vertexColors: true, sizeAttenuation: true, depthWrite: false }));
}
function nebula() { return canvasTex(1024, 512, (g, w, h) => { g.fillStyle = '#020309'; g.fillRect(0, 0, w, h); for (let i = 0; i < 26; i++) { const x = rnd(i) * w, y = h * (0.3 + 0.4 * rnd(i + 9)), r = 60 + 160 * rnd(i + 3); const gr = g.createRadialGradient(x, y, 0, x, y, r); const warm = i % 3 === 0; gr.addColorStop(0, warm ? 'rgba(120,40,30,0.22)' : 'rgba(30,60,120,0.2)'); gr.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = gr; g.fillRect(0, 0, w, h); } }); }

// ── the neutron star itself ──────────────────────────────────────────────
const STAR_VS = 'varying vec3 vN; varying vec3 vV; varying vec3 vP; void main(){ vP = position; vec4 mv = modelViewMatrix * vec4(position,1.0); vN = normalize(normalMatrix * normal); vV = normalize(-mv.xyz); gl_Position = projectionMatrix * mv; }';
const STAR_FS = `uniform float uT, uHot, uAx; uniform vec3 uPole; varying vec3 vN; varying vec3 vV; varying vec3 vP;
  float h(vec3 p){ return fract(sin(dot(p, vec3(12.9898,78.233,37.719)))*43758.5453); }
  float n3(vec3 p){ vec3 i=floor(p), f=fract(p); f=f*f*(3.0-2.0*f); return mix(mix(mix(h(i),h(i+vec3(1,0,0)),f.x),mix(h(i+vec3(0,1,0)),h(i+vec3(1,1,0)),f.x),f.y),mix(mix(h(i+vec3(0,0,1)),h(i+vec3(1,0,1)),f.x),mix(h(i+vec3(0,1,1)),h(i+vec3(1,1,1)),f.x),f.y),f.z); }
  void main(){ vec3 p = normalize(vP); float mu = abs(dot(normalize(vN), normalize(vV)));
    float cells = n3(p*9.0 + uT*0.15)*0.6 + n3(p*23.0 - uT*0.2)*0.4;
    vec3 base = mix(vec3(0.05,0.25,0.55), vec3(0.30,0.80,1.0), pow(mu,0.7)); base *= 0.75 + 0.5*cells;
    float ex = 40.0 / max(uHot, 1.0); float pole = max(pow(max(dot(p, normalize(uPole)),0.0), ex), pow(max(dot(p, -normalize(uPole)),0.0), ex));
    vec3 hot = vec3(1.0,0.42,0.12) * (0.6 + 0.4*cells);
    vec3 col = mix(base, hot*2.4, clamp(pole*uHot,0.0,1.0));
    col += vec3(0.2,0.6,1.0) * pow(1.0-mu, 3.0) * 0.8;
    gl_FragColor = vec4(col*uAx, 1.0); }`;
const BEAM_FS = `uniform float uOp; uniform vec3 uCol; varying vec2 vUv; varying vec3 vN; varying vec3 vV; void main(){ float a = (1.0-vUv.y); float f = pow(abs(dot(normalize(vN), normalize(vV))), 2.0); float base = smoothstep(0.0, 0.12, vUv.y); gl_FragColor = vec4(uCol * a * uOp * f * (0.3 + 0.7*base), 1.0); }`;
const BEAM_VS = 'varying vec2 vUv; varying vec3 vN; varying vec3 vV; void main(){ vUv = uv; vec4 mv = modelViewMatrix * vec4(position,1.0); vN = normalize(normalMatrix * normal); vV = normalize(-mv.xyz); gl_Position = projectionMatrix * mv; }';
const UV_VS = 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }';

export function starObject() {
  const g = new THREE.Group(), spinG = new THREE.Group(), magG = new THREE.Group(); g.add(spinG); spinG.add(magG); magG.rotation.z = THREE.MathUtils.degToRad(24);
  const mat = new THREE.ShaderMaterial({ uniforms: { uT: { value: 0 }, uHot: { value: 1 }, uAx: { value: 1 }, uPole: { value: V3(0, 1, 0) } }, vertexShader: STAR_VS, fragmentShader: STAR_FS });
  const ball = new THREE.Mesh(new THREE.SphereGeometry(1, 96, 64), mat); magG.add(ball);
  const glow = sprite(glowTex('rgba(150,220,255,0.9)', 'rgba(40,120,255,0.35)'), 5.2, 0.8); g.add(glow);
  const beams = [];
  for (const s of [1, -1]) {
    const bm = new THREE.ShaderMaterial({ uniforms: { uOp: { value: 0.8 }, uCol: { value: new THREE.Color('#7FE3FF') } }, vertexShader: BEAM_VS, fragmentShader: BEAM_FS, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide });
    const geo = new THREE.CylinderGeometry(1.5, 0.12, 14, 48, 1, true); geo.translate(0, 7.9, 0); if (s < 0) geo.rotateZ(Math.PI);
    // flip uv.y so the base (near the star) is bright
    const uv = geo.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setY(i, s > 0 ? 1 - uv.getY(i) : uv.getY(i));
    const m = new THREE.Mesh(geo, bm); magG.add(m); beams.push(m);
  }
  // dipole field lines r = Lsin^2(theta)
  const lines = new THREE.Group(); const lm = new THREE.MeshBasicMaterial({ color: new THREE.Color('#58C8FF'), transparent: true, opacity: 0.4, blending: THREE.AdditiveBlending, depthWrite: false });
  for (const Lr of [1.7, 2.5, 3.6]) for (let k = 0; k < 8; k++) {
    const pts = []; const th0 = Math.asin(Math.sqrt(1.02 / Lr));
    for (let i = 0; i <= 60; i++) { const th = th0 + (Math.PI - 2 * th0) * i / 60, r = Lr * Math.sin(th) ** 2, ph = k * Math.PI / 4; pts.push(V3(r * Math.sin(th) * Math.cos(ph), r * Math.cos(th), r * Math.sin(th) * Math.sin(ph))); }
    lines.add(new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 60, 0.012, 5), lm));
  }
  magG.add(lines);
  const flare = new THREE.Mesh(new THREE.SphereGeometry(1, 48, 32), new THREE.ShaderMaterial({ uniforms: { uOp: { value: 0 } }, vertexShader: STAR_VS, fragmentShader: 'uniform float uOp; varying vec3 vN; varying vec3 vV; void main(){ float f = pow(1.0-abs(dot(normalize(vN),normalize(vV))),2.0); gl_FragColor = vec4(vec3(0.5,0.85,1.0)*f*uOp,1.0); }', transparent: true, depthWrite: false, blending: THREE.AdditiveBlending }));
  g.add(flare);
  return {
    group: g, ball, glow, beams, lines, flare, mat,
    /** t seconds; o = { spin (rev/s visual), beam 0..1, field 0..1, hot 0..1, flare 0..1 (radius grows), glow } */
    update(t, o = {}) {
      spinG.rotation.y = t * (o.spin ?? 0.5) * Math.PI * 2; mat.uniforms.uT.value = t; mat.uniforms.uHot.value = o.hot ?? 1; mat.uniforms.uAx.value = 0.65 * (o.bright ?? 1);
      beams.forEach((b) => { b.visible = (o.beam ?? 1) > 0.01; b.material.uniforms.uOp.value = 0.55 * (o.beam ?? 1); });
      lines.visible = (o.field ?? 0) > 0.01; lm.opacity = 0.45 * (o.field ?? 0);
      const f = o.flare ?? 0; flare.visible = f > 0; flare.scale.setScalar(1 + f * 6); flare.material.uniforms.uOp.value = (1 - f) * 1.4;
      glow.material.opacity = 0.35 * (o.glow ?? 1);
    },
  };
}

export function spaceSet(E) {
  const scene = new THREE.Scene(); scene.background = nebula(); scene.background.mapping = THREE.EquirectangularReflectionMapping;
  scene.add(stars(2600, 90));
  const S = starObject(); scene.add(S.group);
  return { scene, S };
}

// ── the ship cabin with Max + copilot ────────────────────────────────────
export function cabinSet(E) {
  const scene = new THREE.Scene(); scene.background = new THREE.Color('#05070C'); scene.environment = E.envMap; scene.environmentIntensity = 0.18;
  const std = (c, r = 0.7, o = {}) => new THREE.MeshStandardMaterial({ color: c, roughness: r, ...o });
  // back wall with a round window (centre x -0.55, y 1.55)
  const sh = new THREE.Shape(); sh.moveTo(-4, -1); sh.lineTo(4, -1); sh.lineTo(4, 4); sh.lineTo(-4, 4); sh.lineTo(-4, -1);
  const hole = new THREE.Path(); hole.absarc(-0.55, 1.55, 0.78, 0, Math.PI * 2, true); sh.holes.push(hole);
  const wall = new THREE.Mesh(new THREE.ShapeGeometry(sh, 64), std('#2A3140', 0.6)); wall.position.z = -1.5; wall.receiveShadow = true; scene.add(wall);
  const rim = new THREE.Mesh(new THREE.TorusGeometry(0.8, 0.055, 16, 96), std('#9AA4B5', 0.35, { metalness: 0.7 })); rim.position.set(-0.55, 1.55, -1.48); scene.add(rim);
  // ribs + panels
  for (const x of [-2.2, 1.0, 2.4]) { const r = new THREE.Mesh(new THREE.BoxGeometry(0.14, 4, 0.25), std('#343C4D', 0.5)); r.position.set(x, 1.5, -1.4); scene.add(r); }
  const floor = new THREE.Mesh(new THREE.PlaneGeometry(10, 10), std('#1D2230', 0.8)); floor.rotation.x = -Math.PI / 2; floor.receiveShadow = true; scene.add(floor);
  const desk = new THREE.Mesh(new THREE.BoxGeometry(2.6, 0.08, 0.6), std('#3A4255', 0.45)); desk.position.set(0.35, 0.78, 0.75); desk.castShadow = true; scene.add(desk);
  const lamps = [];
  for (let i = 0; i < 10; i++) { const c = i % 3 === 0 ? AMB : i % 3 === 1 ? '#3FD0FF' : '#7CF29A'; const b = new THREE.Mesh(new THREE.BoxGeometry(0.07, 0.025, 0.04), new THREE.MeshBasicMaterial({ color: new THREE.Color(c).multiplyScalar(0.8) })); b.position.set(-0.85 + i * 0.13, 0.83, 0.55); scene.add(b); lamps.push(b); }
  const scr = new THREE.Mesh(new THREE.PlaneGeometry(0.55, 0.32), new THREE.MeshBasicMaterial({ color: new THREE.Color('#0F3550') })); scr.position.set(1.15, 1.05, 0.95); scr.rotation.set(-0.5, -0.4, 0); scene.add(scr);
  // seats
  const seatM = std('#22262F', 0.55);
  for (const x of [0, 0.95]) { const s = new THREE.Mesh(new THREE.BoxGeometry(0.55, 0.1, 0.5), seatM); s.position.set(x, 0.6, -0.02); scene.add(s); const b = new THREE.Mesh(new THREE.BoxGeometry(0.55, 0.6, 0.1), seatM); b.position.set(x, 0.92, -0.32); b.castShadow = true; scene.add(b); }
  // outside: the star seen through the window
  const outside = new THREE.Group(); outside.position.set(-0.9, 1.75, -9); scene.add(outside);
  const sky = stars(700, 30, 5); sky.position.set(0, 0, -20); outside.add(sky);
  const S = starObject(); S.group.scale.setScalar(0.25); outside.add(S.group);
  // people (face the camera, +z)
  const max = host(); max.group.position.set(0, 0, 0); scene.add(max.group);
  const co = new Human({ skin: '#7A4E36', shirt: '#2F6E8E', pants: '#2B2F3A', hair: '#15100D', iris: '#2A1A10' }); co.group.position.set(0.95, 0, 0); co.group.rotation.y = -0.25; scene.add(co.group);
  // light: warm key front-right, soft fill left, cool rim from the window
  const Lr = lightRig(scene, { key: '#FFD9B5', keyI: 3.0, keyPos: [1.8, 2.6, 3.2], target: [0.2, 1.3, 0], rimCol: '#7FC8FF', rimI: 2.4, sky: '#9FB4D8', ground: '#2A2228', hemiI: 0.55, shadowBox: 2.5 });
  Lr.rim.position.set(-1.2, 2.4, -3);
  const fill = new THREE.DirectionalLight('#FFE7D2', 0.9); fill.position.set(-2.2, 1.8, 2.5); scene.add(fill);
  const winL = new THREE.PointLight('#6FC6FF', 1.4, 4, 2); winL.position.set(-0.55, 1.6, -1.2); scene.add(winL);
  return { scene, max, co, S, outside, lamps, winL };
}

// Max seated: emotion presets that change ON a word. e = 'calm' | 'curious' | 'shocked' | 'worried' | 'relieved' | 'talk'
const EMO = {
  calm: { head: [-3, 0, 0], spine: [0, 0, 0], lid: -0.1 },
  talk: { head: [-3, 4, 2], spine: [2, 0, 0], lid: -0.12 },
  curious: { head: [-4, 6, 8], spine: [5, 0, 0], lid: -0.12 },
  shocked: { head: [-9, 0, 0], spine: [-5, 0, 0], lid: -0.4 },
  worried: { head: [3, 0, 0], spine: [3, 0, 0], lid: -0.22 },
  relieved: { head: [4, 0, 0], spine: [-2, 0, 0], lid: 0.15 },
};
export function act(h, t, lt, o = {}) {
  // o: { from, to, at (seconds into shot when emotion switches), turn (0..1 look back at window), look:[x,y], seed }
  const A = EMO[o.from || 'calm'], B = EMO[o.to || o.from || 'calm'], k = smooth(seg(lt, o.at ?? 0, (o.at ?? 0) + 0.35));
  const mix3 = (a, b) => a.map((v, i) => lerp(v, b[i], k));
  const head = mix3(A.head, B.head), spine = mix3(A.spine, B.spine); let lid = lerp(A.lid, B.lid, k);
  const sd = o.seed ?? 0, sway = Math.sin(t * 0.9 + sd) * 1.4, nod = Math.sin(t * 1.7 + sd) * 1.2;
  const flinch = (o.to === 'shocked' && o.at != null) ? -4 * hit(lt - o.at, 7) : 0;
  const turn = o.turn ?? 0, wor = (o.to === 'worried' || o.from === 'worried') ? Math.sin(t * 2.3) * 3 * k : 0;
  head[0] += nod + flinch; head[1] += turn * -38 + wor + (o.yaw ?? 0); head[2] += sway * 0.6; spine[2] += sway; spine[1] += turn * -12;
  // blink every ~3 s
  const bp = (t + sd * 1.7) % 3.1; if (bp < 0.12) lid = 1;
  const lk = o.look || [turn * -20 + (o.to === 'worried' ? Math.sin(t * 3.1) * 10 * k : 0), -2];
  const arms = o.arms ?? 0;  // 0 rest on lap, 1 gesture
  const g = Math.sin(t * 2.1 + sd) * 6 * arms;
  h.pose({ head, spine, lid, look: lk, hipL: [88, 0, 4], hipR: [88, 0, 4], knL: 86, knR: 86, shL: [28 + g, 0, 10], elL: 55 + g, shR: [28 - g + arms * 20, 0, 10], elR: 55 + arms * 30 });
  h.hips.position.y = 0.66; h.hips.position.z = 0.0;
  h.parts[0].scale.set(1 + 0.012 * Math.sin(t * 1.6 + sd), 1 + 0.02 * Math.sin(t * 1.6 + sd), 1 + 0.025 * Math.sin(t * 1.6 + sd));
}
export const FACE = V3(0, 1.43, 0.03), COFACE = V3(0.95, 1.43, 0.03);

// ── x-ray body (stretching) ──────────────────────────────────────────────
export function xraySet(E) {
  const X = SETS.xrayStage(E); const m = host(); const xm = SETS.xrayMaterial(); m.setBodyMaterial(xm); X.scene.add(m.group);
  X.scene.background = new THREE.Color('#03060D');
  const pull = sprite(glowTex('rgba(160,225,255,0.9)', 'rgba(40,120,255,0.3)'), 3.0, 0.9); pull.position.set(0, -1.2, 0); X.scene.add(pull);
  X.scene.add(stars(800, 40, 9));
  const key = new THREE.DirectionalLight('#FFE0C8', 1.6); key.position.set(1.5, 2.5, 3); X.scene.add(key);
  return { ...X, m, xm, pull };
}
// ── atoms in a magnetic field ────────────────────────────────────────────
export function atomSet(E) {
  const scene = new THREE.Scene(); scene.background = new THREE.Color('#02050B'); scene.add(stars(600, 40, 4));
  const atoms = [];
  for (let i = 0; i < 9; i++) {
    const g = new THREE.Group(); g.position.set((i % 3 - 1) * 1.3, (Math.floor(i / 3) - 1) * 1.1, -0.3 * (i % 2));
    const nuc = new THREE.Mesh(new THREE.SphereGeometry(0.08, 24, 16), new THREE.MeshStandardMaterial({ color: '#FF9A4A', emissive: '#FF6A1A', emissiveIntensity: 0.6, roughness: 0.4 }));
    const cl = new THREE.Mesh(new THREE.SphereGeometry(0.42, 48, 32), SETS.xrayMaterial(CY, 0.9)); g.add(nuc, cl); scene.add(g); atoms.push({ g, cl });
  }
  scene.add(new THREE.AmbientLight('#8899AA', 0.6)); const k = new THREE.DirectionalLight('#FFFFFF', 1.2); k.position.set(2, 3, 4); scene.add(k);
  const fl = new THREE.Group(); const fm = new THREE.MeshBasicMaterial({ color: '#2F7FB8', transparent: true, opacity: 0.35 });
  for (let i = 0; i < 12; i++) { const c = new THREE.Mesh(new THREE.CylinderGeometry(0.008, 0.008, 6, 6), fm); c.position.set(-2.2 + i * 0.4, 0, -1.2); fl.add(c); } scene.add(fl);
  return { scene, atoms, fl, fm, squeeze(k) { atoms.forEach(({ cl }) => cl.scale.set(1 - 0.85 * k, 1 + 1.6 * k, 1 - 0.85 * k)); fm.opacity = 0.15 + 0.5 * k; } };
}
// ── Earth (2004 flare) ───────────────────────────────────────────────────
export function earthSet(E) {
  const scene = new THREE.Scene(); scene.background = nebula(); scene.background.mapping = THREE.EquirectangularReflectionMapping; scene.add(stars(2000, 90, 2));
  const tex = canvasTex(1024, 512, (g, w, h) => {
    g.fillStyle = '#123E78'; g.fillRect(0, 0, w, h);
    const v = (x, y) => Math.sin(x * 0.011) * Math.cos(y * 0.017) + 0.6 * Math.sin(x * 0.027 + 1.3) * Math.sin(y * 0.031 + 0.7) + 0.35 * Math.sin(x * 0.06 + y * 0.05);
    const img = g.getImageData(0, 0, w, h); for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const n = v(x, y), i = (y * w + x) * 4, lat = Math.abs(y / h - 0.5) * 2; if (lat > 0.86) { img.data.set([225, 235, 245], i); } else if (n > 0.55) { const d = lat > 0.55 ? [120, 120, 95] : n > 0.95 ? [140, 115, 80] : [70, 120, 60]; img.data.set(d, i); } } g.putImageData(img, 0, 0);
  });
  const earth = new THREE.Mesh(new THREE.SphereGeometry(1, 96, 64), new THREE.MeshStandardMaterial({ map: tex, roughness: 0.85 })); scene.add(earth);
  const atm = new THREE.Mesh(new THREE.SphereGeometry(1.06, 64, 48), new THREE.ShaderMaterial({ uniforms: { uCol: { value: new THREE.Color('#5FB4FF') }, uI: { value: 1 } }, vertexShader: STAR_VS, fragmentShader: 'uniform vec3 uCol; uniform float uI; varying vec3 vN; varying vec3 vV; void main(){ float f = pow(1.0-abs(dot(normalize(vN),normalize(vV))),3.0); gl_FragColor = vec4(uCol*f*uI*0.55,1.0); }', transparent: true, depthWrite: false, blending: THREE.AdditiveBlending }));
  scene.add(atm);
  const sun = new THREE.DirectionalLight('#FFF2E0', 2.8); sun.position.set(-1.5, 1.5, 4); scene.add(sun); scene.add(new THREE.AmbientLight('#203050', 0.35));
  // incoming flare wavefront (a glowing disc travelling along -x)
  const wave = new THREE.Mesh(new THREE.PlaneGeometry(6, 6), new THREE.ShaderMaterial({ uniforms: { uOp: { value: 0 } }, vertexShader: UV_VS, fragmentShader: 'uniform float uOp; varying vec2 vUv; void main(){ float r = length(vUv-0.5)*2.0; float a = smoothstep(1.0,0.0,r); gl_FragColor = vec4(vec3(0.3,0.7,1.0)*a*a*uOp*0.5,1.0); }', transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide }));
  wave.rotation.y = Math.PI / 2; scene.add(wave);
  return { scene, earth, atm, wave };
}
// ── merger + gold ────────────────────────────────────────────────────────
export function mergerSet(E) {
  const scene = new THREE.Scene(); scene.background = nebula(); scene.background.mapping = THREE.EquirectangularReflectionMapping; scene.add(stars(2200, 90, 7));
  const a = starObject(), b = starObject(); [a, b].forEach((s) => { s.group.scale.setScalar(0.5); s.update(0, { beam: 0, field: 0 }); scene.add(s.group); });
  const rings = []; for (let i = 0; i < 6; i++) { const r = new THREE.Mesh(new THREE.RingGeometry(0.98, 1, 128), new THREE.MeshBasicMaterial({ color: '#5FC8FF', transparent: true, opacity: 0.0, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, depthWrite: false })); r.rotation.x = -Math.PI / 2; scene.add(r); rings.push(r); }
  const n = 2600, pos = new Float32Array(n * 3), dir = []; for (let i = 0; i < n; i++) { const u = rnd(i * 1.7) * 2 - 1, ph = rnd(i * 2.9) * 6.283, s = Math.sqrt(1 - u * u); dir.push([s * Math.cos(ph), u * 0.6, s * Math.sin(ph), 0.4 + rnd(i * 4.3)]); }
  const gg = new THREE.BufferGeometry(); gg.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  const gold = new THREE.Points(gg, new THREE.PointsMaterial({ color: new THREE.Color(GOLD), size: 0.06, transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false })); scene.add(gold);
  const flash = sprite(glowTex('rgba(255,220,160,0.9)', 'rgba(255,140,60,0.35)'), 1, 0); scene.add(flash);
  return { scene, a, b, rings, gold, flash,
    update(t, k, burst) { // k: 0..1 inspiral progress, burst: 0..1 after merging
      const sep = lerp(3.0, 0.05, k ** 2), ang = t * (1.2 + 9 * k ** 2) + k * 20;
      a.group.position.set(Math.cos(ang) * sep / 2, 0, Math.sin(ang) * sep / 2); b.group.position.set(-Math.cos(ang) * sep / 2, 0, -Math.sin(ang) * sep / 2);
      a.update(t, { beam: 0, field: 0 }); b.update(t + 3, { beam: 0, field: 0 }); a.group.visible = b.group.visible = burst < 0.15;
      rings.forEach((r, i) => { const ph = ((t * 0.5 + i / rings.length) % 1); r.scale.setScalar(0.5 + ph * 9); r.material.opacity = (1 - ph) * 0.35 * (burst > 0 ? 0.3 : 1); });
      const P = gold.geometry.attributes.position; for (let i = 0; i < n; i++) { const d = dir[i], r = burst * 4.5 * d[3]; P.setXYZ(i, d[0] * r, d[1] * r, d[2] * r); } P.needsUpdate = true;
      gold.material.opacity = burst > 0 ? Math.min(1, burst * 4) * 0.9 : 0; flash.scale.setScalar(0.5 + 7 * burst); flash.material.opacity = burst > 0 ? (1 - burst) * 0.9 : 0;
    } };
}
// ── a gold ring on dark velvet ───────────────────────────────────────────
export function ringSet(E) {
  const scene = new THREE.Scene(); scene.background = new THREE.Color('#07060A'); scene.environment = E.envMap; scene.environmentIntensity = 0.9;
  const ring = new THREE.Mesh(new THREE.TorusGeometry(0.3, 0.06, 48, 160), new THREE.MeshPhysicalMaterial({ color: '#E8B54A', metalness: 1, roughness: 0.22, clearcoat: 0.4 }));
  ring.position.set(0, 0.36, 0); ring.castShadow = true; scene.add(ring);
  const vel = new THREE.Mesh(new THREE.PlaneGeometry(10, 10), new THREE.MeshStandardMaterial({ color: '#2A0F1C', roughness: 1 })); vel.rotation.x = -Math.PI / 2; vel.receiveShadow = true; scene.add(vel);
  const L0 = lightRig(scene, { key: '#FFE2C0', keyI: 2.6, keyPos: [1.5, 2.5, 2], target: [0, 0.3, 0], rimCol: '#9FC8FF', rimI: 1.5, hemiI: 0.25, shadowBox: 1.5 });
  const sp = []; for (let i = 0; i < 40; i++) { const s = sprite(glowTex('rgba(255,220,150,0.9)', 'rgba(255,170,60,0.3)'), 0.06, 0); s.position.set((rnd(i) - 0.5) * 1.6, 0.1 + rnd(i + 3) * 0.9, (rnd(i + 7) - 0.5) * 1.2); scene.add(s); sp.push(s); }
  return { scene, ring, sp };
}
// ── the surface (falling POV) ────────────────────────────────────────────
export function surfaceSet(E) {
  const scene = new THREE.Scene(); scene.background = nebula(); scene.background.mapping = THREE.EquirectangularReflectionMapping; scene.add(stars(1800, 90, 11));
  const mat = new THREE.ShaderMaterial({ uniforms: { uT: { value: 0 }, uHot: { value: 0 }, uAx: { value: 0.45 }, uPole: { value: V3(0, 1, 0) } }, vertexShader: STAR_VS, fragmentShader: STAR_FS.replace('p*9.0', 'p*160.0').replace('p*23.0', 'p*420.0') });
  const ball = new THREE.Mesh(new THREE.SphereGeometry(40, 256, 128), mat); ball.position.set(0, -40, 0); scene.add(ball);
  const atm = new THREE.Mesh(new THREE.SphereGeometry(40.35, 128, 64), new THREE.ShaderMaterial({ vertexShader: STAR_VS, fragmentShader: 'varying vec3 vN; varying vec3 vV; void main(){ float f = pow(1.0-abs(dot(normalize(vN),normalize(vV))),4.0); gl_FragColor = vec4(vec3(0.35,0.75,1.0)*f*0.7,1.0); }', transparent: true, depthWrite: false, blending: THREE.AdditiveBlending }));
  atm.position.copy(ball.position); scene.add(atm);
  return { scene, mat };
}

// ── 2D graphics ───────────────────────────────────────────────────────────
export function panel(x, y, w, h, a = 0.78) { ctx.fillStyle = `rgba(8,12,20,${a})`; ctx.beginPath(); ctx.roundRect(x, y, w, h, 28); ctx.fill(); }
export function txt(s, x, y, size, col = '#FFFFFF', align = 'center', weight = 900) { ctx.font = `${weight} ${size}px Inter`; ctx.textAlign = align; ctx.textBaseline = 'middle'; ctx.lineJoin = 'round'; ctx.lineWidth = size * 0.16; ctx.strokeStyle = '#0A0C10'; ctx.strokeText(s, x, y); ctx.fillStyle = col; ctx.fillText(s, x, y); }
/** big number slam at x,y (seconds since it appeared) */
export function bigNum(s, x, y, sec, col = '#FFD43B', size = 150, sub = null) { if (sec < 0) return; ctx.save(); ctx.translate(x, y); const k = slam(sec, 1.5); ctx.scale(k, k); ctx.globalAlpha = clamp(sec * 6); txt(s, 0, 0, size, col); if (sub) txt(sub, 0, size * 0.78, size * 0.32, '#FFFFFF', 'center', 800); ctx.restore(); }
/** sugar cube = mountain comparison (k 0..1 reveal) */
export function cubeVsMountain(k, k2, x0 = 1290) {
  if (k <= 0) return; ctx.save(); ctx.globalAlpha = clamp(k * 3);
  panel(x0 - 470, 140, 940, 640);
  // cube
  const cx = x0 - 260, cy = 520, s = 70 * eob(clamp(k * 1.5));
  ctx.fillStyle = '#CFE9FF'; ctx.beginPath(); ctx.moveTo(cx - s, cy - s * 0.4); ctx.lineTo(cx, cy - s * 0.9); ctx.lineTo(cx + s, cy - s * 0.4); ctx.lineTo(cx, cy + s * 0.1); ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#7FB8E8'; ctx.beginPath(); ctx.moveTo(cx - s, cy - s * 0.4); ctx.lineTo(cx, cy + s * 0.1); ctx.lineTo(cx, cy + s * 1.0); ctx.lineTo(cx - s, cy + s * 0.5); ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#5A93C8'; ctx.beginPath(); ctx.moveTo(cx + s, cy - s * 0.4); ctx.lineTo(cx, cy + s * 0.1); ctx.lineTo(cx, cy + s * 1.0); ctx.lineTo(cx + s, cy + s * 0.5); ctx.closePath(); ctx.fill();
  txt('1 SUGAR CUBE', cx, 700, 40, '#FFFFFF', 'center', 800);
  txt('=', x0 - 50, 520, 120, '#FFD43B');
  // mountain
  if (k2 > 0) { ctx.globalAlpha = clamp(k2 * 3); const mx = x0 + 220, my = 640, ms = 1.0 * eob(clamp(k2 * 1.4));
    ctx.fillStyle = '#6B7C8F'; ctx.beginPath(); ctx.moveTo(mx - 220 * ms, my); ctx.lineTo(mx - 40 * ms, my - 330 * ms); ctx.lineTo(mx + 10 * ms, my - 280 * ms); ctx.lineTo(mx + 60 * ms, my - 360 * ms); ctx.lineTo(mx + 230 * ms, my); ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#EEF4FA'; ctx.beginPath(); ctx.moveTo(mx - 92 * ms, my - 270 * ms); ctx.lineTo(mx - 40 * ms, my - 330 * ms); ctx.lineTo(mx + 10 * ms, my - 280 * ms); ctx.lineTo(mx + 60 * ms, my - 360 * ms); ctx.lineTo(mx + 112 * ms, my - 290 * ms); ctx.lineTo(mx + 40 * ms, my - 260 * ms); ctx.lineTo(mx - 20 * ms, my - 280 * ms); ctx.closePath(); ctx.fill();
    txt('1 BILLION TONS', mx, 700, 40, '#FFD43B', 'center', 800); }
  ctx.restore();
}
/** log ladder of magnetic fields; n = how many bars shown (float) */
export function gaussLadder(n, x0 = 1060) {
  const rows = [['EARTH', 0.5, '0.5 G', '#7CF29A'], ['FRIDGE MAGNET', 100, '100 G', '#9FD9FF'], ['NEUTRON STAR', 1e12, '1 TRILLION G', CY], ['MAGNETAR', 1e15, '1,000 TRILLION G', RED]];
  if (n <= 0) return; ctx.save(); panel(x0 - 40, 120, 860, 120 + rows.length * 150, 0.8);
  txt('MAGNETIC FIELD (GAUSS)', x0 + 390, 175, 42, '#C9D6DD', 'center', 800);
  rows.forEach(([name, v, lab, col], i) => { const k = clamp(n - i); if (k <= 0) return; const y = 280 + i * 150, frac = (Math.log10(v) + 1) / 16.2, w = 520 * frac * eo(k);
    ctx.globalAlpha = clamp(k * 3); txt(name, x0, y - 36, 40, '#FFFFFF', 'left', 800); ctx.fillStyle = col; ctx.beginPath(); ctx.roundRect(x0, y, Math.max(16, w), 40, 20); ctx.fill(); txt(lab, x0 + Math.min(560, Math.max(16, w)) + 16, y + 20, 38, col, 'left', 900); });
  ctx.restore();
}
/** two LIGO detectors (Hanford WA, Livingston LA) and a ripple passing (k 0..1) */
export function ligo(k, rip) {
  if (k <= 0) return; ctx.save(); ctx.globalAlpha = clamp(k * 3); panel(980, 120, 860, 690, 0.8);
  txt('LIGO DETECTORS', 1410, 180, 40, '#C9D6DD', 'center', 800);
  const L1 = (x, y, name) => { ctx.strokeStyle = CY; ctx.lineWidth = 14; ctx.lineCap = 'round'; ctx.beginPath(); ctx.moveTo(x, y - 150); ctx.lineTo(x, y); ctx.lineTo(x + 150, y); ctx.stroke(); ctx.fillStyle = '#FFFFFF'; ctx.beginPath(); ctx.arc(x, y, 16, 0, 7); ctx.fill(); txt(name, x + 75, y + 70, 36, '#FFFFFF', 'center', 800); };
  L1(1110, 540, 'HANFORD, WA'); L1(1530, 540, 'LIVINGSTON, LA');
  if (rip > 0) { ctx.strokeStyle = `rgba(255,212,59,${0.9 * (1 - rip * 0.6)})`; ctx.lineWidth = 6; ctx.beginPath(); for (let x = 1000; x <= 1820; x += 6) { const y = 720 + Math.sin((x - 1000) * 0.03 - rip * 30) * 26 * Math.exp(-Math.abs(x - 1000 - rip * 820) / 160); x === 1000 ? ctx.moveTo(x, y) : ctx.lineTo(x, y); } ctx.stroke(); }
  ctx.restore();
}
/** force arrows: head (small) vs feet (big) pull, at screen points */
export function pullArrows(k, head, feet) {
  if (k <= 0) return; const ar = (x, y, len, col) => { ctx.strokeStyle = col; ctx.fillStyle = col; ctx.lineWidth = 12; ctx.lineCap = 'round'; ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x, y + len); ctx.stroke(); ctx.beginPath(); ctx.moveTo(x - 24, y + len - 8); ctx.lineTo(x + 24, y + len - 8); ctx.lineTo(x, y + len + 28); ctx.closePath(); ctx.fill(); };
  const hy = clamp(head[1], 120, 500), fy = clamp(feet[1], 560, 860); ctx.save(); ctx.globalAlpha = clamp(k * 3); ar(head[0] + 170, hy, 60 * eo(k), '#9FD9FF'); ar(feet[0] + 170, fy - 260, 200 * eo(k), RED);
  txt('HEAD: PULLED', head[0] + 240, hy + 30, 42, '#9FD9FF', 'left', 800); txt('FEET: PULLED HARDER', feet[0] + 240, fy - 150, 42, RED, 'left', 800); ctx.restore();
}
/** date card */
export function dateCard(s, sub, k, x = 1380, y = 300) { if (k <= 0) return; ctx.save(); ctx.globalAlpha = clamp(k * 3); const sc = eob(clamp(k * 1.5)); ctx.translate(x, y); ctx.scale(sc, sc); panel(-360, -110, 720, 220, 0.85); ctx.fillStyle = RED; ctx.fillRect(-360, -110, 14, 220); txt(s, 0, -22, 78, '#FFFFFF'); txt(sub, 0, 58, 34, '#FFB4B4', 'center', 800); ctx.restore(); }
/** flash overlay (cyan-white, never pure white) */
export function flash(k) { if (k <= 0) return; const g = ctx.createRadialGradient(960, 500, 50, 960, 540, 1200); g.addColorStop(0, `rgba(215,240,255,${0.9 * k})`); g.addColorStop(1, `rgba(60,140,220,${0.5 * k})`); ctx.fillStyle = g; ctx.fillRect(0, 0, W, H); }
/** title card */
export function titleCard(k, a = 'WHAT IF YOU FELL INTO', b = 'A NEUTRON STAR?') { if (k <= 0) return; ctx.save(); ctx.globalAlpha = clamp(k * 3); txt(a, 1360, 330, 58, '#FFFFFF', 'center', 900); ctx.translate(1360, 440); const s = eob(clamp(k * 1.4)); ctx.scale(s, s); txt(b, 0, 0, 104, '#FFD43B'); ctx.restore(); }
/** stage counter: "1 OF 3" */
export function stage(n, of, name, k, x = 1640, y = 110) { if (k <= 0) return; ctx.save(); ctx.globalAlpha = clamp(k * 3); panel(x - 330, y - 55, 660, 110, 0.8); txt(`DANGER ${n} OF ${of}: ${name}`, x, y + 2, 42, RED, 'center', 900); ctx.restore(); }

export { THREE, ctx, W, H, clamp, lerp, seg, eo, eio, eob, rnd, L, Wd, T, camera, Human, host, SETS, label, pill, warning, blackout, smooth, backOut, expoIn, slam, logLerp, shake, hit, CY, RED, GOLD, AMB };
