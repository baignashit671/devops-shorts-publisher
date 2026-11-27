#!/usr/bin/env python3
"""
DevOps Genius Zone — Interview-style Shorts renderer
JSON script  ->  TTS (edge-tts, free; Kokoro offline fallback)  ->  word-synced HTML scenes  ->  1080x1920 MP4

Usage:
  python render.py scripts/k8s_crashloop.json -o out/
  python render.py scripts/k8s_crashloop.json -o out/ --tts kokoro      # fully offline voice
  python render.py scripts/x.json -o out/ --music assets/bg.mp3          # optional background music
"""
import argparse, asyncio, json, os, re, subprocess, sys, tempfile, wave
from pathlib import Path

import numpy as np

HERE = Path(__file__).resolve().parent
SR = 24000
FPS = 30
LEAD_IN = 0.35       # silence before first line
GAP = 0.40           # pause between scenes
TAIL = 1.4           # hold on last scene

VOICES = {
    "edge":   {"interviewer": "en-US-AvaNeural",  "candidate": "en-US-AndrewNeural"},
    "kokoro": {"interviewer": "af_heart",         "candidate": "am_michael"},
}


# ---------------------------------------------------------------- audio utils
def read_audio(path: Path) -> np.ndarray:
    """Decode any audio file to mono float32 @ SR via ffmpeg."""
    raw = subprocess.run(
        ["ffmpeg", "-v", "error", "-i", str(path), "-f", "f32le", "-ac", "1", "-ar", str(SR), "-"],
        check=True, capture_output=True).stdout
    return np.frombuffer(raw, dtype=np.float32).copy()


def write_wav(path: Path, x: np.ndarray):
    x = np.clip(x, -1, 1)
    with wave.open(str(path), "wb") as w:
        w.setnchannels(1); w.setsampwidth(2); w.setframerate(SR)
        w.writeframes((x * 32767).astype(np.int16).tobytes())


def trim_silence(x: np.ndarray, thr=0.01):
    idx = np.where(np.abs(x) > thr)[0]
    if len(idx) == 0:
        return x, 0.0
    a = max(0, idx[0] - int(0.03 * SR)); b = min(len(x), idx[-1] + int(0.08 * SR))
    return x[a:b], a / SR


def split_words(text: str):
    return [w for w in text.split() if w]


def proportional_words(words, dur):
    """Estimate per-word timings from character weights (used when the engine gives none)."""
    weights = []
    for w in words:
        k = len(re.sub(r"[^\w]", "", w)) + 2
        if w.endswith((",", ";", ":")): k += 3
        if w.endswith((".", "?", "!")): k += 5
        weights.append(k)
    tot = sum(weights); t = 0.02 * dur; usable = dur * 0.96
    out = []
    for w, k in zip(words, weights):
        d = usable * k / tot
        out.append({"w": w, "s": t, "e": t + d * 0.92}); t += d
    return out


# ---------------------------------------------------------------- TTS engines
async def _edge(text, voice, rate, mp3):
    import edge_tts
    com = edge_tts.Communicate(text, voice, rate=rate, boundary="WordBoundary")
    bounds = []
    with open(mp3, "wb") as f:
        async for ch in com.stream():
            if ch["type"] == "audio":
                f.write(ch["data"])
            elif ch["type"] == "WordBoundary":
                bounds.append((ch["offset"] / 1e7, (ch["offset"] + ch["duration"]) / 1e7, ch["text"]))
    return bounds


def tts_edge(text, speaker, tmp: Path, idx, rate):
    mp3 = tmp / f"l{idx}.mp3"
    bounds = asyncio.run(_edge(text, VOICES["edge"][speaker], rate, mp3))
    audio = read_audio(mp3)
    audio, off = trim_silence(audio)
    words = split_words(text)
    if len(bounds) == len(words):
        wt = [{"w": w, "s": max(0, s - off), "e": max(0, e - off)} for w, (s, e, _) in zip(words, bounds)]
    else:  # punctuation / number tokenisation mismatch -> align by sequence where possible
        wt = proportional_words(words, len(audio) / SR)
        if bounds:
            b0, b1 = bounds[0][0] - off, bounds[-1][1] - off
            scale = (b1 - b0) / max(1e-3, wt[-1]["e"] - wt[0]["s"])
            wt = [{"w": x["w"], "s": b0 + (x["s"] - wt[0]["s"]) * scale, "e": b0 + (x["e"] - wt[0]["s"]) * scale} for x in wt]
    return audio, wt


