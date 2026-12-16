#!/usr/bin/env python3
"""
Writes the script for one science Short with the free Gemini tier, fact-checks it in a second pass and applies the
channel's US SEO rules. Prints the path of science_shorts/scripts/<date>-<slug>.json.

  python science_shorts/generate.py --category space          # space | body | survival | nature | engineering
  python science_shorts/generate.py --category auto --topic "what happens if you swallow a magnet"
  python science_shorts/generate.py --dry                      # print the script, save nothing

It reads what the channel already published (results/*.json, _published.md) so it never repeats a topic, and the
latest stats (stats/latest.json) so it learns which hooks get the most views.
env: GEMINI_API_KEY (required), GEMINI_MODELS (optional comma list to try first)
"""
import argparse, datetime, glob, hashlib, json, os, re, sys, time, urllib.error, urllib.request
from pathlib import Path
sys.path.insert(0, str(Path(__file__).resolve().parent.parent))
import gemini_client

HERE = Path(__file__).resolve().parent
ROOT = HERE.parent
API = "https://generativelanguage.googleapis.com/v1beta"
PREFERRED = [m for m in os.environ.get("GEMINI_MODELS", "").split(",") if m.strip()]
CATS = ["space", "body", "survival", "nature", "engineering"]
CHANNELS = {
    "htr": {"name": "How Things Run", "dir": ROOT, "scripts": HERE / "scripts", "other": ROOT / "curious"},
    "curious": {"name": "Curious Universe", "dir": ROOT / "curious", "scripts": ROOT / "curious" / "scripts", "other": ROOT},
}
CH = CHANNELS["htr"]
TYPES = ["hook", "stat", "compare", "zoom", "steps", "myth", "meter", "journey", "reveal", "cta"]

CAT_BRIEF = {
    "space": "space and astronauts: what happens to the body or objects in space, planets, the Moon, the Sun, black holes, NASA missions",
    "body": "the human body: everyday 'what happens if' questions about organs, sleep, food, reflexes, senses, extreme conditions",
    "survival": "real survival science: 'what if' disasters and dangers Americans could face (weather, wild places, accidents) and what actually saves you",
    "nature": "wild animals and planet Earth: dangerous or record-breaking animals in the US and the world, volcanoes, oceans, storms",
    "engineering": "engineering marvels and surprising history: famous US structures, machines, inventions, the secrets behind how things run",
}


# ---------------------------------------------------------------- Gemini
def list_models(key):
    try:
        with urllib.request.urlopen(f"{API}/models?key={key}&pageSize=200", timeout=30) as r:
            ms = json.loads(r.read()).get("models", [])
    except Exception as e:
        print(f"[gemini] model list failed: {e}", file=sys.stderr); return []
    names = [m["name"].split("/", 1)[1] for m in ms if "generateContent" in m.get("supportedGenerationMethods", [])]
    bad = ("image", "tts", "audio", "live", "embedding", "vision", "learnlm", "gemma", "robotics", "computer-use", "exp")
    names = [n for n in names if n.startswith("gemini") and not any(b in n for b in bad)]
    def rank(n):
        v = re.findall(r"gemini-(\d+(?:\.\d+)?)", n); ver = float(v[0]) if v else 0
        tier = 2 if "flash" in n and "lite" not in n else 1 if "flash" in n else 0
        return (tier, ver, "preview" not in n, "latest" in n)
    return sorted(names, key=rank, reverse=True)


def ask_gemini(prompt: str, temperature=0.9) -> dict:
    return gemini_client.ask_gemini(prompt, temperature)


# ---------------------------------------------------------------- what the channel already did
def published_titles():
    seen = []
    for base in (CH["dir"], CH["other"]):
        seen += _titles(base)
    for p in glob.glob(str(CH["scripts"] / "*.json")):  # scripts written but maybe not uploaded yet
        try:
            seen.append(json.load(open(p))["youtube"]["title"].replace(" #shorts", ""))
        except Exception:
            pass
    out = []
    for s in seen:
        if s and s not in out:
            out.append(s)
    return out


