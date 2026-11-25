// Motion helpers for faceless-shorts projects. Copy to <project>/src/core/ease.js and
//   import { smooth, backOut, expoIn, expoOut, slam, logLerp, shake, hit } from './core/ease.js';
// All take t in 0..1 (clamped) unless noted.
const c = (t) => Math.max(0, Math.min(1, t));

/** smoothstep-5: soft start and stop (camera moves) */
export const smooth = (t) => { t = c(t); return t * t * t * (t * (t * 6 - 15) + 10); };
/** fast out, gentle settle (supporting text rising in) */
export const expoOut = (t) => { t = c(t); return t === 1 ? 1 : 1 - Math.pow(2, -10 * t); };
/** quick exit (exits are faster than entrances: ~0.18 s) */
export const expoIn = (t) => { t = c(t); return t === 0 ? 0 : Math.pow(2, 10 * t - 10); };
/** entrance with ~8% overshoot, settles by the end (pills, labels, props popping in) */
export const backOut = (t, s = 1.2) => { t = c(t) - 1; return 1 + (s + 1) * t * t * t + s * t * t; };
/** hero word / number slam: scale factor over seconds since it appeared (1.6x -> 1 with a damped spring) */
export const slam = (sec, from = 1.6) => (sec <= 0 ? from : 1 + (from - 1) * Math.exp(-10 * sec) * Math.cos(2 * Math.PI * 2.2 * sec));
/** log-space zoom between two scales/distances (big scale changes never zoom linearly) */
export const logLerp = (a, b, k) => Math.exp(Math.log(a) + (Math.log(b) - Math.log(a)) * c(k));
/** camera shake offset for an impact `sec` seconds ago: returns [dx, dy] in units of `amp` */
export function shake(sec, amp = 1, dur = 0.35) {
  if (sec < 0 || sec > dur) return [0, 0];
  const e = Math.exp(-5 * sec / dur) * (1 - sec / dur) * amp;
  return [Math.sin(sec * 97) * e, Math.cos(sec * 71) * e];
}
/** 0..1 pulse for a beat hit `sec` seconds ago (glows, flashes, 1-2% frame pulses) */
export const hit = (sec, decay = 9) => (sec < 0 ? 0 : Math.exp(-sec * decay));
