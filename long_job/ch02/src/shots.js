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
  shot(id(), 0, 'Max MS curious: how heavy?', 'cabin', { view: 'ms', side: 'R', from: 'calm', to: 'curious', at: 0.6, starScale: 0.3, arms: 0.4 });
  { const at = cut(1); shot(id(), at, 'close on the star, sugar cube appears', 'space', { dist: [4.5, 3.8], az: [20, 35], el: [15, 10], spin: 0.2, beam: 0.5, side: 'L' }, (lt) => cubeVsMountain(on(lt, at, 'sugar', 1), 0, 1300)); cue(at, 'whoosh'); cue(w('sugar', 1), 'pop'); }
  { const at = cut(2); shot(id(), at, 'BILLION TONS slam', 'space', { dist: [6, 5], az: [-20, -5], el: [5, 8], spin: 0.2, beam: 0.6, side: 'L' }, (lt) => bigNum('1,000,000,000', 1350, 380, lt - (w('billion', 2) - at), '#FFD43B', 120, 'TONS ON EARTH')); cue(w('billion', 2), 'impact', { gain: 0.6 }); cue(at, 'whip'); }
  { const at = cut(3); shot(id(), at, 'Max MS shocked: every car in America', 'cabin', { view: 'ms', side: 'L', from: 'curious', to: 'shocked', at: w('car', 3) - at, starScale: 0.3 }, (lt) => P('MORE THAN ALL U.S. CARS', 1320, 220, on(lt, at, 'car', 3), '#FFD43B', 50)); cue(at, 'whoosh'); }
  { const at = cut(4); shot(id(), at, 'sugar cube = mountain graphic', 'space', { dist: [9, 8], az: [100, 120], el: [8, 6], spin: 0.2, beam: 0.5, side: 'L', bright: 0.7 }, (lt) => cubeVsMountain(1, on(lt, at, 'mountain', 4), 1300)); cue(at, 'whoosh'); cue(w('mountain', 4), 'impact', { gain: 0.5 }); }
  { const at = cut(5); shot(id(), at, 'Max MS worried; punches through the floor (shake)', 'cabin', { view: 'ms', side: 'R', from: 'worried', to: 'shocked', at: w('punch', 5) - at, shakeAt: w('punch', 5) - at, shakeAmp: 0.025, starScale: 0.3 }); cue(w('punch', 5), 'thud', { gain: 0.8 }); }
  { const at = cut(6); shot(id(), at, 'pattern interrupt: camera whip past the star', 'space', { dist: [5, 3.6], az: [-70, 30], el: [20, 2], spin: 0.5, beam: 1, field: 0.5, side: 'R' }, (lt) => {}); cue(at, 'whip'); cue(at + 0.15, 'boom', { gain: 0.5 }); }
  { const at = cut(7); shot(id(), at, 'window POV: beams whipping past the ship', 'cabin', { view: 'window', starScale: [0.5, 0.7], spin: 0.6, beam: 1, flashAt: 1.0 }); cue(at, 'whoosh'); cue(at + 1, 'whoosh', { gain: 0.6 }); cue(at + 2.7, 'whoosh', { gain: 0.6 }); }
  { const at = cut(8); shot(id(), at, 'pulsar with beams, PULSAR pill', 'space', { dist: [11, 9], az: [160, 190], el: [6, 10], spin: 0.4, beam: 1, side: 'L' }, (lt) => P('PULSAR', 1350, 240, on(lt, at, 'pulsar', 8), '#9FE8FF', 64)); cue(at, 'whoosh'); }
  { const at = cut(9), b = w('nicknamed', 9) - 0.3;
    shot(id(), at, '1967: regular radio pulses on a scope', 'space', { dist: [40, 34], az: [0, 10], el: [3, 3], spin: 0.4, beam: 0.6, bright: 0.6, side: 'L' }, (lt) => {
      dateCard('1967', 'A STRANGE RADIO SIGNAL', seg(lt, 0.2, 0.5), 1350, 230); const k = seg(lt, 0.6, 1.0); if (k <= 0) return; const ctx = Wo.ctx; ctx.save(); ctx.globalAlpha = k; panel(1000, 400, 700, 300, 0.8);
      ctx.strokeStyle = '#7CF29A'; ctx.lineWidth = 5; ctx.beginPath(); for (let x = 0; x <= 640; x += 3) { const ph = (x + lt * 260) % 160; const y = 560 - (ph < 10 ? 110 * Math.sin(ph / 10 * Math.PI) : Math.sin(x * 0.7) * 3); x === 0 ? ctx.moveTo(1030 + x, y) : ctx.lineTo(1030 + x, y); } ctx.stroke(); ctx.restore(); });
    shot(id(), b, 'LGM-1: little green men', 'space', { dist: [22, 18], az: [30, 45], el: [8, 4], spin: 0.4, beam: 0.8, side: 'L' }, (lt) => bigNum('LGM-1', 1350, 360, lt - (w('lgm', 9) - b), '#7CF29A', 150, '"LITTLE GREEN MEN"'));
    for (let k = 0; k < 6; k++) cue(at + 0.8 + k * 0.62, 'tock', { gain: 0.5 }); cue(w('lgm', 9), 'impact', { gain: 0.5 }); }
  { const at = cut(10); shot(id(), at, 'Max MS talk: the student who found it', 'cabin', { view: 'ms', side: 'R', from: 'talk', to: 'curious', at: 2.5, starScale: 0.32, arms: 0.6 }, (lt) => P('JOCELYN BELL BURNELL', 600, 220, on(lt, at, 'jocelyn', 10), '#FFFFFF', 50)); cue(at, 'whoosh'); }
  { const at = cut(11); shot(id(), at, 'dead star spinning like a top', 'space', { dist: [6, 5], az: [210, 250], el: [25, 12], spin: 0.8, beam: 1, field: 0.4, side: 'R' }, (lt) => P('NOT ALIENS', 560, 240, on(lt, at, 'aliens', 11), '#FF8A8A', 58)); cue(at, 'whip'); }
  { const at = cut(12); shot(id(), at, 'Max CU shocked on "fast"', 'cabin', { view: 'cu', side: 'L', from: 'curious', to: 'shocked', at: w('fast', 12) - at, starScale: 0.35 }); cue(at, 'whoosh'); }
  { const at = cut(13); shot(id(), at, 'counter to 43,000 spins per minute', 'space', { dist: [8, 6.5], az: [-30, -60], el: [10, 14], spin: 1.1, beam: 1, side: 'R' }, (lt, d) => { const k = clamp((lt - (w('forty', 13) - at)) / 1.6); if (lt > w('forty', 13) - at - 0.1) bigNum((Math.round(43000 * eo(k) / 100) * 100).toLocaleString('en-US'), 560, 360, 1, '#FFD43B', 140, 'SPINS PER MINUTE'); });
    cue(w('forty', 13), 'ticks', { dur: 1.6 }); cue(w('forty', 13) + 1.6, 'impact', { gain: 0.5 }); }
  { const at = cut(14); shot(id(), at, '700+ spins every second', 'space', { dist: [4.5, 4], az: [80, 110], el: [0, 6], spin: 1.3, beam: 1, side: 'L' }, (lt) => bigNum('700+', 1350, 340, lt - (w('seven', 14) - at), '#9FE8FF', 170, 'SPINS EVERY SECOND')); cue(w('seven', 14), 'impact', { gain: 0.5 }); }
  { const at = cut(15); shot(id(), at, 'equator skim, quarter of light speed', 'space', { dist: [3.2, 2.9], az: [0, 40], el: [2, 0], spin: 1.3, beam: 0.6, side: 'R', fov: 34 }, (lt) => P('1/4 THE SPEED OF LIGHT', 560, 220, on(lt, at, 'quarter', 15), '#FFD43B', 54)); cue(at, 'whoosh'); }
  { const at = cut(16); shot(id(), at, 'two-shot: engines straining, crew tense', 'cabin', { view: 'two', from: 'worried', coFrom: 'worried', coTurn: 0.4, starScale: [0.5, 0.6], shakeAt: 0.2, shakeAmp: 0.01, alarm: false }); cue(at, 'slide', { dur: 3.5, gain: 0.5 }); }
  { const at = cut(17); shot(id(), at, 'Max CU: alarm, worried → shocked on "feet"', 'cabin', { view: 'cu', side: 'R', from: 'worried', to: 'shocked', at: w('feet', 17) - at, starScale: 0.6, alarm: true }, (lt) => warning(560, 300, eob(on(lt, at, 'alarm', 17)) * 0.7));
    cue(w('alarm', 17), 'alarm', { dur: 2.0, gain: 0.6 }); cue(at + 1.5, 'riser', { dur: w('head', 17) - at - 1.5 }); }
  return { shots: S, cues: CUES };
}