_KOKORO = None
def tts_kokoro(text, speaker, tmp: Path, idx, rate):
    global _KOKORO
    from kokoro_onnx import Kokoro
    if _KOKORO is None:
        mdir = Path(os.environ.get("KOKORO_DIR", HERE / "models"))
        _KOKORO = Kokoro(str(mdir / "kokoro-v1.0.onnx"), str(mdir / "voices-v1.0.bin"))
    speed = 1.0 + int(rate.strip("%+") or 0) / 100.0 if rate else 1.0
    samples, sr = _KOKORO.create(text, voice=VOICES["kokoro"][speaker], speed=speed, lang="en-us")
    p = tmp / f"l{idx}.wav"
    import soundfile as sf
    sf.write(p, samples, sr)
    audio, _ = trim_silence(read_audio(p))
    return audio, proportional_words(split_words(text), len(audio) / SR)


# ---------------------------------------------------------------- sfx (synthesised, royalty-free)
def sfx_whoosh(d=0.45):
    n = int(d * SR); t = np.linspace(0, 1, n)
    noise = np.random.default_rng(1).standard_normal(n)
    # crude band-pass sweep: moving average of decreasing width
    out = np.zeros(n); k0 = 40
    for i in range(0, n, 256):
        k = max(2, int(k0 * (1 - t[i]) + 3)); seg = noise[i:i + 256]
        out[i:i + 256] = np.convolve(seg, np.ones(k) / k, mode="same")
    env = np.sin(np.pi * t) ** 2
    return (out * env * 0.22).astype(np.float32)


def sfx_pop(d=0.12):
    n = int(d * SR); t = np.arange(n) / SR
    f = 900 * np.exp(-t * 18) + 380
    return (np.sin(2 * np.pi * np.cumsum(f) / SR) * np.exp(-t * 32) * 0.16).astype(np.float32)


