#!/usr/bin/env python3
"""Duplicate-topic guard for How Things Run Shorts (added 2026-12-19 fix, 2026-12-23).
Usage: python3 kit/topic_check.py "<candidate title or topic>" [more keywords...]
Compares the candidate with EVERY Short (_published.md), long video (long/_published.md) and stats title
ever published on the channel. Prints the closest matches and exits 1 with DUPLICATE if the same subject
was already covered; prints TOPIC OK otherwise. YouTube barely shows repeated topics (2026-12-20 "What If a
Black Widow Bit You?" repeat got 27 views vs 1,208 the first time)."""
import json, re, sys, difflib, pathlib
root = pathlib.Path(__file__).resolve().parent.parent
STOP = set("what if happens happen you your a an the to in on of at by for and or is are was were can could would do does did why how into from with without get got be it its this that s t don dont really real truth secret surprising science shorts".split())
def words(t):
    t = re.sub(r"#\w+", " ", t.lower()).replace("'", "")
    w = [x.rstrip("s") if len(x) > 4 else x for x in re.findall(r"[a-z0-9]+", t)]
    return [x for x in w if x not in STOP and len(x) > 2]
past = []
for f in ("_published.md", "long/_published.md"):
    p = root / f
    if p.exists():
        for line in p.read_text().splitlines():
            parts = [x.strip() for x in line.lstrip("- ").split("|")]
            if len(parts) >= 4: past.append((parts[0], f, parts[1] + " " + parts[3]))
s = root / "stats/latest.json"
if s.exists():
    for v in json.load(open(s)).get("videos", []):
        past.append(((v.get("published") or "")[:10], "stats", v.get("title", "")))
cand = " ".join(sys.argv[1:])
cw = set(words(cand))
if not cw: print("usage: topic_check.py \"<title/topic>\""); sys.exit(2)
hits = []
for date, src, text in past:
    pw = set(words(text))
    if not pw: continue
    core = cw & pw
    jac = len(core) / len(cw | pw)
    cover = len(core) / len(cw)
    seq = difflib.SequenceMatcher(None, " ".join(sorted(cw)), " ".join(sorted(pw))).ratio()
    score = max(jac, cover * 0.9, seq * 0.8)
    hits.append((score, date, src, text[:110], sorted(core)))
hits.sort(reverse=True)
for h in hits[:6]: print(f"{h[0]:.2f} {h[1]} [{h[2]}] {h[3]}  shared={h[4]}")
top = hits[0] if hits else (0,)
if top[0] >= 0.6:
    print("DUPLICATE: this subject was already published. Pick a clearly different subject (not just a new angle on the same animal/place/body part/situation)."); sys.exit(1)
print("TOPIC OK"); sys.exit(0)
