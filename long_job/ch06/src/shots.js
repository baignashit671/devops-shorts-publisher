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
  shot(id(), 0, 'Max CU worried: the very last moment', 'cabin', { view: 'cu', side: 'R', from: 'worried', to: 'worried', starScale: 2.5 });
  cue(0.1, 'heartbeat'); cue(1.0, 'heartbeat'); cue(1.9, 'heartbeat');
  { const at = cut(1); shot(id(), at, 'surface skim: 2 cm atmosphere', 'surface', { h: [3, 1.2], tilt: [-20, -10] }, (lt) => P('ATMOSPHERE: ABOUT 2 CENTIMETERS', 960, 150, on(lt, at, 'couple', 1), '#9FE8FF', 50)); cue(at, 'whoosh'); }
  { const at = cut(2); shot(id(), at, 'Max CU shocked: crust 10 billion x steel', 'cabin', { view: 'cu', side: 'L', from: 'worried', to: 'shocked', at: w('billion', 2) - at, starScale: 2.8 }, (lt) => P('10 BILLION × STRONGER THAN STEEL', 1320, 220, on(lt, at, 'ten', 2), '#FFD43B', 44)); cue(w('billion', 2), 'impact', { gain: 0.5 }); }
  { const at = cut(3); shot(id(), at, 'final dive at 2/3 light speed', 'surface', { h: [9, 0.6], tilt: [-50, -30], hK: (lt) => clamp(lt / 5.2) ** 2 }, (lt) => bigNum('2/3 LIGHT SPEED', 960, 220, lt - (w('two-thirds', 3) - at), '#FFD43B', 100)); cue(at + 0.5, 'riser', { dur: 4.4 }); }
  { const at = cut(4); shot(id(), at, 'IMPACT: flash and shake', 'surface', { h: [0.6, 1.4], tilt: [-30, -20], shakeAt: 0.15, shakeAmp: 0.2 }, (lt) => flash(hit(lt - 0.15, 1.6))); cue(at + 0.12, 'boom', { gain: 0.9 }); }
  { const at = cut(5); shot(id(), at, 'star far: a bright flare where you hit, nuclear arsenal', 'space', { dist: [9, 8], az: [30, 50], el: [10, 12], spin: 0.3, beam: 0.6, flareK: (lt) => clamp(lt / 3), side: 'L' }, (lt) => { P('PHIL PLAIT, ASTRONOMER', 1350, 200, seg(lt, 0.4, 0.7), '#FFFFFF', 44); P('DWARFS EVERY NUKE ON EARTH', 1350, 330, on(lt, at, 'dwarf', 5), '#FF8A8A', 52); }); cue(at, 'whoosh'); }
  { const at = cut(6); shot(id(), at, 'very far: a tiny X-ray blip', 'space', { dist: [40, 50], az: [60, 70], el: [6, 6], spin: 0.3, beam: 0.5, flareK: (lt) => { const x = lt - (w('flash', 6) - at); return x > 0 ? clamp(x / 1.5) : 0; }, side: 'L' }, (lt) => P('THAT FLASH = YOU', 1350, 240, on(lt, at, 'you', 6), '#FFD43B', 60)); cue(w('flash', 6), 'pop'); }
  { const at = cut(7); shot(id(), at, 'Max CU: "I promised" to camera', 'cabin', { view: 'cu', side: 'R', from: 'calm', to: 'talk', at: 1.0, starScale: 0.4, arms: 0.4 }); cue(at, 'whoosh'); }
  { const at = cut(8), b = w('fifty', 8) - 0.2;
    shot(id(), at, 'Earth at night-edge: date card Dec 27 2004', 'earth', { dist: [7.5, 6.5], az: [-20, 0], side: 'L' }, (lt) => dateCard('DEC 27, 2004', 'A MAGNETAR FLARES', seg(lt, 0.2, 0.5), 1380, 260));
    shot(id(), b, 'the magnetar far away: flare begins', 'space', { dist: [16, 13], az: [300, 320], el: [8, 10], spin: 0.3, beam: 0.6, field: 0.8, flareK: (lt) => clamp((lt - 2.5) / 3), side: 'R' }, (lt) => P('50,000 LIGHT-YEARS AWAY', 560, 220, seg(lt, 0.2, 0.5), '#FFD43B', 50)); cue(at, 'whoosh'); cue(b, 'whip'); }
  { const at = cut(9); shot(id(), at, 'flare blast + 150,000 years of sunlight', 'space', { dist: [8, 10], az: [320, 335], el: [10, 12], spin: 0.3, beam: 0.6, field: 0.8, flareK: (lt) => clamp(lt / 1.2), side: 'R' }, (lt) => { bigNum('150,000 YEARS', 560, 300, lt - (w('hundred', 9) - at), '#FFD43B', 100, 'OF SUNLIGHT IN 0.1 SECONDS'); }); cue(at, 'boom', { gain: 0.6 }); }
  { const at = cut(10); shot(id(), at, 'wave hits Earth, upper atmosphere glows', 'earth', { dist: [6.5, 5.8], az: [-35, -15], waveK: (lt) => lt / 2.0, glowK: (lt) => clamp((lt - 1.0) / 0.5) * Math.exp(-Math.max(0, lt - 2) * 0.4), side: 'L' }, (lt) => P('IONOSPHERE DISRUPTED', 1380, 220, on(lt, at, 'ionosphere', 10), '#9FE8FF', 50)); cue(at + 0.9, 'impact', { gain: 0.6 }); }
  { const at = cut(11); shot(id(), at, 'Earth + warning: within 10 light-years', 'earth', { dist: [7, 6.2], az: [20, 35], side: 'L' }, (lt) => { P('IF WITHIN 10 LIGHT-YEARS', 1380, 180, on(lt, at, 'ten', 11), '#FF8A8A', 50); warning(1380, 420, eob(on(lt, at, 'damaged', 11)) * 0.7); }); cue(w('damaged', 11), 'slam', { gain: 0.6 }); }
  { const at = cut(12); shot(id(), at, 'Max MS relieved: none that close', 'cabin', { view: 'ms', side: 'R', from: 'worried', to: 'relieved', at: w('luckily', 12) - at + 0.2, starScale: 0.4 }); cue(at, 'whoosh'); }
  { const at = cut(13), b = w('remember', 13) - 0.2;
    shot(id(), at, 'Max side: looks up out the window, calm', 'cabin', { view: 'side', from: 'calm', to: 'curious', at: 0.6, turn: [0.2, 0.9], turnAt: 0.3, starScale: 0.3 });
    shot(id(), b, 'the opening image again: pole-on star, slowly spinning', 'space', { dist: [5.2, 4.6], az: [8, 14], el: [62, 55], spin: 0.1, beam: 1, field: 1, side: 'L' }); cue(b, 'whoosh', { gain: 0.6 }); }
  { const at = cut(14); shot(id(), at, 'ending: calm wide star on the left, right half free', 'space', { dist: [12, 13], az: [40, 48], el: [8, 8], spin: 0.25, beam: 0.8, field: 0.3, side: 'L' }); }
  return { shots: S, cues: CUES };
}