# ---------------------------------------------------------------- main
def build(script_path: Path, outdir: Path, tts: str, rate: str, music: str | None, keep: bool, stills=None):
    data = json.loads(script_path.read_text(encoding="utf-8"))
    data.setdefault("handle", "@devopsgeniuszone")
    data.setdefault("steps", ["Question", "Think", "Answer"])
    outdir.mkdir(parents=True, exist_ok=True)
    tmp = Path(tempfile.mkdtemp(prefix="dgz_"))
    slug = data.get("slug") or script_path.stem

    # 1) voice every scene
    engine = tts_edge if tts == "edge" else tts_kokoro
    clips, timeline, t = [], [], LEAD_IN
    for i, sc in enumerate(data["scenes"]):
        spk = sc.get("speaker", "candidate")
        try:
            audio, words = engine(sc["line"], spk, tmp, i, rate)
        except Exception as e:
            if tts == "edge":
                print(f"[warn] edge-tts failed on scene {i} ({e}); falling back to Kokoro", file=sys.stderr)
                audio, words = tts_kokoro(sc["line"], spk, tmp, i, rate)
            else:
                raise
        dur = len(audio) / SR
        start = t
        words = [{"w": w["w"], "s": round(start + w["s"], 3), "e": round(start + w["e"], 3)} for w in words]
        # reveal cues: item "cue" word -> its spoken time, else spread evenly (JS default)
        cues = []
        items = sc.get("items") or sc.get("points") or []
        cue_words = sc.get("cues") or [it.get("cue") if isinstance(it, dict) else None for it in items]
        for cw in cue_words:
            hit = None
            if cw:
                for w in words:
                    if re.sub(r"[^\w]", "", w["w"]).lower().startswith(cw.lower()):
                        hit = w["s"]; break
            cues.append(hit)
        end = start + dur + (GAP if i < len(data["scenes"]) - 1 else TAIL)
        timeline.append({"start": round(start, 3), "end": round(end, 3), "words": words, "cues": cues})
        clips.append((start, audio))
        t = end
    total = t
    data["timeline"], data["duration"] = timeline, round(total, 3)
    print(f"[info] {len(timeline)} scenes, {total:.1f}s")

    # 2) mix audio: voice + sfx (+ optional music)
    mix = np.zeros(int((total + 0.5) * SR), dtype=np.float32)
    def put(at, x, g=1.0):
        a = int(at * SR); b = min(len(mix), a + len(x)); mix[a:b] += x[: b - a] * g
    wh, pop = sfx_whoosh(), sfx_pop()
    for i, ((st, audio), tl) in enumerate(zip(clips, timeline)):
        put(st, audio)
        if i: put(max(0, tl["start"] - 0.25), wh)
        for c in tl["cues"]:
            if c is not None: put(c - 0.02, pop)
    if music:
        m = read_audio(Path(music))
        if len(m):
            reps = int(np.ceil(len(mix) / len(m))); m = np.tile(m, reps)[: len(mix)]
            fade = np.ones(len(mix)); fl = int(1.5 * SR); fade[-fl:] = np.linspace(1, 0, fl)
            mix += m * 0.08 * fade
    peak = np.max(np.abs(mix)) or 1
    mix = mix / peak * 0.89
    wav = tmp / "mix.wav"; write_wav(wav, mix)

    # 3) render frames with headless Chromium -> ffmpeg
    from playwright.sync_api import sync_playwright
    html = (HERE / "template.html").read_text(encoding="utf-8")
    html = html.replace("<script>", "<script>window.DATA=" + json.dumps(data) + ";</script>\n<script>", 1)
    page_file = tmp / "page.html"; page_file.write_text(html, encoding="utf-8")
    mp4 = outdir / f"{slug}.mp4"
    nframes = int(total * FPS)
    if stills:  # quick preview: a few PNG frames, no video
        with sync_playwright() as p:
            br = p.chromium.launch(args=["--disable-gpu"]); pg = br.new_page(viewport={"width": 1080, "height": 1920})
            pg.goto(page_file.as_uri()); pg.wait_for_function("window.READY===true"); pg.evaluate("document.fonts.ready")
            for ts in stills:
                pg.evaluate(f"window.seek({ts})"); pg.screenshot(path=str(outdir / f"still_{ts:05.1f}.png"))
            br.close()
        print("[done] stills"); return None
    ff = subprocess.Popen([
        "ffmpeg", "-y", "-v", "error", "-f", "image2pipe", "-framerate", str(FPS), "-c:v", "mjpeg", "-i", "-",
        "-i", str(wav), "-map", "0:v", "-map", "1:a",
        "-c:v", "libx264", "-preset", "veryfast", "-crf", "19", "-pix_fmt", "yuv420p", "-r", str(FPS),
        "-profile:v", "high", "-level", "4.1", "-g", str(FPS * 2),
        # Instagram Reels reject 24 kHz mono audio: always 48 kHz stereo AAC, 128 kbps
        "-c:a", "aac", "-ar", "48000", "-ac", "2", "-b:a", "128k",
        "-shortest", "-movflags", "+faststart", str(mp4)], stdin=subprocess.PIPE)
    with sync_playwright() as p:
        br = p.chromium.launch(args=["--disable-gpu", "--font-render-hinting=none"])
        pg = br.new_page(viewport={"width": 1080, "height": 1920}, device_scale_factor=1)
        pg.goto(page_file.as_uri()); pg.wait_for_function("window.READY===true")
        pg.evaluate("document.fonts.ready")
        for f in range(nframes):
            pg.evaluate(f"window.seek({f / FPS:.4f})")
            ff.stdin.write(pg.screenshot(type="jpeg", quality=92))
            if f % 150 == 0: print(f"[render] {f}/{nframes}", flush=True)
        # thumbnail-ish still from the question scene
        pg.evaluate(f"window.seek({min(2.5, total / 2):.2f})")
        pg.screenshot(path=str(outdir / f"{slug}_cover.jpg"), type="jpeg", quality=92)
        br.close()
    ff.stdin.close(); ff.wait()
    if ff.returncode: sys.exit("ffmpeg failed")

    # 4) upload metadata
    yt = data.get("youtube", {})
    meta = {
        "title": yt.get("title") or f"{data['title']} {data.get('title_highlight','')} | DevOps Interview #shorts".strip(),
        "description": yt.get("description", ""),
        "tags": yt.get("tags", []),
        "keyword": yt.get("keyword", ""),
        "categoryId": "27", "duration_sec": round(total, 1), "file": mp4.name,
    }
    (outdir / f"{slug}.meta.json").write_text(json.dumps(meta, indent=2), encoding="utf-8")
    if not keep:
        subprocess.run(["rm", "-rf", str(tmp)])
    print(f"[done] {mp4}  ({total:.1f}s)")
    return mp4


if __name__ == "__main__":
    ap = argparse.ArgumentParser()
    ap.add_argument("script"); ap.add_argument("-o", "--out", default="out")
    ap.add_argument("--tts", choices=["edge", "kokoro"], default=os.environ.get("TTS", "edge"))
    ap.add_argument("--rate", default="+6%", help="speech rate, e.g. +6%%")
    ap.add_argument("--music", default=None); ap.add_argument("--keep", action="store_true")
    ap.add_argument("--stills", default=None, help="comma-separated seconds -> PNG previews only")
    a = ap.parse_args()
    build(Path(a.script), Path(a.out), a.tts, a.rate, a.music, a.keep,
          [float(x) for x in a.stills.split(',')] if a.stills else None)
