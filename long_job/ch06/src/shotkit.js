// Neutron star long video: reusable shot renderers. Every renderer is a pure function of (lt, d, t, o).
import * as Wd_ from './world.js';
const { THREE, V3, lerpV, screen, ctx, W, H, clamp, lerp, seg, eo, eio, eob, smooth, camera, act, FACE, COFACE, shake, hit } = Wd_;

const rng2 = (v, k) => (Array.isArray(v) ? lerp(v[0], v[1], k) : v);
const vrng = (a, b, k) => (b ? lerpV(V3(...a), V3(...b), k) : V3(...a));

export function makeKit(E) {
  const cam = camera(32), cache = {};
  const get = (n) => cache[n] || (cache[n] = Wd_[n + 'Set'](E));
  const third = (side) => { if (side) cam.setViewOffset(W, H, side === 'R' ? -W / 6 : W / 6, 0, W, H); else cam.clearViewOffset(); };
  const done = () => cam.clearViewOffset();
  const camShake = (o, lt) => { if (o.shakeAt == null) return; const [dx, dy] = shake(lt - o.shakeAt, o.shakeAmp ?? 0.03, 0.4); cam.position.x += dx; cam.position.y += dy; };

  /** cabin: o = { view: 'ms'|'cu'|'two'|'window'|'side'|'co', side, from, to, at, turn:[a,b], arms, starScale:[a,b], beam, spin, coFrom, coTo, coAt, push } */
  function cabin(lt, d, t, o = {}) {
    const C = get('cabin'), k = smooth(lt / d), ss = rng2(o.starScale ?? 0.25, k);
    C.S.group.scale.setScalar(ss); C.S.update(t, { spin: o.spin ?? 0.35, beam: o.beam ?? 0.6, field: 0, hot: 1, glow: o.glow ?? 1 });
    C.winL.intensity = 1.0 + 1.6 * clamp((ss - 0.25) / 2) + (o.flashAt != null ? 4 * hit(lt - o.flashAt, 4) : 0);
    C.lamps.forEach((b, i) => (b.visible = Math.sin(t * 3 + i * 1.7) > -0.6 || (o.alarm && Math.sin(t * 9) > 0)));
    act(C.max, t, lt, { from: o.from, to: o.to, at: o.at, turn: rng2(o.turn ?? 0, smooth(seg(lt, o.turnAt ?? 0, (o.turnAt ?? 0) + 0.8))), arms: o.arms, seed: 0.3, look: o.look });
    act(C.co, t, lt, { from: o.coFrom || 'calm', to: o.coTo, at: o.coAt, turn: o.coTurn ?? 0, yaw: 14, seed: 2.1 });
    const v = o.view || 'ms', s = o.side === 'L' ? -1 : 1;
    let tgt;
    if (v === 'ms') { cam.position.copy(vrng([0.42 * s, 1.36, 1.55], [0.3 * s, 1.38, 1.25], k)); tgt = FACE; }
    else if (v === 'cu') { cam.position.copy(vrng([0.2 * s, 1.4, 1.15], [0.14 * s, 1.41, 1.0], k)); tgt = FACE; }
    else if (v === 'two') { cam.position.copy(vrng([0.75, 1.3, 3.0], [0.6, 1.32, 2.6], k)); tgt = V3(0.35, 1.32, 0); }
    else if (v === 'co') { cam.position.copy(vrng([0.55, 1.36, 1.5], [0.68, 1.38, 1.25], k)); tgt = COFACE; }
    else if (v === 'side') { cam.position.copy(vrng([-1.3, 1.42, 1.0], [-1.1, 1.45, 0.85], k)); tgt = FACE; }
    else if (v === 'window') { cam.position.copy(vrng([0.15, 1.5, -0.55], [-0.2, 1.55, -0.75], k)); tgt = V3(-0.9, 1.75, -9); }
    camShake(o, lt); cam.lookAt(tgt); third(v === 'window' || v === 'two' ? null : (o.side || 'R'));
    const focus = v === 'window' ? 7.5 : cam.position.distanceTo(tgt);
    E.render(C.scene, cam, { aperture: v === 'two' ? 0.002 : 0.004, maxblur: 0.01, focus, bloom: 0.45, bloomThreshold: 0.7, vignette: 0.4, t, warm: 0.03 }); done();
    return C;
  }
  /** space: o = { dist:[a,b], az:[a,b] (deg), el:[a,b], spin, beam, field, hot, flare:[a,b], side, scale:[a,b], fov, bright, glow } */
  function space(lt, d, t, o = {}) {
    const P = get('space'), k = smooth(lt / d), sc = rng2(o.scale ?? 1, o.scaleK ? o.scaleK(lt) : k);
    P.S.group.scale.setScalar(sc);
    P.S.update(t, { spin: o.spin ?? 0.3, beam: o.beam ?? 1, field: o.field ?? 0, hot: o.hot ?? 1, flare: o.flareK ? o.flareK(lt) : rng2(o.flare ?? 0, k), bright: o.bright ?? 1, glow: o.glow ?? 1 });
    const dist = Wd_.logLerp(...(Array.isArray(o.dist) ? o.dist : [o.dist ?? 6, o.dist ?? 6]), k), az = THREE.MathUtils.degToRad(rng2(o.az ?? [20, 40], k)), el = THREE.MathUtils.degToRad(rng2(o.el ?? [8, 12], k));
    cam.fov = o.fov ?? 32; cam.updateProjectionMatrix();
    cam.position.set(dist * Math.cos(el) * Math.sin(az), dist * Math.sin(el), dist * Math.cos(el) * Math.cos(az)); camShake(o, lt); cam.lookAt(0, 0, 0); third(o.side);
    E.render(P.scene, cam, { aperture: 0, bloom: o.bloom ?? 0.45, bloomThreshold: 0.7, vignette: 0.5, t, warm: 0 }); done(); cam.fov = 32; cam.updateProjectionMatrix();
    return P;
  }
  /** x-ray Max being stretched: o = { st:[a,b], red:[a,b], from, to, at, view: 'full'|'upper' } */
  function xray(lt, d, t, o = {}) {
    const X = get('xray'), k = smooth(lt / d), st = rng2(o.st ?? 0, o.stK ? o.stK(lt) : k), rd = rng2(o.red ?? 0, k);
    X.m.group.scale.set(1 - 0.35 * st, 1 + 0.9 * st, 1 - 0.35 * st); X.m.group.position.y = -0.15 * st;
    X.xm.uniforms.uCol.value.set('#4FD1E8').lerp(new THREE.Color('#FF4D4D'), rd);
    X.m.pose({ head: [-6, Math.sin(t * 0.8) * 6, 0], spine: [0, 0, Math.sin(t) * 1.5], lid: o.lid ?? -0.3, shL: [0, 0, 18 + 6 * st], shR: [0, 0, 18 + 6 * st], elL: 8, elR: 8 });
    X.m.parts[0].scale.set(1 + 0.015 * Math.sin(t * 1.7), 1 + 0.02 * Math.sin(t * 1.7), 1);
    X.pull.material.opacity = 0.5 + 0.4 * st; X.m.group.rotation.y = Math.sin(t * 0.4) * 0.25;
    const H0 = V3(0, 0.95 * (1 + 0.9 * st) - 0.15 * st, 0);
    cam.position.copy(vrng(o.c0 || [1.2, 1.1, 3.8], o.c1 || [0.8, 1.0, 3.3], k)); camShake(o, lt); cam.lookAt(H0); third(o.side ?? 'L');
    E.render(X.scene, cam, { aperture: 0.0015, bloom: 0.45, bloomThreshold: 0.45, vignette: 0.45, t, focus: cam.position.distanceTo(H0) });
    const head = screen(V3(0, 1.75 * (1 + 0.9 * st) - 0.15 * st, 0), cam), feet = screen(V3(0, -0.15 * st + 0.05, 0), cam); done();
    return { X, head, feet };
  }
  function atoms(lt, d, t, o = {}) {
    const A = get('atom'), k = smooth(lt / d); A.squeeze(o.sqK ? o.sqK(lt) : rng2(o.sq ?? 0, k));
    A.atoms.forEach(({ g }, i) => { g.rotation.y = t * 0.3 + i; g.position.z = -0.3 * (i % 2) + Math.sin(t + i) * 0.05; });
    cam.position.copy(vrng(o.c0 || [0.6, 0.3, 5.2], o.c1 || [-0.3, 0.1, 4.4], k)); cam.lookAt(0, 0, 0); third(o.side);
    E.render(A.scene, cam, { aperture: 0.002, focus: 4.8, maxblur: 0.008, bloom: 0.5, bloomThreshold: 0.4, t }); done(); return A;
  }
  function earth(lt, d, t, o = {}) {
    const P = get('earth'), k = smooth(lt / d); P.earth.rotation.y = t * 0.05 + 2.2;
    const w = o.waveK ? o.waveK(lt) : rng2(o.wave ?? -1, k); P.wave.position.x = lerp(9, -3, clamp(w)); P.wave.material.uniforms.uOp.value = w >= 0 && w <= 1 ? 0.9 * Math.sin(Math.PI * clamp(w)) : 0;
    const g = o.glowK ? o.glowK(lt) : 0; P.atm.material.uniforms.uI.value = 1 + 1.4 * g; P.atm.material.uniforms.uCol.value.set(g > 0.05 ? '#8FE0FF' : '#5FB4FF');
    const dist = rng2(o.dist ?? [7, 6], k), az = THREE.MathUtils.degToRad(rng2(o.az ?? [-30, -15], k));
    cam.position.set(dist * Math.sin(az), 0.6, dist * Math.cos(az)); cam.lookAt(0, 0, 0); third(o.side);
    E.render(P.scene, cam, { aperture: 0, bloom: 0.5, bloomThreshold: 0.5, t }); done(); return P;
  }
  function merger(lt, d, t, o = {}) {
    const M = get('merger'), k = smooth(lt / d); M.update(t, o.kK ? o.kK(lt) : rng2(o.k ?? [0, 0.5], k), o.bK ? o.bK(lt) : rng2(o.burst ?? 0, k));
    const dist = rng2(o.dist ?? [9, 7], k), el = THREE.MathUtils.degToRad(rng2(o.el ?? [25, 18], k)), az = THREE.MathUtils.degToRad(rng2(o.az ?? [0, 25], k));
    cam.position.set(dist * Math.cos(el) * Math.sin(az), dist * Math.sin(el), dist * Math.cos(el) * Math.cos(az)); cam.lookAt(0, 0, 0); third(o.side);
    E.render(M.scene, cam, { aperture: 0, bloom: 0.6, bloomThreshold: 0.5, t }); done(); return M;
  }
  function ring(lt, d, t, o = {}) {
    const R = get('ring'), k = smooth(lt / d); R.ring.rotation.set(0.35 + Math.sin(t * 0.4) * 0.1, t * 0.5, 0.2);
    R.sp.forEach((s, i) => { const ph = (t * 0.25 + i * 0.13) % 1; s.material.opacity = (o.sparks ?? 0) * Math.sin(ph * Math.PI) * 0.9; s.position.y = 0.1 + ph * 0.9; });
    cam.position.copy(vrng(o.c0 || [0.9, 0.55, 1.4], o.c1 || [0.6, 0.5, 1.05], k)); cam.lookAt(0, 0.36, 0); third(o.side ?? 'L');
    E.render(R.scene, cam, { aperture: 0.004, focus: cam.position.distanceTo(V3(0, 0.36, 0)), maxblur: 0.01, bloom: 0.4, bloomThreshold: 0.75, t }); done(); return R;
  }
  function surface(lt, d, t, o = {}) {
    const S = get('surface'), k = o.hK ? o.hK(lt) : smooth(lt / d); S.mat.uniforms.uT.value = t;
    const h = Wd_.logLerp(o.h?.[0] ?? 12, o.h?.[1] ?? 1.5, k), tilt = rng2(o.tilt ?? [-35, -20], k);
    cam.position.set(0, h, 6 - k * 3); camShake(o, lt); const tg = V3(0, h + Math.tan(THREE.MathUtils.degToRad(tilt)) * 10, -4 - k * 3); cam.lookAt(tg); third(o.side);
    E.render(S.scene, cam, { aperture: 0, bloom: 0.5, bloomThreshold: 0.55, t }); done(); return S;
  }
  return { cam, get, cabin, space, xray, atoms, earth, merger, ring, surface };
}
