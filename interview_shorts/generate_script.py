#!/usr/bin/env python3
"""
Picks the next topic from topics.txt and asks Gemini (free tier) to write the scene JSON.
Writes scripts/qNNN_<slug>.json and prints its path. Keeps progress in state/done.txt.

env: GEMINI_API_KEY (required), GEMINI_MODELS (optional, comma list)
"""
import json, os, re, sys, time, urllib.error, urllib.request
from pathlib import Path

HERE = Path(__file__).resolve().parent
API = "https://generativelanguage.googleapis.com/v1beta"
PREFERRED = [m for m in os.environ.get("GEMINI_MODELS", "").split(",") if m.strip()]


def list_models(key):
    """Ask the API which models this key can use (model names get retired, so never hard-code them)."""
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
        tier = 2 if "flash" in n and "lite" not in n else 1 if "flash" in n else 0  # flash > flash-lite > pro (free quota)
        return (tier, ver, "preview" not in n, "latest" in n)
    return sorted(names, key=rank, reverse=True)
ICONS = "branch merge box bug check x alert clock shield cloud terminal rocket layers gear lock user chart bolt key db eye question info bulb"

SCHEMA_HINT = r"""
Return ONLY JSON with this exact shape (no markdown):
{
 "slug": "short_snake_case",
 "tag": "<AREA> · INTERVIEW Q<N>",            // AREA like K8S, DOCKER, AWS, TERRAFORM, CI/CD, LINUX, GIT
 "title": "<first part of hook, 2-4 words>",
 "title_highlight": "<punchy key term + ?, max 18 chars>",
 "steps": ["Problem","Debug","Fix"],          // 3 short step names that fit the story
 "scenes": [
  {"type":"question","speaker":"interviewer","step":0,
   "line":"<spoken, 14-22 words, realistic production scenario>",
   "label":"Interview question","text":"<on-screen version, max 16 words>","highlight":["<1-2 exact words from text>"],
   "concept":{"kicker":"CONCEPT · MOST-ASKED","title":"<2-3 words>","meta":"<tiny context like ns: payments>","chart_label":"<METRIC / TIME>","trend":"up|down|flat"}},
  {"type":"grid","speaker":"candidate","step":1,
   "line":"<spoken, 18-28 words, names the 4 options in order>","label":"<2-3 words>","label_icon":"<icon>",
   "items":[{"icon":"<icon>","tone":"good|bad|warn|info|neutral","title":"<max 16 chars>","sub":"<max 22 chars>","cue":"<one word from line said when this item is mentioned>"} x4 ]},
  {"type":"code","speaker":"candidate","step":1,
   "line":"<spoken, 18-28 words, explains the commands in plain words; never read flags symbol by symbol>",
   "window":"bash — prod-cluster",
   "lines":["$ <real command>","  <realistic output>","! <the error line>","$ <second command>","+ <good result or key output>"],
   "note":"<one-line insight, max 9 words>","note_highlight":["<word>"],"cues":["<word from line>"]},
  {"type":"answer","speaker":"candidate","step":2,
   "line":"<spoken, 20-30 words, the fix and prevention>","label":"Strong answer",
   "title":"<max 6 words>","highlight":["<1 word>"],
   "points":["<max 48 chars>","<max 48 chars>","<max 48 chars>"],"cues":["<word>","<word>","<word>"]},
  {"type":"cta","speaker":"interviewer","step":2,
   "line":"<spoken, 14-20 words: challenge question + 'comment your answer, and follow for a new DevOps interview question every day.'>",
   "title":"<challenge question, max 7 words>","highlight":["<word>"],"text":"Comment your answer below","button":"SUBSCRIBE",
   "next":"Q<N+1> · <next topic, max 30 chars>","cues":["follow","every"]}
 ],
 "youtube":{"keyword":"<main keyword, 2-5 words, exactly how a US engineer would search it, e.g. kubernetes crashloopbackoff>",
            "secondary":["<3-5 secondary keywords>"],
            "title":"<MAX 50 chars, main keyword in the first 3-5 words, Title Case, a question or curiosity hook, no emoji, no #shorts, no 'Q<N>'>",
            "description":"<60-110 words, no hashtags, no keyword lists. Line 1: the hook question containing the main keyword. Then 2-3 plain sentences answering it (the steps + the fix) using 2-3 secondary keywords naturally. Last line: 'Subscribe for a new DevOps interview question every day.'>",
            "hashtags":["<2 specific topic hashtags without #, e.g. kubernetes, k8s>"],
            "tags":["<12-15 tags: main keyword exactly, secondary keywords, 3-4 long-tail US search phrases like 'how to fix crashloopbackoff', tool names, plus 'devops interview questions'>"]}
}
SEO: the interviewer's first spoken line must contain the main keyword (YouTube reads speech and captions).
Rules: technically correct, production-realistic, American English and US references, no emojis anywhere,
icons only from: """ + ICONS + """. Cue words must appear verbatim in that scene's line.
Total spoken words across all lines: 95-120 (about 40-45 seconds).
"""


