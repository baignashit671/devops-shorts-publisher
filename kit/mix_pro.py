"""Second mixing pass for faceless-shorts projects: adds the cinematic cue types tools/mix.py doesn't know
(riser, boom, impact, ticks, heartbeat, whip) and masters to -14 LUFS / -1.5 dBTP with a two-pass loudnorm.
Run it right after tools/mix.py:
  <skill>/scripts/py tools/mix.py .  &&  <skill>/scripts/py REPO/kit/mix_pro.py .
Reads data/mix.wav + data/cues.json, keeps data/mix_raw.wav as a backup, writes data/mix.wav.
All sounds are synthesised here with numpy (no samples, nothing to license).
"""
import json, re, shutil, subprocess, sys
from pathlib import Path
import numpy as np
from scipy import signal
from scipy.io import wavfile

P = Path(sys.argv[1] if len(sys.argv) > 1 else '.')
SR = 48000
rng = np.random.default_rng(7)
raw = P / 'data/mix_raw.wav'
if not raw.exists(): shutil.copy(P / 'data/mix.wav', raw)          # mix.py output is the base; re-runs start from it
sr, x = wavfile.read(raw); assert sr == SR, sr
mix = x.astype(np.float64) / 32768
if mix.ndim == 1: mix = np.stack([mix, mix], 1)
N = len(mix)

def lp(x, f, o=2): b, a = signal.butter(o, min(f, SR / 2 - 100) / (SR / 2), 'low'); return signal.lfilter(b, a, x)
def bp(x, f0, f1, o=2): b, a = signal.butter(o, [f0 / (SR / 2), f1 / (SR / 2)], 'band'); return signal.lfilter(b, a, x)
def tt(d): return np.arange(int(d * SR)) / SR
def noise(d): return rng.standard_normal(int(d * SR))
def chirp(f0, f1, d): t = tt(d); f = f0 * (f1 / f0) ** (t / d); return np.sin(2 * np.pi * np.cumsum(f) / SR)
def dec(n, k): return np.exp(-np.linspace(0, k, n))
def norm(x, g): return x / (np.abs(x).max() + 1e-9) * g

def riser(d=1.2, **_):          # noise sweeping up, swelling to the end: END it on the line it introduces
    n = noise(d); t = np.linspace(0, 1, len(n)); out = np.zeros_like(n); step = int(0.02 * SR)
    for i in range(0, len(n), step):
        f = 250 * (9000 / 250) ** t[i]; seg = n[i:i + step]; out[i:i + step] = bp(seg, max(60, f * 0.6), min(SR / 2 - 200, f * 1.4), 1)
    return norm(out * t ** 2.4 + chirp(110, 440, d) * t ** 3 * 0.25, 0.55)
def boom(**_):                  # sub drop + noise burst: the one big reveal
    d = 1.6; n = int(d * SR); s = chirp(70, 30, d) * dec(n, 4); nz = lp(noise(d), 400) * dec(n, 9)
    return norm(s + 0.5 * nz, 0.95)
def impact(**_):                # numbers / stamps landing
    d = 0.4; n = int(d * SR); return norm(chirp(90, 42, d) * dec(n, 7) + lp(noise(d), 1200) * dec(n, 30) * 0.4, 0.8)
def ticks(d=1.0, **_):          # counter running: clicks slowing down
    out = np.zeros(int(d * SR) + SR // 10); t = 0.0; gap = 0.045
    while t < d: i = int(t * SR); c = bp(noise(0.012), 1800, 3200) * dec(int(0.012 * SR), 6); out[i:i + len(c)] += c; t += gap; gap *= 1.07
    return norm(out, 0.35)
def heartbeat(d=3.0, **_):      # lub-dub every 0.85 s under the tensest line
    out = np.zeros(int(d * SR) + SR); beat = lambda: chirp(60, 40, 0.12) * dec(int(0.12 * SR), 5)
    t = 0.0
    while t < d: i = int(t * SR); b = beat(); out[i:i + len(b)] += b; j = i + int(0.22 * SR); out[j:j + len(b)] += b * 0.7; t += 0.85
    return norm(lp(out, 200), 0.8)
def whip(**_):                  # fast scene change
    d = 0.32; n = noise(d); k = np.sin(np.pi * np.linspace(0, 1, len(n))) ** 2
    return norm(bp(n, 1800, 6000) * k * np.linspace(0.3, 1, len(n)) + lp(n, 600) * k * 0.5, 0.5)

FX = {'riser': riser, 'boom': boom, 'impact': impact, 'ticks': ticks, 'heartbeat': heartbeat, 'whip': whip}
LEVEL = {'riser': -12, 'boom': -6, 'impact': -8, 'ticks': -16, 'heartbeat': -10, 'whip': -12}
cues = json.loads((P / 'data/cues.json').read_text())['cues']
added = 0
for c in cues:
    fn = FX.get(c['type'])
    if not fn: continue
    s = fn(**({'d': c['dur']} if c.get('dur') else {})) * 10 ** (LEVEL[c['type']] / 20) * c.get('gain', 1.0)
    i = int(c['t'] * SR)
    if c['type'] == 'riser': i -= len(s)          # a riser cue's t is where it ENDS (the line it lands on)
    a, b = max(0, i), min(N, i + len(s))
    if b > a: mix[a:b] += s[a - i:b - i, None]; added += 1
mix = np.tanh(mix * 1.1) / 1.1
tmp = P / 'data/mix_pro_tmp.wav'; wavfile.write(tmp, SR, (np.clip(mix, -1, 1) * 32767).astype(np.int16))

# two-pass loudnorm to -14 LUFS, -1.5 dBTP
TARGET = 'I=-14:TP=-1.5:LRA=11'
r = subprocess.run(['ffmpeg', '-hide_banner', '-i', str(tmp), '-af', f'loudnorm={TARGET}:print_format=json', '-f', 'null', '-'], capture_output=True, text=True)
m = json.loads(re.findall(r'\{[^{}]*\}', r.stderr)[-1])
af = (f"loudnorm={TARGET}:measured_I={m['input_i']}:measured_TP={m['input_tp']}:measured_LRA={m['input_lra']}"
      f":measured_thresh={m['input_thresh']}:offset={m['target_offset']}:linear=true")
subprocess.run(['ffmpeg', '-v', 'error', '-y', '-i', str(tmp), '-af', af, '-ar', str(SR), '-c:a', 'pcm_s16le', str(P / 'data/mix.wav')], check=True)
tmp.unlink()
r2 = subprocess.run(['ffmpeg', '-hide_banner', '-i', str(P / 'data/mix.wav'), '-af', 'ebur128=peak=true', '-f', 'null', '-'], capture_output=True, text=True)
I = re.findall(r'I:\s+(-?[\d.]+) LUFS', r2.stderr)[-1]; TP = re.findall(r'Peak:\s+(-?[\d.]+) dBFS', r2.stderr)[-1]
print(f'data/mix.wav: {added} extra cues, {I} LUFS, true peak {TP} dBTP (input was {m["input_i"]} LUFS)')