def _titles(base):
    seen = []
    for p in glob.glob(str(base / "results" / "*.json")):
        try:
            seen.append(json.load(open(p))["title"].replace(" #shorts", ""))
        except Exception:
            pass
    pub = base / "_published.md"
    if pub.exists():
        for line in pub.read_text(encoding="utf-8").splitlines():
            parts = [x.strip() for x in line.split("|")]
            if len(parts) >= 4:
                seen.append(parts[1][:80]); seen.append(parts[3].replace(" #shorts", ""))
    return seen


def top_performers(n=10):
    try:
        v = json.load(open(CH["dir"] / "stats" / "latest.json"))["videos"]
    except Exception:
        return []
    v = [x for x in v if x.get("style") != "interview" and x.get("hours_live", 0) >= 24]
    v.sort(key=lambda x: -x.get("views", 0))
    return [f"{x['title'].replace(' #shorts', '')} ({x['views']} views)" for x in v[:n]]


# ---------------------------------------------------------------- prompt
SCHEMA = r"""
Return ONLY JSON (no markdown) with this shape:
{
 "topic": "<the exact question this Short answers>",
 "category": "<space|body|survival|nature|engineering>",
 "slug": "<kebab-case, 3-7 words, e.g. what-if-a-moose-charged-you>",
 "theme": "<lab|ember|deep|ice|toxic>   // lab=general science, ember=heat/fire/danger, deep=ocean/night, ice=cold/space, toxic=poison/animals",
 "scenes": [ 8 to 10 scenes, in order. Each scene = ONE spoken sentence or clause (7-16 words) = one picture.
   Common keys on every scene: "type", "line" (spoken), "key" (ONE word from line shown in yellow in the caption)
   Types and their extra keys:
   {"type":"hook",    "emoji":"<hero emoji>", "text":"<on-screen question, max 6 words, CAPS>"}                 // ALWAYS scene 1
   {"type":"stat",    "emoji":"<emoji>", "value":"<number as digits, e.g. 2980 or 1.5>", "unit":"<short unit, e.g. PSI, °F, mph, %>", "label":"<max 4 words>", "cue":"<word from line said when the number lands>"}
   {"type":"compare", "a":{"emoji":"<e>","label":"<max 2 words>","value":<number>}, "b":{"emoji":"<e>","label":"<max 2 words>","value":<number>}, "unit":"<unit>"}
   {"type":"zoom",    "emoji":"<outside thing>", "inner":"<what's inside / microscopic>", "label":"<max 4 words>"}
   {"type":"steps",   "items":[{"emoji":"<e>","text":"<max 3 words>"} x3], "cues":["<word from line for item 1>","<item 2>","<item 3>"]}
   {"type":"myth",    "myth":"<max 6 words>", "fact":"<max 6 words>"}
   {"type":"meter",   "emoji":"<e>", "label":"<max 3 words, e.g. DANGER LEVEL>", "value":<0.0-1.0>}
   {"type":"journey", "from":"<emoji>", "to":"<emoji>", "label":"<max 4 words>"}
   {"type":"reveal",  "emoji":"<e>", "text":"<the twist, max 6 words>"}                                        // the twist, 2nd-to-last
   {"type":"cta",     "emoji":"<e>", "text":"<challenge question to comment on, max 6 words>"}                  // ALWAYS last
 ],
 "sources": ["<2-4 reliable sources you based the facts on: NASA, NIH/MedlinePlus, CDC, NOAA, USGS, NPS, Smithsonian, Britannica, peer-reviewed>"],
 "youtube": {
   "keyword": "<main search phrase, 2-6 words, exactly how a US viewer would type it>",
   "title": "<MAX 55 chars, Title Case, curiosity hook phrased as the question people search ('What If...', 'What Happens If...', 'Can You...', 'Why...'), may add a 2-4 word teaser after it like the top performers; no emoji, no hashtags>",
   "description": "<70-120 words, no hashtags. Line 1 = the title question containing the keyword. Then 2-3 plain sentences with the answer and the surprising fact, using 2-3 related search phrases naturally. Then 'Sources: <short source names>'. Last line: 'Subscribe to CHANNEL for a new science Short every day.'>",
   "hashtags": ["<3 specific topic hashtags without #, lowercase, e.g. space, astronaut, nasa>"],
   "tags": ["<12-15 tags: the keyword exactly, 4-5 long-tail US search phrases, related topic words, 'science shorts', 'what if'>"]
 }
}
RULES
- Every scene type except hook/cta at most twice; use at least 5 different types; 'reveal' exactly once.
- Pictures: use common, clearly drawable emojis (animals, body parts, planets, weather, tools, people, objects). No flags, no text emojis, no skin-tone modifiers.
- EVERY scene object MUST have a non-empty "line" (the spoken narration for that scene), including stat, compare, meter, steps and cta scenes.
- Total spoken words 80-105 (30-40 seconds). Numbers in "line" are written the way they are said ("two thousand nine hundred eighty").
- Write how an American talks to a friend: flowing, vivid, second person ("you"), with connecting words ("Well,", "so", "but", "which means").
- Beat sheet: HOOK (the danger or the counter-intuitive question, under 2 s) -> escalation (each line raises the stakes or adds a step) ->
  a myth or surprise -> the twist line starting "But" or "The craziest part?" -> a last line that flows back into the first line (loop).
- Accuracy first: only well-established facts, numbers you are sure of, no medical advice beyond standard safety guidance, no gore.
- Original writing. Do NOT copy any creator's script.
"""