def ask_gemini(prompt: str) -> dict:
    key = os.environ["GEMINI_API_KEY"]
    models = PREFERRED + [m for m in list_models(key) if m not in PREFERRED]
    if not models:
        models = ["gemini-flash-latest", "gemini-2.5-flash"]
    print(f"[gemini] candidates: {models[:5]}", file=sys.stderr)
    body = json.dumps({"contents": [{"parts": [{"text": prompt}]}],
                       "generationConfig": {"temperature": 0.7, "responseMimeType": "application/json"}}).encode()
    last = None
    # busy (503/429) -> move to the next model right away; two rounds over the list before giving up
    plan = [(m, 0) for m in models[:6]] + [("__pause__", 0)] + [(m, 1) for m in models[:6]]
    for m, attempt in plan:
        if m == "__pause__":
            time.sleep(45); continue
        url = f"{API}/models/{m.strip()}:generateContent?key={key}"
        for _ in range(1):
            try:
                req = urllib.request.Request(url, data=body, headers={"Content-Type": "application/json"})
                with urllib.request.urlopen(req, timeout=90) as r:
                    out = json.loads(r.read())
                txt = out["candidates"][0]["content"]["parts"][0]["text"]
                txt = re.sub(r"^```(?:json)?|```$", "", txt.strip(), flags=re.M).strip()
                return json.loads(txt)
            except urllib.error.HTTPError as e:
                detail = e.read()[:300].decode("utf-8", "replace")
                last = f"{e.code} {detail}"; print(f"[gemini] {m} attempt {attempt+1}: {last}", file=sys.stderr)
                time.sleep(2)
            except Exception as e:
                last = e; print(f"[gemini] {m} attempt {attempt+1}: {e}", file=sys.stderr); time.sleep(3)
    raise SystemExit(f"Gemini failed: {last}")


def validate(d: dict):
    assert [s["type"] for s in d["scenes"]] == ["question", "grid", "code", "answer", "cta"], "scene order"
    for s in d["scenes"]:
        assert s["speaker"] in ("interviewer", "candidate") and s["line"].strip()
        low = s["line"].lower()
        for c in (s.get("cues") or [it.get("cue") for it in s.get("items", [])]):
            if c and c.lower() not in low:
                print(f"[warn] cue '{c}' not in line; will auto-space", file=sys.stderr)
    assert len(d["scenes"][1]["items"]) == 4
    words = sum(len(s["line"].split()) for s in d["scenes"])
    assert 70 <= words <= 150, f"script length {words} words"


EMOJI = re.compile("[\U0001F000-\U0001FAFF\u2600-\u27BF\uFE0F]")
BASE_TAGS = ["devops interview questions", "devops interview questions and answers", "sre interview questions", "devops"]


