// Neutron star ch1: cold open + "Let's fall" (16:9)
import * as Wo from './world.js';
import { makeKit } from './shotkit.js';
const { L, Wd, clamp, seg, eob, pill, txt, bigNum, dateCard, titleCard, stage, flash, panel, hit, smooth } = Wo;

export function buildShots(E) {
  const S = [], CUES = [], cue = (t, type, o = {}) => CUES.push({ t: +Math.max(0, t).toFixed(3), type, ...o });
  const cut = (i) => (i === 0 ? 0 : L(i) - 0.08), K = makeKit(E);
  const shot = (id, at, note, kind, o, ov) => S.push({ id, at, note, draw(lt, d, t, blit) { const r = K[kind](lt, d, t, o); blit(); if (ov) ov(lt, d, t, r); } });
  const w = (word, line) => Wd(word, line) - 0.06;

  // 0 · the thumbnail moment: pole-on, beam sweeping toward us, field lines like an iris
  shot('S01', 0, 'pole-on neutron star, beam sweeps at camera, eye-like', 'space', { dist: [4.4, 3.7], az: [8, 14], el: [62, 55], spin: 0.12, beam: 1, field: 1, hot: 2.6, bright: 0.6, glow: 0.4, side: 'L', bloom: 0.45 });
  cue(0, 'boom', { gain: 0.7 }); cue(0.05, 'whoosh');
  // 1 · crushed core, 16 miles across
  { const at = cut(1); shot('S02', at, 'slow orbit, 16 MILES pill', 'space', { dist: [7, 5.5], az: [60, 95], el: [10, 4], spin: 0.25, beam: 0.8, field: 0.3, side: 'L' },
    (lt) => { const k = seg(lt, w('sixteen', 1) - at, w('sixteen', 1) - at + 0.3); pill('16 MILES ACROSS', 1380, 260, eob(k), '#FFD43B', 'rgba(12,14,20,0.8)', 56); });
    cue(at, 'whoosh'); cue(w('sixteen', 1), 'impact', { gain: 0.5 }); }
  // 2 · spins hundreds of times a second, beams like a lighthouse
  { const at = cut(2); shot('S03', at, 'wide: beams sweeping like a lighthouse', 'space', { dist: [16, 12], az: [-30, -10], el: [4, 6], spin: 0.9, beam: 1, field: 0, side: 'R' },
    (lt) => { const k = seg(lt, w('hundreds', 2) - at, w('hundreds', 2) - at + 0.3); pill('HUNDREDS OF SPINS', 560, 230, eob(k), '#9FE8FF', 'rgba(12,14,20,0.8)', 52); pill('EVERY SECOND', 560, 350, eob(seg(lt, w('second', 2) - at, w('second', 2) - at + 0.3)), '#FFFFFF', 'rgba(12,14,20,0.8)', 46); });
    cue(at, 'whip'); }
  // 3 · 22 years ago tonight: the flare (space) → it touches Earth
  { const at = cut(3), b = w('touched', 3);
    shot('S04', at, 'magnetar flare bursts outward', 'space', { dist: [8, 9.5], az: [140, 150], el: [10, 14], spin: 0.3, beam: 0.6, field: 0.6, flareK: (lt) => clamp((lt - 1.2) / 2.4), side: 'R' },
      (lt) => dateCard('DEC 27, 2004', '22 YEARS AGO TONIGHT', seg(lt, 0.3, 0.6), 560, 260));
    shot('S05', b, 'flare wave sweeps over Earth, atmosphere lights up', 'earth', { dist: [7.5, 6.2], az: [-40, -20], waveK: (lt) => lt / 2.2, glowK: (lt) => clamp((lt - 1.1) / 0.6) * Math.exp(-Math.max(0, lt - 2.2) * 0.5), side: 'L' },
      (lt) => pill('50,000 LIGHT-YEARS AWAY', 1380, 200, eob(seg(lt, w('fifty', 3) - b, w('fifty', 3) - b + 0.3)), '#FFD43B', 'rgba(12,14,20,0.8)', 50));
    cue(at, 'whoosh'); cue(at + 1.2, 'riser', { dur: 1.0 }); cue(b + 1.05, 'impact', { gain: 0.6 }); }
  // 4 · so what would one do to you? Max close-up, curious
  { const at = cut(4); shot('S06', at, 'Max CU curious, tilts head, looks to camera', 'cabin', { view: 'cu', side: 'R', from: 'calm', to: 'curious', at: 0.4, starScale: 0.3 }); cue(at, 'whoosh'); }
  // 5-7 · the three dangers
  { const at = cut(5); shot('S07', at, 'x-ray Max stretched: danger 1 gravity', 'xray', { st: [0, 0.55], red: [0, 0.4], side: 'L' },
      (lt) => stage(1, 3, 'GRAVITY', seg(lt, 0.15, 0.45), 1420, 130)); cue(at, 'whip'); cue(at + 0.4, 'slide', { dur: 2.5, gain: 0.5 }); }
  { const at = cut(6); shot('S08', at, 'atoms: electron clouds squeezed into needles: danger 2', 'atoms', { sq: [0, 0.8], side: 'L' },
      (lt) => stage(2, 3, 'MAGNETISM', seg(lt, 0.15, 0.45), 1420, 130)); cue(at, 'whip'); }
  { const at = cut(7); shot('S09', at, 'falling POV toward glowing surface: danger 3', 'surface', { h: [14, 2.5], tilt: [-40, -18] },
      (lt) => stage(3, 3, 'THE SURFACE', seg(lt, 0.15, 0.45), 960, 130)); cue(at, 'whoosh'); cue(w('scariest', 7), 'boom', { gain: 0.55 }); }
  // 8 · open loop: stick around (Max medium, worried → to camera)
  const tc = w('because', 8);
  { const at = cut(8); shot('S10', at, 'Max MS: glances at window, then to camera', 'cabin', { view: 'ms', side: 'R', from: 'worried', to: 'talk', at: 1.2, turn: [0.6, 0], turnAt: 0.6, starScale: 0.3, arms: 0.5 }); cue(at, 'whoosh'); }
  // 9 · title card over the star
  shot('S11', tc, 'title card over the slowly turning star', 'space', { dist: [9, 7], az: [200, 230], el: [12, 8], spin: 0.3, beam: 0.8, field: 0.4, side: 'L' },
    (lt) => titleCard(seg(lt, 0.2, 0.6)));
  cue(tc, 'whoosh'); cue(tc + 0.25, 'impact', { gain: 0.55 });
  // 10 · on a ship: two-shot
  { const at = cut(10); shot('S12', at, 'cabin two-shot: Max + copilot, star in window', 'cabin', { view: 'two', from: 'calm', to: 'curious', at: 2.0, coFrom: 'calm', coTurn: 0.3, starScale: 0.22 }); cue(at, 'whoosh'); }
  // 11 · a giant star blew apart → the core collapsed
  { const at = cut(11), b = w('core', 11);
    shot('S13', at, 'supernova: blast shell flies outward', 'space', { dist: [10, 12], az: [30, 40], el: [6, 8], spin: 0.2, beam: 0, field: 0, scale: 2.6, flareK: (lt) => clamp(lt / 2.6), bright: 1.2, side: 'R' });
    shot('S14', b, 'core collapses into a tiny bright ball', 'space', { dist: [7, 6], az: [40, 55], el: [8, 10], spin: 0.4, beam: 0.4, field: 0, scaleK: (lt) => clamp(lt / 1.6), scale: [2.6, 1], side: 'R' },
      (lt) => { pill('MORE MASS THAN THE SUN', 600, 230, eob(seg(lt, w('mass', 11) - b, w('mass', 11) - b + 0.3)), '#FFD43B', 'rgba(12,14,20,0.8)', 50); pill('AS LONG AS MANHATTAN', 600, 360, eob(seg(lt, w('manhattan', 11) - b, w('manhattan', 11) - b + 0.3)), '#FFFFFF', 'rgba(12,14,20,0.8)', 46); });
    cue(at, 'boom', { gain: 0.5 }); cue(b, 'slide', { dur: 1.6, gain: 0.5 }); }
  // 12 · through the window: a tiny blue spark (Max turned to the window, profile) → window POV
  { const at = cut(12), b = w('spark', 12) - 1.0;
    shot('S15', at, 'side: Max turns to look out the window', 'cabin', { view: 'side', from: 'calm', to: 'curious', at: 0.5, turn: [0, 1], turnAt: 0.2, starScale: 0.25 });
    shot('S16', b, 'window POV: tiny blue spark flashing', 'cabin', { view: 'window', starScale: 0.18, spin: 0.8, beam: 1 }); cue(at, 'whoosh'); }
  // 13 · copilot checks readings and goes quiet
  { const at = cut(13); shot('S17', at, 'copilot MS: reads screen, goes still; Max glances at her', 'cabin', { view: 'co', side: 'L', coFrom: 'curious', coTo: 'worried', coAt: 1.4, coTurn: 0.2, from: 'calm', to: 'worried', at: 1.2, starScale: 0.25 }); cue(at, 'whoosh'); }
  // 14 · cliffhanger: the weight of a single spoonful (Max CU shocked)
  { const at = cut(14), b = w('weight', 14); shot('S18', at, 'Max CU: worried → shocked on "weight"', 'cabin', { view: 'cu', side: 'R', from: 'worried', to: 'shocked', at: b - at, starScale: 0.28 },
      (lt) => pill('1 SPOONFUL', 600, 260, eob(seg(lt, w('spoonful', 14) - at, w('spoonful', 14) - at + 0.3)), '#FF8A8A', 'rgba(12,14,20,0.8)', 56));
    cue(at + 0.4, 'riser', { dur: Math.max(0.8, w('spoonful', 14) - at - 0.4) }); cue(w('spoonful', 14), 'impact', { gain: 0.6 }); }
  return { shots: S, cues: CUES };
}
