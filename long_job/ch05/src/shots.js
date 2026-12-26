import * as Wo from './world.js';
import { makeKit } from './shotkit.js';
const { L, Wd, clamp, seg, eob, eo, pill, txt, bigNum, dateCard, titleCard, stage, flash, panel, hit, smooth, cubeVsMountain, gaussLadder, ligo, pullArrows, warning } = Wo;
const P = (s, x, y, k, col = '#FFD43B', size = 52) => pill(s, x, y, eob(clamp(k)), col, 'rgba(12,14,20,0.8)', size);

export function buildShots(E) {
  const S = [], CUES = [], cue = (t, type, o = {}) => CUES.push({ t: +Math.max(0, t).toFixed(3), type, ...o });
  const cut = (i) => (i === 0 ? 0 : L(i) - 0.08), K = makeKit(E);
  const shot = (id, at, note, kind, o, ov) => S.push({ id, at, note, draw(lt, d, t, blit) { const r = K[kind](lt, d, t, o); blit(); if (ov) ov(lt, d, t, r); } });
  const w = (word, line) => Wd(word, line) - 0.06;
  const on = (lt, at, word, line, len = 0.3) => seg(lt, w(word, line) - at, w(word, line) - at + len);
  let n = 0; const id = () => 'S' + String(++n).padStart(2, '0');
  shot(id(), 0, 'Max CU curious: how strong can a magnet get?', 'cabin', { view: 'cu', side: 'R', from: 'calm', to: 'curious', at: 0.5, starScale: 1.2 });
  { const at = cut(1); shot(id(), at, 'gauss ladder: Earth', 'space', { dist: [40, 34], az: [180, 190], el: [5, 5], spin: 0.3, beam: 0.6, bright: 0.6, side: 'L' }, (lt) => gaussLadder(seg(lt, 0.2, 0.8), 1000)); cue(at, 'whoosh'); }
  { const at = cut(2); shot(id(), at, 'gauss ladder: fridge magnet', 'space', { dist: [34, 30], az: [190, 200], el: [5, 6], spin: 0.3, beam: 0.6, bright: 0.6, side: 'L' }, (lt) => gaussLadder(1 + seg(lt, 0.3, 0.9), 1000)); cue(at + 0.3, 'pop'); }
  { const at = cut(3); shot(id(), at, 'Max MS shocked: a trillion gauss', 'cabin', { view: 'ms', side: 'L', from: 'curious', to: 'shocked', at: w('trillion', 3) - at, starScale: 1.2 }, (lt) => P('1 TRILLION GAUSS', 1320, 220, on(lt, at, 'trillion', 3), '#4FD1E8', 56)); cue(w('trillion', 3), 'impact', { gain: 0.5 }); }
  { const at = cut(4); shot(id(), at, 'gauss ladder: magnetar bar shoots off', 'space', { dist: [24, 20], az: [200, 215], el: [6, 8], spin: 0.3, beam: 0.6, field: 0.6, bright: 0.7, side: 'L' }, (lt) => gaussLadder(2 + clamp((lt - 0.2) / 0.6) + seg(lt, w('magnetar', 4) - at, w('magnetar', 4) - at + 0.8), 1000)); cue(w('magnetar', 4), 'impact', { gain: 0.6 }); }
  { const at = cut(5); shot(id(), at, 'magnetar with glowing field: credit card halfway to the Moon', 'space', { dist: [7, 6], az: [10, 40], el: [20, 14], spin: 0.3, beam: 0.6, field: 1, side: 'L' }, (lt) => { P('WIPES A CREDIT CARD', 1350, 220, on(lt, at, 'wipe', 5), '#FFFFFF', 50); P('FROM HALFWAY TO THE MOON', 1350, 340, on(lt, at, 'halfway', 5), '#FFD43B', 50); }); cue(at, 'whip'); }
  { const at = cut(6); shot(id(), at, 'Max CU worried: imagine being next to it', 'cabin', { view: 'cu', side: 'R', from: 'calm', to: 'worried', at: 0.5, starScale: 1.5 }); cue(at, 'heartbeat'); cue(at + 0.8, 'heartbeat'); }
  { const at = cut(7); shot(id(), at, 'two-shot: alarm, ship shakes, crew braces', 'cabin', { view: 'two', from: 'worried', to: 'shocked', at: w('yanked', 7) - at, coFrom: 'worried', coTo: 'shocked', coAt: w('yanked', 7) - at + 0.15, coTurn: 0.5, starScale: 1.5, alarm: true, shakeAt: w('yanked', 7) - at, shakeAmp: 0.02 }, (lt) => P('IRON GETS YANKED', 960, 120, on(lt, at, 'yanked', 7), '#FF8A8A', 50)); cue(w('yanked', 7), 'thud', { gain: 0.8 }); cue(at, 'alarm', { dur: 2.5, gain: 0.4 }); }
  { const at = cut(8); shot(id(), at, 'field lines glowing hard around the star', 'space', { dist: [5.5, 4.6], az: [200, 230], el: [40, 30], spin: 0.3, beam: 0.4, field: 1, side: 'R', bloom: 0.55 }, (lt) => P('EVEN EMPTY SPACE GETS WEIRD', 560, 220, on(lt, at, 'vacuum', 8), '#9FE8FF', 46)); cue(at, 'whoosh'); }
  { const at = cut(9); shot(id(), at, 'atoms: soft round electron clouds', 'atoms', { sq: 0, side: 'L' }, (lt) => P('NORMAL ATOMS', 1400, 200, seg(lt, 0.4, 0.7), '#9FE8FF', 52)); cue(at, 'whip'); }
  { const at = cut(10); shot(id(), at, 'atoms squeezed into needles along the field', 'atoms', { sqK: (lt) => clamp((lt - 0.8) / 2.5), side: 'L', c0: [-0.8, 0.4, 4.6], c1: [0.4, 0.2, 4.0] }, (lt) => P('SQUEEZED INTO NEEDLES', 1400, 200, on(lt, at, 'needles', 10), '#FF8A8A', 50)); cue(at + 0.8, 'slide', { dur: 2.5, gain: 0.6 }); }
  { const at = cut(11); shot(id(), at, 'Max CU shocked: chemistry stops', 'cabin', { view: 'cu', side: 'L', from: 'worried', to: 'shocked', at: w('stops', 11) - at, starScale: 1.6 }, (lt) => P('CHEMISTRY: OFF', 1320, 220, on(lt, at, 'stops', 11), '#FF8A8A', 56)); cue(w('stops', 11), 'impact', { gain: 0.5 }); }
  { const at = cut(12); shot(id(), at, 'surface cracks: starquake (shake)', 'surface', { h: [5, 3], tilt: [-30, -20], shakeAt: w('starquake', 12) - at, shakeAmp: 0.15 }, (lt) => P('STARQUAKE', 960, 150, on(lt, at, 'starquake', 12), '#FF8A8A', 64)); cue(w('starquake', 12), 'boom', { gain: 0.6 }); }
  { const at = cut(13); shot(id(), at, 'giant flare bursts from the magnetar', 'space', { dist: [9, 11], az: [250, 265], el: [8, 12], spin: 0.3, beam: 0.6, field: 0.8, flareK: (lt) => clamp((lt - (w('snaps', 13) - at)) / 2.6), side: 'R' }, (lt) => P('GIANT FLARE', 560, 220, on(lt, at, 'giant', 13), '#FFD43B', 60)); cue(w('snaps', 13), 'impact', { gain: 0.7 }); }
  { const at = cut(14); shot(id(), at, 'Max MS worried; window flashes', 'cabin', { view: 'ms', side: 'R', from: 'worried', to: 'worried', starScale: 1.6, flashAt: 0.4 }); cue(at, 'whoosh'); }
  { const at = cut(15); shot(id(), at, 'Max MS relieved breath: say you made it', 'cabin', { view: 'ms', side: 'L', from: 'worried', to: 'relieved', at: 0.5, starScale: 1.6 }); cue(at + 0.3, 'inhale', { dur: 1.0, gain: 0.5 }); }
  { const at = cut(16); shot(id(), at, 'falling POV toward the surface: danger 3', 'surface', { h: [16, 3], tilt: [-45, -22] }, (lt) => stage(3, 3, 'THE SURFACE', on(lt, at, 'surface', 16), 960, 130)); cue(at + 0.5, 'riser', { dur: w('scariest', 16) - at - 0.5 }); cue(w('scariest', 16), 'boom', { gain: 0.55 }); }
  return { shots: S, cues: CUES };
}
