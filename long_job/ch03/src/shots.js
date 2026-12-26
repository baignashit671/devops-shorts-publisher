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
  shot(id(), 0, 'Max CU curious: why feet harder?', 'cabin', { view: 'cu', side: 'R', from: 'worried', to: 'curious', at: 0.8, starScale: 0.6 });
  { const at = cut(1); shot(id(), at, 'x-ray Max: pull arrows head vs feet', 'xray', { st: [0, 0.1], side: 'L' }, (lt, d, t, r) => pullArrows(seg(lt, 1.2, 1.8), r.head, r.feet)); cue(at, 'whip'); }
  { const at = cut(2); shot(id(), at, '200 billion x gravity', 'space', { dist: [3.6, 3.1], az: [40, 70], el: [30, 18], spin: 0.3, beam: 0.6, side: 'L' }, (lt) => bigNum('200 BILLION ×', 1350, 360, lt - (w('two', 2) - at), '#FF8A8A', 120, "EARTH'S GRAVITY")); cue(w('two', 2), 'impact', { gain: 0.6 }); }
  { const at = cut(3); shot(id(), at, 'Max MS: 180 lb → 36 trillion lb, shocked', 'cabin', { view: 'ms', side: 'L', from: 'curious', to: 'shocked', at: w('thirty', 3) - at, starScale: 0.6 }, (lt) => { P('180 LB AT HOME', 1320, 200, on(lt, at, 'hundred', 3), '#FFFFFF', 48); P('36 TRILLION LB THERE', 1320, 330, on(lt, at, 'thirty', 3), '#FF8A8A', 54); }); cue(w('thirty', 3), 'impact', { gain: 0.5 }); }
  { const at = cut(4); shot(id(), at, 'surface view + 50,000 Empire State Buildings', 'surface', { h: [6, 4], tilt: [-25, -15] }, (lt) => bigNum('50,000', 960, 300, lt - (w('fifty', 4) - at), '#FFD43B', 140, 'EMPIRE STATE BUILDINGS')); cue(at, 'whoosh'); cue(w('fifty', 4), 'impact', { gain: 0.5 }); }
  { const at = cut(5); shot(id(), at, 'Max MS worried: you never stand on it', 'cabin', { view: 'ms', side: 'R', from: 'talk', to: 'worried', at: w('difference', 5) - at, starScale: 0.7, arms: 0.4 }); cue(at, 'whoosh'); }
  { const at = cut(6); shot(id(), at, 'x-ray: feet pulled harder (closer)', 'xray', { st: [0.05, 0.2], side: 'L', c0: [1.0, 0.8, 3.9], c1: [0.7, 0.75, 3.6] }, (lt, d, t, r) => pullArrows(seg(lt, 0.3, 0.8), r.head, r.feet)); cue(at, 'whip'); }
  { const at = cut(7); shot(id(), at, 'normal planet vs here: tiny → enormous', 'earth', { dist: [7, 6.5], az: [10, 25], side: 'L' }, (lt) => { P('NEAR EARTH: TINY', 1350, 220, seg(lt, 0.3, 0.6), '#7CF29A', 56); P('HERE: ENORMOUS', 1350, 350, on(lt, at, 'here', 7), '#FF8A8A', 60); }); cue(at, 'whoosh'); cue(w('here', 7), 'impact', { gain: 0.5 }); }
  { const at = cut(8); shot(id(), at, 'Max CU curious + SPAGHETTIFICATION word', 'cabin', { view: 'cu', side: 'R', from: 'talk', to: 'curious', at: w('spaghettification', 8) - at, starScale: 0.7 }, (lt) => bigNum('SPAGHETTIFICATION', 560, 300, lt - (w('spaghettification', 8) - at), '#FFD43B', 70)); cue(w('spaghettification', 8), 'impact', { gain: 0.6 }); }
  { const at = cut(9); shot(id(), at, 'x-ray: stretched long and thin', 'xray', { st: [0.2, 0.9], red: [0.1, 0.5], side: 'L', c0: [1.4, 1.4, 4.6], c1: [1.0, 1.3, 4.2] }, (lt) => P('STRETCHED', 1350, 240, seg(lt, 0.4, 0.7), '#FF8A8A', 60)); cue(at, 'slide', { dur: 4, gain: 0.6 }); }
  { const at = cut(10); shot(id(), at, 'x-ray red, wide: NASA engineer quote', 'xray', { st: [0.9, 1.0], red: [0.5, 0.75], side: 'L', c0: [-1.6, 1.6, 4.8], c1: [-1.2, 1.5, 4.5] }, (lt) => P('"RIPPED TO SHREDS"', 1350, 240, on(lt, at, 'ripped', 10), '#FF8A8A', 56)); cue(at, 'whip'); }
  { const at = cut(11); shot(id(), at, 'cabin shake, Max worried, star growing', 'cabin', { view: 'ms', side: 'L', from: 'worried', to: 'shocked', at: w('faster', 11) - at, starScale: [0.8, 1.2], shakeAt: 0.3, shakeAmp: 0.012 }); cue(at, 'slide', { dur: 3.5, gain: 0.6 }); }
  { const at = cut(12); shot(id(), at, 'fast fly-in: 2/3 light speed', 'space', { dist: [30, 4], az: [10, 30], el: [6, 10], spin: 0.4, beam: 0.8, side: 'L' }, (lt) => bigNum('2/3', 1350, 330, lt - (w('two-thirds', 12) - at), '#FFD43B', 170, 'THE SPEED OF LIGHT')); cue(at, 'riser', { dur: 1.2 }); cue(w('two-thirds', 12), 'impact', { gain: 0.6 }); }
  { const at = cut(13); shot(id(), at, 'Earth: 5 times around in 1 second', 'earth', { dist: [6.5, 5.5], az: [30, 60], side: 'L' }, (lt) => bigNum('5× AROUND EARTH', 1350, 330, lt - (w('five', 13) - at), '#9FE8FF', 90, 'IN ONE SECOND')); cue(at, 'whoosh'); cue(w('five', 13), 'impact', { gain: 0.5 }); }
  { const at = cut(14); shot(id(), at, 'window POV: the star is now a glowing wall', 'cabin', { view: 'window', starScale: [2.0, 3.2], spin: 0.3, beam: 0.5 }); cue(at, 'whoosh'); }
  { const at = cut(15); shot(id(), at, 'Max CU: "but wait" to camera, then a small smile on "finger"', 'cabin', { view: 'cu', side: 'R', from: 'worried', to: 'curious', at: w('closer', 15) - at, starScale: 1.2, arms: 0.4 }); cue(at + 1, 'riser', { dur: L(16) - at - 1.1 }); }
  { const at = cut(16); shot(id(), at, 'Max MS: knowing half-smile on "finger"', 'cabin', { view: 'ms', side: 'L', from: 'curious', to: 'relieved', at: 0.5, starScale: 1.2 }); cue(w('finger', 16), 'pop'); }
  return { shots: S, cues: CUES };
}
