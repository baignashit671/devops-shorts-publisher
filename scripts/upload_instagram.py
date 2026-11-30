"""Post the release's MP4 to Instagram as a Reel. Used by .github/workflows/publish-short.yml.
  python scripts/upload_instagram.py <dir with *.mp4 and metadata.json>
Env: IG_ACCESS_TOKEN (system-user token from the DGZ Publisher app, Unified login),
     IG_USER_ID (Instagram professional account id), IG_USERNAME (guard: refuse if the token is for another account),
     IG_DRY_RUN=1 to upload and process the video but stop before publishing (nothing appears on Instagram).
metadata.json: uses "instagram_caption" if present, else title + description + hashtags from "tags".
Set "instagram": false in metadata.json to skip Instagram for that video. Only "privacy": "public" videos are posted.
Writes ig_url=<permalink> to $GITHUB_OUTPUT. The token is never printed.
"""
import glob, json, os, re, sys, time, urllib.error, urllib.parse, urllib.request

GRAPH = 'https://graph.facebook.com/v23.0'
TOKEN = os.environ['IG_ACCESS_TOKEN']
IG_USER = os.environ['IG_USER_ID']
DRY = os.environ.get('IG_DRY_RUN') == '1'


def out(key, val):
    with open(os.environ.get('GITHUB_OUTPUT', '/dev/null'), 'a') as f:
        f.write(f'{key}={val}\n')


def call(method, url, params=None, data=None, headers=None, timeout=60):
    """Graph API call; returns parsed JSON or exits with Meta's error message (token scrubbed)."""
    params = dict(params or {})
    if data is None:
        params['access_token'] = TOKEN
    q = ('?' + urllib.parse.urlencode(params)) if params else ''
    req = urllib.request.Request(url + q, data=data, method=method, headers=headers or {})
    for attempt in range(4):
        try:
            with urllib.request.urlopen(req, timeout=timeout) as r:
                return json.load(r)
        except urllib.error.HTTPError as e:
            body = e.read().decode('utf-8', 'replace').replace(TOKEN, '***')
            if e.code >= 500 and attempt < 3:
                time.sleep(2 ** (attempt + 1)); continue
            sys.exit(f'Instagram API error {e.code} on {url.split("?")[0].replace(TOKEN, "***")}: {body}')
        except urllib.error.URLError as e:
            if attempt < 3:
                time.sleep(2 ** (attempt + 1)); continue
            sys.exit(f'Network error: {e}')


IG_MAX_HASHTAGS = 5  # Instagram's hard limit since Dec 2025; more makes the API reject the caption


def limit_hashtags(text, n=IG_MAX_HASHTAGS):
    """Keep the first n distinct hashtags, drop the rest (and tidy the spaces they leave)."""
    seen = []
    def keep(m):
        h = m.group(0).lower()
        if h in seen: return ''
        if len(seen) >= n: return ''
        seen.append(h); return m.group(0)
    text = re.sub(r'#\w+', keep, text)
    return re.sub(r'[ \t]{2,}', ' ', re.sub(r'[ \t]+\n', '\n', text)).strip()


def caption_for(meta):
    if meta.get('instagram_caption'):
        return limit_hashtags(meta['instagram_caption'])[:2200]
    tags = []
    for t in meta.get('tags', []):
        h = re.sub(r'[^0-9A-Za-z_]', '', str(t).replace(' ', ''))
        if h and h.lower() not in (x.lower() for x in tags):
            tags.append(h)
    hashtags = ' '.join('#' + h for h in tags[:IG_MAX_HASHTAGS])
    # Links aren't clickable on IG: drop them, and drop a label left dangling ("More:", "Watch here ->").
    desc = re.sub(r'https?://\S+', '', meta.get('description', ''))
    desc = '\n'.join(re.sub(r'\s*[^.!?\n]{0,30}(:|->|→|–|-)\s*$', '', l.rstrip()) for l in desc.splitlines())
    # YouTube-only bits: #shorts, "Subscribe" (on Instagram it's "Follow").
    yt_only = lambda s: '\n'.join(l.strip() for l in re.sub(r'#shorts\b', '', s, flags=re.I).splitlines()).replace('  ', ' ')
    desc = yt_only(desc).replace('Subscribe', 'Follow').replace('subscribe', 'follow')
    desc = re.sub(r'\n{3,}', '\n\n', desc).strip()
    if re.search(r'#\w', desc):  # description already carries hashtags: don't add a second set
        hashtags = ''
    parts = [yt_only(meta['title']).strip(), desc, hashtags]
    return limit_hashtags('\n\n'.join(p for p in parts if p))[:2200]


d = sys.argv[1]
meta = json.load(open(os.path.join(d, 'metadata.json')))
if meta.get('instagram') is False:
    print('metadata says instagram: false, skipping'); sys.exit(0)
if meta.get('privacy', 'public') != 'public' and not DRY:
    print(f"privacy is {meta.get('privacy')}, Instagram has no unlisted/private Reels, skipping"); sys.exit(0)
video = glob.glob(os.path.join(d, '*.mp4'))[0]
size = os.path.getsize(video)

# Guard: the token must belong to the expected account.
me = call('GET', f'{GRAPH}/{IG_USER}', {'fields': 'id,username'})
want = os.environ.get('IG_USERNAME', '')
print('instagram account:', me.get('username'), me.get('id'))
if want and me.get('username', '').lower() != want.lower():
    sys.exit(f"Refusing to post: token is for {me.get('username')}, expected {want}")

# 1+2) Create a resumable Reel container and upload the bytes straight to Meta (the repo is private, so no public
# video_url is needed). Meta's upload host sometimes answers "ProcessingFailedError" for a good file: then start over
# with a fresh container (up to 3 tries).
with open(video, 'rb') as f:
    blob = f.read()
caption = caption_for(meta)
for attempt in range(3):
    cont = call('POST', f'{GRAPH}/{IG_USER}/media', {
        'media_type': 'REELS', 'upload_type': 'resumable', 'caption': caption, 'share_to_feed': 'true'})
    cid, upload_uri = cont['id'], cont['uri']
    print('container', cid)
    try:
        up = call('POST', upload_uri, data=blob, timeout=600, headers={
            'Authorization': f'OAuth {TOKEN}', 'offset': '0', 'file_size': str(size), 'Content-Type': 'application/octet-stream'})
        break
    except SystemExit as e:
        if 'ProcessingFailedError' in str(e) and attempt < 2:
            print(f'upload attempt {attempt + 1} failed ({e}); retrying with a new container in 30 s'); time.sleep(30); continue
        raise
print(f'uploaded {size} bytes:', up)

# 3) Wait for Instagram to process the video.
for i in range(60):  # up to ~10 minutes
    st = call('GET', f'{GRAPH}/{cid}', {'fields': 'status_code,status'})
    code = st.get('status_code')
    print('status:', code, st.get('status', ''))
    if code == 'FINISHED':
        break
    if code in ('ERROR', 'EXPIRED'):
        sys.exit(f'Instagram could not process the video: {st}')
    time.sleep(10)
else:
    sys.exit('Timed out waiting for Instagram to process the video')

if DRY:
    print('DRY RUN: upload and processing worked; not publishing (the container expires unused in 24h).')
    out('ig_url', 'dry-run'); sys.exit(0)

# 4) Publish and fetch the permalink.
pub = call('POST', f'{GRAPH}/{IG_USER}/media_publish', {'creation_id': cid})
link = call('GET', f"{GRAPH}/{pub['id']}", {'fields': 'permalink'}).get('permalink', '')
print('published', link)
out('ig_url', link)
