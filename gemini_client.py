"""
Shared Gemini caller for the Shorts generators (science_shorts/generate.py, interview_shorts/generate_script.py).

Why it exists: on busy days Google returns 503 "high demand" for every full Flash model at once, and old models get
retired (404). So the candidate list asks the API what is live, mixes Flash-Lite models in (they are on separate
capacity and usually still answer), drops a model for the rest of the run after a 400/404, and backs off over
several rounds before failing the job.

env: GEMINI_API_KEY (required), GEMINI_MODELS (optional comma list to try first)
"""
import json, os, re, sys, time, urllib.error, urllib.request

API = "https://generativelanguage.googleapis.com/v1beta"
BAD = ("image", "tts", "audio", "live", "embedding", "vision", "learnlm", "gemma", "robotics", "computer-use", "exp")
FALLBACK = ["gemini-flash-latest", "gemini-flash-lite-latest"]
PAUSES = [20, 60, 120, 240]  # seconds between rounds; 5 rounds (~7 min) - Dec 2026 503 spikes outlasted 3 min


def _ver(n):
    v = re.findall(r"gemini-(\d+(?:\.\d+)?)", n)
    return float(v[0]) if v else 0.0


def list_models(key):
    """Ask the API which models this key can use (model names get retired, so never hard-code them)."""
    try:
        with urllib.request.urlopen(f"{API}/models?key={key}&pageSize=200", timeout=30) as r:
            ms = json.loads(r.read()).get("models", [])
    except Exception as e:
        print(f"[gemini] model list failed: {e}", file=sys.stderr)
        return []
    names = [m["name"].split("/", 1)[1] for m in ms if "generateContent" in m.get("supportedGenerationMethods", [])]
    return [n for n in names if n.startswith("gemini") and "flash" in n and not any(b in n for b in BAD)]


def candidates(key):
    preferred = [m.strip() for m in os.environ.get("GEMINI_MODELS", "").split(",") if m.strip()]
    live = list_models(key)
    rank = lambda n: (_ver(n), "preview" not in n, "latest" in n)
    flash = sorted([n for n in live if "lite" not in n], key=rank, reverse=True)[:4]
    lite = sorted([n for n in live if "lite" in n], key=rank, reverse=True)[:3]
    # interleave so a full outage of one family costs only a few seconds before the other is tried
    mixed = []
    for i in range(max(len(flash), len(lite))):
        mixed += flash[i:i + 1] + lite[i:i + 1]
    out = []
    for m in preferred + mixed + FALLBACK:
        if m not in out:
            out.append(m)
    return out


def ask_gemini(prompt: str, temperature=0.9) -> dict:
    key = os.environ["GEMINI_API_KEY"]
    models = candidates(key)
    print(f"[gemini] candidates: {models}", file=sys.stderr)
    body = json.dumps({"contents": [{"parts": [{"text": prompt}]}],
                       "generationConfig": {"temperature": temperature, "responseMimeType": "application/json"}}).encode()
    dead, last = set(), None
    for rnd in range(len(PAUSES) + 1):
        if rnd:
            print(f"[gemini] all busy, waiting {PAUSES[rnd - 1]}s (round {rnd + 1})", file=sys.stderr)
            time.sleep(PAUSES[rnd - 1])
        for m in models:
            if m in dead:
                continue
            try:
                req = urllib.request.Request(f"{API}/models/{m}:generateContent?key={key}", data=body,
                                             headers={"Content-Type": "application/json"})
                with urllib.request.urlopen(req, timeout=120) as r:
                    out = json.loads(r.read())
                txt = out["candidates"][0]["content"]["parts"][0]["text"]
                txt = re.sub(r"^```(?:json)?|```$", "", txt.strip(), flags=re.M).strip()
                data = json.loads(txt)
                print(f"[gemini] {m} ok", file=sys.stderr)
                return data
            except urllib.error.HTTPError as e:
                last = f"{e.code} {e.read()[:200].decode('utf-8', 'replace')}"
                if e.code in (400, 403, 404):  # retired / not allowed for this key: never retry it this run
                    dead.add(m)
            except Exception as e:  # timeouts, bad JSON from the model: worth another try later
                last = e
            print(f"[gemini] {m}: {str(last)[:160]}", file=sys.stderr)
            time.sleep(2)
        if len(dead) == len(models):
            break
    raise SystemExit(f"Gemini failed after {len(PAUSES) + 1} rounds: {last}")
