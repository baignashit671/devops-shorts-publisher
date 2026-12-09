#!/usr/bin/env python3
"""
How Things Run — science Short renderer (runs in GitHub Actions, no Claude usage, no paid APIs).
script JSON -> voice (Kokoro am_michael, the channel's narrator; edge-tts fallback) -> word-synced canvas scenes with
3D Fluent Emoji (MIT) -> synthesized SFX + music bed -> 1080x1920 MP4 (+ cover JPG + meta.json)

  python science_shorts/render.py science_shorts/scripts/<name>.json -o out
  python science_shorts/render.py <script> -o prev --stills 0.5,3,8          # quick PNG previews
env: FLUENT_DIR (folder of <codepoints>.webp, default science_shorts/assets/fluent), KOKORO_DIR (model files)
"""
import argparse, asyncio, base64, json, os, re, subprocess, sys, tempfile, wave
from pathlib import Path

import numpy as np

HERE = Path(__file__).resolve().parent
SR = 24000
FPS = 30
LEAD = 0.15     # silence before the first word (the hook must start instantly)
GAP = 0.10      # between lines of the flowing narration
PRE_TWIST = 0.38  # beat of silence before the reveal
TAIL = 0.9
VOICE = {"kokoro": os.environ.get("KOKORO_VOICE", "am_michael"), "edge": os.environ.get("EDGE_VOICE", "en-US-AndrewNeural")}


# ---------------------------------------------------------------- audio utils
def read_audio(path):
    raw = subprocess.run(["ffmpeg", "-v", "error", "-i", str(path), "-f", "f32le", "-ac", "1", "-ar", str(SR), "-"],
                         check=True, capture_output=True).stdout
    return np.frombuffer(raw, dtype=np.float32).copy()


def write_wav(path, x):
    with wave.open(str(path), "wb") as w:
        w.setnchannels(1); w.setsampwidth(2); w.setframerate(SR)
        w.writeframes((np.clip(x, -1, 1) * 32767).astype(np.int16).tobytes())


def trim(x, thr=0.012):
    idx = np.where(np.abs(x) > thr)[0]
    if not len(idx):
        return x, 0.0
    a = max(0, idx[0] - int(0.02 * SR)); b = min(len(x), idx[-1] + int(0.06 * SR))
    return x[a:b], a / SR


def spread(words, dur):
    """Word timings inside one line: letters-weighted, with extra room after punctuation."""
    k = [len(re.sub(r"[^\w]", "", w)) + 2 + (3 if w.endswith((",", ";", ":")) else 0) + (4 if w.endswith((".", "?", "!")) else 0) for w in words]
    tot, t, out = sum(k), 0.0, []
    for w, kk in zip(words, k):
        d = dur * kk / tot; out.append({"w": w, "s": t, "e": t + d * 0.9}); t += d
    return out


# ---------------------------------------------------------------- voices
_K = None
def tts_kokoro(text, tmp, i):
    global _K
    from kokoro_onnx import Kokoro
    import soundfile as sf
    if _K is None:
        md = Path(os.environ.get("KOKORO_DIR", HERE / "models"))
        _K = Kokoro(str(md / "kokoro-v1.0.onnx"), str(md / "voices-v1.0.bin"))
    s, sr = _K.create(text, voice=VOICE["kokoro"], speed=float(os.environ.get("KOKORO_SPEED", "1.08")), lang="en-us")
    p = tmp / f"l{i}.wav"; sf.write(p, s, sr)
    a, _ = trim(read_audio(p))
    return a, spread(text.split(), len(a) / SR)


async def _edge(text, mp3):
    import edge_tts
    c = edge_tts.Communicate(text, VOICE["edge"], rate="+8%", boundary="WordBoundary")
    b = []
    with open(mp3, "wb") as f:
        async for ch in c.stream():
            if ch["type"] == "audio": f.write(ch["data"])
            elif ch["type"] == "WordBoundary": b.append((ch["offset"] / 1e7, (ch["offset"] + ch["duration"]) / 1e7))
    return b