def build_prompt(cat, topic, avoid, tops, seed):
    today = datetime.date.today().strftime("%B %d, %Y")
    p = (f"You write viral 30-40 second YouTube Shorts for '{CH["name"]}', a science channel for a US audience (adults 18-44). "
         f"Today is {today}. Goal: maximum swipe-stop, retention to the end, rewatches (loop), comments and shares.\n")
    if topic:
        p += f"Topic (given): {topic}\n"
    else:
        p += (f"Category: {CAT_BRIEF[cat]}.\nPick ONE fresh topic yourself: a question Americans actually search or argue about, "
              f"seasonal or in the news this month if possible, with a real 'wait, what?' fact. Variety seed: {seed}.\n")
    if tops:
        p += "Our best performers (learn their hook style, do NOT repeat them):\n- " + "\n- ".join(tops) + "\n"
    if avoid:
        p += "ALREADY PUBLISHED - never pick these or close variants:\n- " + "\n- ".join(avoid[-220:]) + "\n"
    return p + SCHEMA


CHECK = """You are a strict science fact-checker for a US YouTube channel. Below is a Short's script as JSON.
Check every factual claim, number and safety statement in "line", "text", "value", "label", "myth", "fact" and "youtube".
Fix anything wrong, exaggerated or unsafe (keep the style, the JSON shape and the word count). If a claim can't be verified,
replace it with a verified one. Return ONLY the corrected JSON, with one extra key "factcheck": "<one line: what you changed, or 'ok'>".
JSON:
"""


# ---------------------------------------------------------------- checks + SEO
EMOJI_RX = re.compile("[\U0001F000-\U0001FAFF☀-➿⬀-⯿️‍\U0001F3FB-\U0001F3FF]")


REPAIR = ("This JSON script for a YouTube Short has scenes with no \"line\" key (the spoken narration). Add a \"line\" to "
          "EVERY scene that lacks one: 8-14 natural spoken words that match that scene's visuals (numbers written as words), "
          "keeping the story flowing from the previous scene to the next. Total spoken words across all scenes: 80-105. "
          "Change nothing else. Return ONLY the full corrected JSON.\n\n")
LINE_ALIASES = ("line", "spoken", "narration", "voiceover", "voice_over", "vo", "speech", "script", "say", "dialogue", "text")


def normalize(d):
    """Lighter models (Flash-Lite) sometimes rename keys; map them back to what the renderer expects."""
    if isinstance(d, list):
        d = {"scenes": d}
    if "scenes" not in d:
        for k in ("script", "short", "video"):
            if isinstance(d.get(k), dict) and "scenes" in d[k]:
                d.update(d.pop(k)); break
    for s in d.get("scenes", []):
        if not isinstance(s, dict):
            continue
        if not str(s.get("line") or "").strip():
            for k in LINE_ALIASES[1:]:
                if isinstance(s.get(k), str) and s[k].strip():
                    s["line"] = s[k].strip(); break
        if isinstance(s.get("type"), str):
            s["type"] = s["type"].strip().lower()
    return d


