"""US-audience SEO guard for a Short's metadata.json, run by the publish workflow BEFORE the upload.
  python scripts/seo_check.py <dir with metadata.json>
It never blocks an upload: it fixes what is safe to fix in place and prints warnings for the rest.
Rules (same as the science runs' SEO rules):
- title: ends with " #shorts", <= 100 chars (warn if > 60), Title Case untouched, no angle brackets
- description: no angle brackets (the API rejects them), <= 5000 chars, a subscribe line, and ONE hashtag line
  at the end: #shorts first, then the run's topic hashtags, 3-5 in total (YouTube shows the first 3 above the title,
  and ignores ALL hashtags when there are more than 15)
- tags: lowercase, de-duplicated, no '<>', <= 15 and <= 480 chars in total; the main keyword first
- category 28 (Science & Technology) unless the metadata sets one; language en-US; playlist key (space / body /
  survival / nature / engineering) filled in from the topic if missing
"""
import json, os, re, sys

d = sys.argv[1]
p = os.path.join(d, 'metadata.json')
m = json.load(open(p, encoding='utf-8'))
warn = []

# ---- title
t = re.sub(r'[<>]', '', m.get('title', '')).strip()
t = re.sub(r'\s*#shorts\b', '', t, flags=re.I).strip()
if len(t) > 91:
    t = t[:91].rsplit(' ', 1)[0].rstrip(' ,:-')
m['title'] = t + ' #shorts'
if len(m['title']) > 60:
    warn.append(f"title is {len(m['title'])} chars (Shorts feed cuts at ~60)")
kw = (m.get('keyword') or '').lower().strip()
if kw and not any(w in ' '.join(t.lower().split()[:6]) for w in kw.split()[:2]):
    warn.append(f"main keyword '{kw}' is not in the first words of the title")

# ---- description + hashtags
desc = re.sub(r'[<>]', '', m.get('description', '')).strip()
tags_found = re.findall(r'#(\w+)', desc)
body = '\n'.join(l for l in desc.splitlines() if not re.fullmatch(r'\s*(#\w+\s*)+', l)).strip()
body = re.sub(r'\n{3,}', '\n\n', body)
if 'subscribe' not in body.lower():
    body += '\n\nSubscribe for a new one every day.'
hs = ['shorts']
for h in tags_found:
    h = h.lower()
    if h not in hs:
        hs.append(h)
if len(hs) < 3:
    hs += [h for h in ['science', 'whatif'] if h not in hs]
hs = hs[:5]
m['description'] = (body + '\n\n' + ' '.join('#' + h for h in hs))[:5000]

# ---- tags
tags = []
for x in ([kw] if kw else []) + list(m.get('tags', [])):
    x = re.sub(r'[<>#]', '', str(x)).strip().lower()
    if x and x not in tags:
        tags.append(x)
while tags and (len(tags) > 15 or len(','.join(tags)) > 480):
    tags.pop()
if len(tags) < 8:
    warn.append(f'only {len(tags)} tags')
m['tags'] = tags

# ---- category, language, playlist
m.setdefault('category_id', '28')
if m.get('language', 'en') in ('en', '', None):
    m['language'] = 'en-US'
if m.get('style') != 'interview' and m.get('series') != 'tech' and not m.get('playlist'):
    sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
    from playlists import classify
    m['playlist'] = classify(' '.join([m.get('topic', ''), m['title'], ' '.join(tags)]))

json.dump(m, open(p, 'w', encoding='utf-8'), indent=1, ensure_ascii=False)
print('SEO OK:', m['title'], '|', len(tags), 'tags |', ' '.join('#' + h for h in hs), '| playlist:', m.get('playlist', '-'))
for w in warn:
    print('::warning::SEO ' + w)
