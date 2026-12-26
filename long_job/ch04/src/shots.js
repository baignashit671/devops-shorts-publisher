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
  shot(id(), 0, 'gold ring turning on velvet', 'ring', { sparks: 0 }, (lt) => {});
  cue(0, 'whoosh'); cue(0.4, 'sparkle', { dur: 1.2 });
  { const at = cut(1); shot(id(), at, 'Max MS talk: the common belief', 'cabin', { view: 'ms', side: 'R', from: 'talk', to: 'curious', at: 2.0, starScale: 0.5, arms: 0.5 }, (lt) => P('MYTH: MADE IN EARTH OR THE SUN', 600, 220, on(lt, at, 'think', 1), '#FFFFFF', 46)); cue(at, 'whoosh'); }
  { const at = cut(2); shot(id(), at, 'Max MS: head shake, normal stars cannot', 'cabin', { view: 'ms', side: 'L', from: 'worried', to: 'worried', starScale: 0.5 }, (lt) => P('NORMAL STARS: NOT ENOUGH', 1320, 220, on(lt, at, 'gold', 2), '#FF8A8A', 50)); cue(at, 'whoosh'); }
  { const at = cut(3); shot(id(), at, 'neutron star with field: flood of neutrons', 'space', { dist: [5, 4.2], az: [60, 85], el: [14, 8], spin: 0.4, beam: 0.6, field: 0.8, side: 'L' }, (lt) => P('A FLOOD OF NEUTRONS', 1350, 240, on(lt, at, 'flood', 3), '#9FE8FF', 56)); cue(at, 'whip'); }
  { const at = cut(4), b = w('washington', 4) - 0.2;
    shot(id(), at, 'Earth + date card Aug 17 2017', 'earth', { dist: [7, 6], az: [-60, -40], side: 'L' }, (lt) => dateCard('AUG 17, 2017', 'A RIPPLE HITS EARTH', seg(lt, 0.2, 0.5), 1380, 260)); 
    shot(id(), b, 'LIGO detectors WA + LA, ripple passes', 'space', { dist: [40, 36], az: [0, 8], el: [4, 4], spin: 0.2, beam: 0.3, bright: 0.5, side: 'L' }, (lt) => ligo(seg(lt, 0, 0.3), clamp((lt - (w('ripple', 4) - b)) / 1.6)));
    cue(at, 'whoosh'); cue(w('ripple', 4), 'slide', { dur: 1.6, gain: 0.5 }); }
  { const at = cut(5); shot(id(), at, 'two neutron stars spiral in, ripples', 'merger', { k: [0.15, 0.7], dist: [10, 8], el: [30, 22], side: 'L' }, (lt) => P('GRAVITATIONAL WAVE', 1350, 240, on(lt, at, 'gravitational', 5), '#9FE8FF', 52)); cue(at, 'whoosh'); }
  { const at = cut(6); shot(id(), at, 'inspiral closer, 130 million light-years', 'merger', { k: [0.7, 0.97], dist: [6, 5], el: [12, 8], az: [40, 70], side: 'R' }, (lt) => P('130 MILLION LIGHT-YEARS', 560, 240, on(lt, at, 'hundred', 6), '#FFD43B', 50)); cue(at, 'riser', { dur: 2.5 }); }
  { const at = cut(7); shot(id(), at, 'two-shot: Max and copilot turn to the screen', 'cabin', { view: 'two', from: 'calm', to: 'curious', at: 1.0, turn: [0, 0.5], turnAt: 1.0, coFrom: 'calm', coTo: 'curious', coAt: 1.2, coTurn: 0.6, starScale: 0.6 }); cue(at, 'whoosh'); }
  { const at = cut(8); shot(id(), at, 'merger flash, gold cloud blooms', 'merger', { k: 1, kK: () => 1, bK: (lt) => clamp(lt / 6), dist: [7, 8], el: [16, 20], az: [70, 90], side: 'L' }, (lt) => { P('GOLD', 1350, 230, on(lt, at, 'gold', 8), '#FFC94A', 66); P('PLATINUM', 1350, 360, on(lt, at, 'platinum', 8), '#E6EEF5', 52); }); cue(at, 'boom', { gain: 0.6 }); cue(w('gold', 8), 'sparkle', { dur: 1.2 }); }
  { const at = cut(9); shot(id(), at, 'gold cloud wide, up to an Earth of gold', 'merger', { k: 1, kK: () => 1, bK: (lt) => 0.85 + 0.15 * clamp(lt / 6), dist: [11, 13], el: [22, 26], az: [100, 120], side: 'R' }, (lt) => bigNum('UP TO 1 EARTH', 560, 330, lt - (w('entire', 9) - at), '#FFC94A', 110, 'OF GOLD (NASA ESTIMATE)')); cue(w('entire', 9), 'impact', { gain: 0.6 }); }
  { const at = cut(10), b = w('forged', 10) - 0.2;
    shot(id(), at, 'Max MS curious: a lot of our gold', 'cabin', { view: 'ms', side: 'R', from: 'calm', to: 'curious', at: 0.6, starScale: 0.6 });
    shot(id(), b, 'ring with golden sparks: forged before the Sun', 'ring', { sparks: 1, c0: [-0.9, 0.6, 1.3], c1: [-0.6, 0.5, 1.0], side: 'R' }, (lt) => P('FORGED BEFORE THE SUN', 560, 220, seg(lt, 0.4, 0.7), '#FFC94A', 52)); cue(b, 'sparkle', { dur: 1.5 }); }
  { const at = cut(11); shot(id(), at, 'ring close, sparks: atoms from a collision', 'ring', { sparks: 1, c0: [0.5, 0.45, 0.85], c1: [0.35, 0.42, 0.7], side: 'L' }); cue(at, 'whoosh'); }
  { const at = cut(12); shot(id(), at, 'Max MS: subscribe line, warm', 'cabin', { view: 'ms', side: 'L', from: 'relieved', to: 'talk', at: 1.0, starScale: 0.6, arms: 0.7 }, (lt) => P('SUBSCRIBE: HOW THINGS RUN', 1320, 220, on(lt, at, 'subscribe', 12), '#FFFFFF', 46)); cue(at, 'whoosh'); }
  { const at = cut(13), b = w("you're", 13) - 0.1;
    shot(id(), at, 'Max CU worried as the magnet wakes, lamps flicker', 'cabin', { view: 'cu', side: 'R', from: 'worried', to: 'shocked', at: w('magnet', 13) - at, starScale: 1.2, alarm: true, flashAt: w('waking', 13) - at }); cue(b, 'riser', { dur: w('waking', 13) - b }); cue(w('waking', 13), 'impact', { gain: 0.6 }); }
  return { shots: S, cues: CUES };
}