def validate(d):
    sc = d["scenes"]
    assert 7 <= len(sc) <= 11, f"{len(sc)} scenes"
    assert sc[0]["type"] == "hook" and sc[-1]["type"] == "cta", "hook first / cta last"
    assert all(s["type"] in TYPES for s in sc), "unknown type"
    assert sum(s["type"] == "reveal" for s in sc) == 1, "one reveal"
    assert len({s["type"] for s in sc}) >= 5, "variety"
    words = sum(len(s["line"].split()) for s in sc)
    assert 70 <= words <= 140, f"{words} words"  # Flash-Lite runs long; 140 words is about 50 s, still a Short
    for s in sc:
        t = s["type"]
        if t in ("hook", "stat", "zoom", "meter", "reveal", "cta"):
            assert s.get("emoji"), f"{t} needs emoji"
        if t == "steps":
            assert len(s.get("items", [])) == 3
        if t == "compare":
            float(s["a"]["value"]); float(s["b"]["value"])
        if t == "stat":  # models often write "1800s", "$5,000" or "10x": keep the number, move the rest into the unit
            v = str(s["value"]).strip(); mm = re.fullmatch(r"([^\d]*?)([\d][\d.,]*)\s*(.*)", v)
            if mm and v != mm.group(2):
                s["value"] = mm.group(2)
                extra = (mm.group(1) + " " + mm.group(3)).strip()
                if extra and not str(s.get("unit") or "").strip():
                    s["unit"] = extra
            assert re.fullmatch(r"[\d.,]+", str(s["value"]).strip()), f"stat value {s['value']}"
        if t == "meter":
            s["value"] = max(0.05, min(1.0, float(s["value"])))
        # strip skin tones / flags the renderer can't draw consistently
        for k in ("emoji", "inner", "from", "to"):
            if s.get(k):
                s[k] = re.sub("[\U0001F3FB-\U0001F3FF]", "", s[k])
        if not s.get("key") or s["key"].lower() not in s["line"].lower():
            ws = sorted(re.findall(r"[A-Za-z']+", s["line"]), key=len, reverse=True)
            s["key"] = ws[0] if ws else ""


def seo(d, cat):
    yt = d.setdefault("youtube", {})
    title = EMOJI_RX.sub("", yt.get("title") or d["topic"])
    title = re.sub(r"#\w+|\|", "", title); title = re.sub(r"\s+", " ", title).strip(" -:")
    if len(title) > 58 and "?" in title[:58]:  # too long: drop the teaser after the question, never cut it mid-phrase
        title = title[:title.index("?") + 1]
    elif len(title) > 58:
        title = title[:58].rsplit(" ", 1)[0].rstrip(" ,:-")
    yt["title"] = title + " #shorts"
    desc = EMOJI_RX.sub("", yt.get("description", "")).strip().replace("CHANNEL", CH["name"])
    desc = re.sub(r"(?m)^\s*#.*$", "", desc).strip()
    if "subscribe" not in desc.lower():
        desc += f"\n\nSubscribe to {CH['name']} for a new science Short every day."
    hs = ["shorts"] + [re.sub(r"[^a-z0-9]", "", h.lower()) for h in yt.get("hashtags", [])][:3] + ["science"]
    seen = []
    [seen.append(h) for h in hs if h and h not in seen]
    yt["description"] = desc + "\n\n" + " ".join("#" + h for h in seen[:5])
    base = ["science shorts", "what if", "science facts", CH["name"].lower()]
    out, total = [], 0
    for t in [yt.get("keyword", "")] + yt.get("tags", []) + base:
        t = re.sub(r"[<>#]", "", EMOJI_RX.sub("", str(t))).strip().lower()
        if t and t not in out and total + len(t) < 450 and len(out) < 15:
            out.append(t); total += len(t) + 1
    yt["tags"] = out
    d["category"] = d.get("category") if d.get("category") in CATS else cat