def tts_edge(text, tmp, i):
    mp3 = tmp / f"l{i}.mp3"; b = asyncio.run(_edge(text, mp3))
    a, off = trim(read_audio(mp3)); words = text.split()
    if len(b) == len(words):
        return a, [{"w": w, "s": max(0, s - off), "e": max(0, e - off)} for w, (s, e) in zip(words, b)]
    return a, spread(words, len(a) / SR)


def tts_silent(text, tmp, i):  # local layout tests without a voice
    d = len(text.split()) / 2.7
    return np.zeros(int(d * SR), np.float32), spread(text.split(), d)


# ---------------------------------------------------------------- sound design (synthesized here, royalty-free)
R = np.random.default_rng(3)
def env(n, a, r):
    t = np.arange(n) / SR; return np.minimum(1, t / max(a, 1e-4)) * np.exp(-t / max(r, 1e-4))


def whoosh(d=0.38):
    n = int(d * SR); x = R.standard_normal(n); t = np.linspace(0, 1, n)
    y = np.zeros(n); acc = 0.0; k = 0.02 + 0.25 * np.sin(np.pi * t) ** 2   # sweeping one-pole low-pass
    for i in range(n):
        acc += k[i] * (x[i] - acc); y[i] = acc
    return (y * np.sin(np.pi * t) ** 1.5 * 0.5).astype(np.float32)


def pop(f0=880):
    n = int(0.12 * SR); t = np.arange(n) / SR; f = f0 * np.exp(-t * 14) + 300
    return (np.sin(2 * np.pi * np.cumsum(f) / SR) * env(n, 0.002, 0.03) * 0.25).astype(np.float32)


def boom():
    n = int(1.1 * SR); t = np.arange(n) / SR; f = 95 * np.exp(-t * 3) + 38
    low = np.sin(2 * np.pi * np.cumsum(f) / SR) * env(n, 0.004, 0.35)
    hit = R.standard_normal(n) * env(n, 0.001, 0.05) * 0.25
    return ((low * 0.75 + hit) * 0.6).astype(np.float32)


def riser(d=1.0):
    n = int(d * SR); t = np.arange(n) / SR; f = 180 * (2 ** (t / d * 2.2))
    tone = np.sin(2 * np.pi * np.cumsum(f) / SR) * 0.12
    nz = R.standard_normal(n) * 0.06
    return ((tone + nz) * (t / d) ** 2.2).astype(np.float32)


def tick():
    n = int(0.03 * SR); return (R.standard_normal(n) * env(n, 0.0005, 0.006) * 0.18).astype(np.float32)


def music_bed(dur, seed):
    """Soft pulsing pad: minor chord loop + sub pulse at ~100 BPM. Quiet under the voice."""
    rr = np.random.default_rng(seed); n = int(dur * SR); t = np.arange(n) / SR
    roots = [[57, 60, 64], [53, 57, 60], [55, 59, 62], [52, 55, 59]]          # Am F G Em
    roots = roots[rr.integers(0, 4):] + roots[:rr.integers(0, 4)] or roots
    bar = 2.4; y = np.zeros(n)
    for b in range(int(dur / bar) + 1):
        ch = roots[b % len(roots)]; a = int(b * bar * SR); z = min(n, a + int(bar * SR) + int(0.4 * SR))
        if a >= n: break
        tt = t[a:z] - t[a]; e = np.minimum(1, tt / 0.5) * np.minimum(1, (bar + 0.4 - tt) / 0.5)
        for m in ch:
            f = 440 * 2 ** ((m - 69) / 12)
            y[a:z] += (np.sin(2 * np.pi * f * tt) + 0.3 * np.sin(2 * np.pi * 2 * f * tt + 0.4)) * e * 0.05
        f0 = 440 * 2 ** ((ch[0] - 12 - 69) / 12)
        for k in range(4):   # sub pulse per beat
            s = a + int(k * bar / 4 * SR); m = min(n, s + int(0.35 * SR))
            if s < n: y[s:m] += np.sin(2 * np.pi * f0 * t[:m - s]) * env(m - s, 0.005, 0.12) * 0.12
    return y.astype(np.float32)


# ---------------------------------------------------------------- emoji assets
def emoji_file(e, d: Path):
    cps = [f"{ord(c):x}" for c in e]
    for cand in ("-".join(cps), "-".join(c for c in cps if c != "fe0f"), "-".join([cps[0], "fe0f"] + cps[1:])):
        p = d / f"{cand}.webp"
        if cand and p.exists():
            return p
    return None