def seo_finalize(d: dict):
    """Enforce the channel's US SEO rules on whatever the model wrote."""
    yt = d.setdefault("youtube", {})
    title = EMOJI.sub("", yt.get("title") or f"{d['title']} {d.get('title_highlight','')}")
    title = re.sub(r"#\w+|\bQ\d+\b|\|", "", title); title = re.sub(r"\s+", " ", title).strip(" -:")
    if len(title) > 50:
        title = title[:50].rsplit(" ", 1)[0].rstrip(" ,:-")
    yt["title"] = title + " #shorts"
    desc = EMOJI.sub("", yt.get("description", "")).strip()
    desc = re.sub(r"(?m)^\s*#.*$", "", desc).strip()
    if "subscribe" not in desc.lower():
        desc += "\nSubscribe for a new DevOps interview question every day."
    tags_h = [re.sub(r"[^a-z0-9]", "", h.lower()) for h in yt.get("hashtags", [])][:2]
    hashtags = ["shorts"] + [h for h in tags_h if h] + ["devopsinterview", "devops"]
    seen = []; [seen.append(h) for h in hashtags if h not in seen]
    yt["description"] = desc + "\n\n" + " ".join("#" + h for h in seen[:5])
    tags = [yt.get("keyword", "")] + yt.get("secondary", []) + yt.get("tags", []) + BASE_TAGS
    out, total = [], 0
    for t in tags:
        t = EMOJI.sub("", str(t)).strip().lower().lstrip("#")
        if t and t not in out and total + len(t) < 450 and len(out) < 15:
            out.append(t); total += len(t) + 1
    yt["tags"] = out


def main():
    topics = [t.strip() for t in (HERE / "topics.txt").read_text(encoding="utf-8").splitlines() if t.strip() and not t.startswith("#")]
    state = HERE / "state" / "done.txt"; state.parent.mkdir(exist_ok=True)
    done = state.read_text().splitlines() if state.exists() else []
    # question number continues after the hand-written samples already published
    n = len(done) + int(os.environ.get("Q_OFFSET", "2"))
    todo = [t for t in topics if t not in done]
    if not todo:
        raise SystemExit("All topics used — add more lines to topics.txt")
    topic = todo[0]
    nxt = todo[1] if len(todo) > 1 else "another real-world DevOps scenario"
    prompt = (f"You write 45-second YouTube Shorts for the DevOps Genius Zone channel (US DevOps engineers). "
              f"Goal: maximum retention and shares. Make it feel current for {time.strftime('%B %Y')}: use today's tools and versions "
              f"(e.g. Kubernetes 1.3x, OpenTofu, Argo CD, OpenTelemetry, AI agents) where relevant, never outdated advice. "
              f"VIRAL RULES: the first spoken line must open with a high-stakes production moment (money lost, pager at 3 AM, prod down, "
              f"'most candidates get this wrong') in under 3 seconds; title_highlight is the curiosity gap; the code scene shows the "
              f"exact command or config a senior engineer would run; the CTA is a challenge that invites comments. "
              f"Format: a mock job interview. Interviewer asks, candidate answers like a senior engineer. "
              f"This is question number {n}. Topic: {topic}. Next episode teaser topic: {nxt}.\n" + SCHEMA_HINT)
    for attempt in range(3):
        d = ask_gemini(prompt)
        try:
            validate(d); break
        except AssertionError as e:
            print(f"[validate] {e} — retrying", file=sys.stderr)
    else:
        raise SystemExit("Gemini output failed validation 3 times")
    d["handle"] = "@devopsgeniuszone"
    seo_finalize(d)
    if "--dry" in sys.argv:  # smoke test: show the script, don't save anything
        print(json.dumps(d, indent=2, ensure_ascii=False)[:3000]); print(f"[dry] OK — topic: {topic}"); return
    slug = re.sub(r"[^a-z0-9_]+", "_", d.get("slug", "short").lower()).strip("_")[:40]
    d["slug"] = f"q{n:03d}_{slug}"
    out = HERE / "scripts" / f"{d['slug']}.json"
    out.write_text(json.dumps(d, indent=2, ensure_ascii=False), encoding="utf-8")
    with open(state, "a", encoding="utf-8") as f:
        f.write(topic + "\n")
    print(out)


if __name__ == "__main__":
    main()