def similar(a, b):
    stop = {"what", "happens", "would", "your", "with", "from", "that", "this", "shorts", "really", "could", "there",
            "truth", "secret", "crazy", "reality", "real", "here", "when", "does", "into"}
    w = lambda s: {x.rstrip("s") for x in re.findall(r"[a-z]{4,}", s.lower())} - {x.rstrip("s") for x in stop}
    A, B = w(a), w(b)  # same topic = 60% of the shorter title's key words match (caught 'Metal(s) Touch in Space' twice)
    return len(A & B) >= max(2, -(-3 * min(len(A), len(B)) // 5)) if A and B else False


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--category", default="auto")
    ap.add_argument("--topic", default="")
    ap.add_argument("--slot", default="")
    ap.add_argument("--channel", choices=list(CHANNELS), default="htr")
    ap.add_argument("--dry", action="store_true")
    a = ap.parse_args()
    global CH
    CH = CHANNELS[a.channel]
    today = datetime.datetime.utcnow()
    cat = a.category if a.category in CATS else CATS[(today.timetuple().tm_yday * 7 + int(hashlib.md5(a.slot.encode()).hexdigest(), 16)) % 5]
    avoid, tops = published_titles(), top_performers()
    seed = hashlib.md5(f"{today.isoformat()}{a.slot}".encode()).hexdigest()[:6]

    d = None
    for attempt in range(4):
        cand = normalize(ask_gemini(build_prompt(cat, a.topic, avoid, tops, seed + str(attempt))))
        if isinstance(cand, dict) and any(isinstance(x, dict) and not str(x.get("line") or "").strip() for x in cand.get("scenes", [])):
            try:  # lighter models drop the narration on some scenes: ask once to fill it in
                print("[repair] scenes without 'line' - asking the model to add them", file=sys.stderr)
                cand = normalize(ask_gemini(REPAIR + json.dumps(cand, ensure_ascii=False), temperature=0.3))
            except SystemExit as e:
                print(f"[repair] failed: {e}", file=sys.stderr)
        try:
            validate(cand)
        except (AssertionError, KeyError, ValueError, TypeError) as e:
            keys = [sorted(x) if isinstance(x, dict) else type(x).__name__ for x in cand.get("scenes", [])[:2]] if isinstance(cand, dict) else type(cand).__name__
            print(f"[validate] {type(e).__name__}: {e} - scene keys {keys} - retrying", file=sys.stderr); continue
        t = cand.get("youtube", {}).get("title", cand.get("topic", ""))
        if not a.topic and any(similar(t, x) for x in avoid):
            print(f"[dedup] '{t}' too close to a published Short - retrying", file=sys.stderr)
            avoid.append(t); continue
        d = cand; break
    if d is None:
        raise SystemExit("no valid script after 4 tries")

    try:  # second pass: fact-check (keeps the first draft if the checker breaks the shape)
        fixed = normalize(ask_gemini(CHECK + json.dumps(d, ensure_ascii=False), temperature=0.2))
        validate(fixed); d = fixed
        print(f"[factcheck] {d.get('factcheck', 'ok')}", file=sys.stderr)
    except (AssertionError, KeyError, ValueError, TypeError, SystemExit) as e:
        print(f"[factcheck] skipped ({e}) - keeping the draft", file=sys.stderr)

    seo(d, cat)
    slug = re.sub(r"[^a-z0-9-]+", "-", d.get("slug", "science-short").lower()).strip("-")[:50]
    d["slug"] = f"{today:%Y-%m-%d}-{slug}"
    d["brand"] = CH["name"].upper()
    if a.dry:
        print(json.dumps(d, indent=1, ensure_ascii=False)); return
    out = CH["scripts"] / f"{d['slug']}.json"
    out.parent.mkdir(exist_ok=True)
    if out.exists() or (CH["dir"] / "results" / f"{d['slug']}.json").exists():
        d["slug"] += "-" + seed[:4]; out = CH["scripts"] / f"{d['slug']}.json"
    out.write_text(json.dumps(d, indent=1, ensure_ascii=False), encoding="utf-8")
    print(out)


if __name__ == "__main__":
    main()