def collect_emojis(data):
    out = {"👍"}
    for s in data["scenes"]:
        for k in ("emoji", "inner", "from", "to"):
            if s.get(k): out.add(s[k])
        for side in ("a", "b"):
            if isinstance(s.get(side), dict) and s[side].get("emoji"): out.add(s[side]["emoji"])
        for it in s.get("items", []) or []:
            if it.get("emoji"): out.add(it["emoji"])
    return out


# ---------------------------------------------------------------- build
def build(script, outdir, tts, stills=None):
    data = json.loads(Path(script).read_text(encoding="utf-8"))
    outdir.mkdir(parents=True, exist_ok=True)
    tmp = Path(tempfile.mkdtemp(prefix="htr_")); slug = data["slug"]
    engine = {"kokoro": tts_kokoro, "edge": tts_edge, "silent": tts_silent}[tts]

    clips, timeline, t = [], [], LEAD
    for i, sc in enumerate(data["scenes"]):
        if sc["type"] == "reveal":
            t += PRE_TWIST
        try:
            a, words = engine(sc["line"], tmp, i)
        except Exception as e:
            if tts == "silent": raise
            alt = tts_edge if tts == "kokoro" else tts_kokoro
            print(f"[warn] {tts} failed on line {i} ({e}); using the other voice", file=sys.stderr)
            a, words = alt(sc["line"], tmp, i)
        dur = len(a) / SR; st = t
        words = [{"w": w["w"], "s": round(st + w["s"], 3), "e": round(st + w["e"], 3)} for w in words]
        cue_words = sc.get("cues") or ([sc["cue"]] if sc.get("cue") else [])
        cues = []
        for cw in cue_words:
            hit = next((w["s"] for w in words if cw and re.sub(r"[^\w]", "", w["w"]).lower().startswith(cw.lower()[:5])), None)
            cues.append(hit)
        end = st + dur + (GAP if i < len(data["scenes"]) - 1 else TAIL)
        timeline.append({"start": round(st, 3), "end": round(end, 3), "words": words, "cues": cues})
        clips.append((st, a)); t = end
    total = t
    timeline[0]["start"] = 0.0
    data["timeline"], data["duration"] = timeline, round(total, 3)
    print(f"[info] {len(timeline)} scenes, {total:.1f}s")

    # ---- mix: voice + sfx + music, then loudness-normalize to -14 LUFS
    mix = np.zeros(int((total + 0.5) * SR), np.float32)
    def put(at, x, g=1.0):
        a = max(0, int(at * SR)); b = min(len(mix), a + len(x)); mix[a:b] += x[: b - a] * g
    wh, bm = whoosh(), boom()
    for i, ((st, a), tl, sc) in enumerate(zip(clips, timeline, data["scenes"])):
        put(st, a, 1.0)
        if i: put(tl["start"] - 0.18, wh, 0.8)
        if sc["type"] in ("hook", "reveal"): put(tl["start"] if i else 0.0, bm, 0.9 if i else 0.7)
        if sc["type"] == "reveal": put(tl["start"] - 1.0, riser(1.0), 0.8)
        for c in tl["cues"]:
            if c is not None: put(c - 0.02, pop(), 0.8)
        if sc["type"] == "stat":
            c = (tl["cues"] or [None])[0] or (tl["start"] + (tl["end"] - tl["start"]) / 2)
            for k in np.arange(max(tl["start"] + 0.2, c - 0.9), c, 0.07): put(k, tick(), 0.7)
        if sc["type"] in ("steps",) and not any(tl["cues"]):
            for k in range(3): put(tl["start"] + 0.15 + k * (tl["end"] - tl["start"]) / 3.4, pop(700 + 120 * k), 0.7)
    bed = music_bed(total + 0.5, sum(map(ord, slug)))
    put(0, bed * 0.55)
    pre = tmp / "pre.wav"; write_wav(pre, mix / (np.max(np.abs(mix)) or 1) * 0.9)
    wav = tmp / "mix.wav"
    subprocess.run(["ffmpeg", "-y", "-v", "error", "-i", str(pre), "-af", "loudnorm=I=-14:TP=-1.5:LRA=9", "-ar", str(SR), str(wav)], check=True)

    # ---- assets for the page
    fd = Path(os.environ.get("FLUENT_DIR", HERE / "assets" / "fluent"))
    imgs, missing = {}, []
    for e in collect_emojis(data):
        p = emoji_file(e, fd)
        if p: imgs[e] = "data:image/webp;base64," + base64.b64encode(p.read_bytes()).decode()
        else: missing.append(e)
    if missing: print(f"[warn] no 3D image for {missing} (font fallback)", file=sys.stderr)

    from playwright.sync_api import sync_playwright
    html = (HERE / "template.html").read_text(encoding="utf-8")
    inject = "<script>window.DATA=" + json.dumps(data) + ";window.IMGS=" + json.dumps(imgs) + ";</script>\n<script>"
    page = tmp / "page.html"; page.write_text(html.replace("<script>", inject, 1), encoding="utf-8")

    def open_page(p):
        br = p.chromium.launch(args=["--disable-gpu", "--font-render-hinting=none"])
        pg = br.new_page(viewport={"width": 1080, "height": 1920}, device_scale_factor=1)
        pg.on("console", lambda m: print("[page]", m.text) if m.type in ("error", "warning") else None)
        pg.on("pageerror", lambda e: print("[page error]", e, file=sys.stderr))
        pg.goto(page.as_uri()); pg.wait_for_function("window.READY===true", timeout=60000)
        return br, pg

    if stills:
        with sync_playwright() as p:
            br, pg = open_page(p)
            for ts in stills:
                pg.evaluate(f"window.seek({ts})"); pg.screenshot(path=str(outdir / f"still_{ts:05.2f}.png"))
            br.close()
        print("[done] stills"); return None

    mp4 = outdir / f"{slug}.mp4"; n = int(total * FPS)
    ff = subprocess.Popen(["ffmpeg", "-y", "-v", "error", "-f", "image2pipe", "-framerate", str(FPS), "-c:v", "mjpeg", "-i", "-",
                           "-i", str(wav), "-map", "0:v", "-map", "1:a", "-c:v", "libx264", "-preset", "veryfast", "-crf", "19",
                           "-pix_fmt", "yuv420p", "-r", str(FPS), "-profile:v", "high", "-g", str(FPS * 2),
                           "-c:a", "aac", "-ar", "48000", "-ac", "2", "-b:a", "160k", "-shortest", "-movflags", "+faststart", str(mp4)],
                          stdin=subprocess.PIPE)
    with sync_playwright() as p:
        br, pg = open_page(p)
        for f in range(n):
            pg.evaluate(f"window.seek({f / FPS:.4f})")
            ff.stdin.write(pg.screenshot(type="jpeg", quality=92))
            if f % 150 == 0: print(f"[render] {f}/{n}", flush=True)
        pg.evaluate(f"window.seek({min(1.2, total / 3):.2f})"); pg.screenshot(path=str(outdir / f"{slug}_cover.jpg"), type="jpeg", quality=92)
        br.close()
    ff.stdin.close(); ff.wait()
    if ff.returncode: sys.exit("ffmpeg failed")
    yt = data.get("youtube", {})
    meta = {"title": yt.get("title", ""), "description": yt.get("description", ""), "tags": yt.get("tags", []),
            "keyword": yt.get("keyword", ""), "duration_sec": round(total, 1), "file": mp4.name}
    (outdir / f"{slug}.meta.json").write_text(json.dumps(meta, indent=1, ensure_ascii=False), encoding="utf-8")
    print(f"[done] {mp4} ({total:.1f}s)")
    return mp4


if __name__ == "__main__":
    ap = argparse.ArgumentParser()
    ap.add_argument("script"); ap.add_argument("-o", "--out", default="out")
    ap.add_argument("--tts", choices=["kokoro", "edge", "silent"], default=os.environ.get("TTS", "kokoro"))
    ap.add_argument("--stills", default=None)
    a = ap.parse_args()
    build(a.script, Path(a.out), a.tts, [float(x) for x in a.stills.split(",")] if a.stills else None)
