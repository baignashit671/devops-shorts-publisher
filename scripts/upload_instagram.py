"""Post the Short as an Instagram Reel (Instagram Graph API, Facebook Login, resumable upload: no public video URL needed).
Used by .github/workflows/publish-short.yml after the YouTube upload.
  python scripts/upload_instagram.py <dir with *.mp4 and metadata.json>
Env: IG_USER_ID (the Instagram professional account id), IG_ACCESS_TOKEN (a Page token made from a long-lived user token;
it does not expire), EXPECTED_IG_USERNAME (optional guard), GRAPH_VERSION (optional, default v21.0).
Writes ig_url=<permalink> to $GITHUB_OUTPUT. Exits 0 without posting when the secrets are not set yet.
"""
import glob, json, os, re, sys, time
import urllib.parse, urllib.request, urllib.error

V = os.environ.get('GRAPH_VERSION', 'v21.0')
G = f'https://graph.facebook.com/{V}'
uid, tok = os.environ.get('IG_USER_ID', '').strip(), os.environ.get('IG_ACCESS_TOKEN', '').strip()
if not uid or not tok:
    print('Instagram secrets not set (IG_USER_ID / IG_ACCESS_TOKEN): skipping the Reel.'); sys.exit(0)

d = sys.argv[1]
meta = json.load(open(os.path.join(d, 'metadata.json')))
video = glob.glob(os.path.join(d, '*.mp4'))[0]
size = os.path.getsize(video)


def call(method, url, params=None, data=None, headers=None):
    params = dict(params or {}); params['access_token'] = tok
    if method == 'GET':
        req = urllib.request.Request(url + '?' + urllib.parse.urlencode(params))
    else:
        req = urllib.request.Request(url, data=data if data is not None else urllib.parse.urlencode(params).encode(), method='POST', headers=headers or {})
        if data is not None: req.full_url = url  # raw upload: auth goes in the header
    try:
        with urllib.request.urlopen(req, timeout=300) as r: return json.loads(r.read() or b'{}')
    except urllib.error.HTTPError as e:
        body = e.read().decode(errors='replace').replace(tok, '***')
        sys.exit(f'Instagram API error {e.code} on {url.split("?")[0]}: {body}')


# Guard: the token must belong to the expected account
acct = call('GET', f'{G}/{uid}', {'fields': 'id,username'})
print('instagram account:', acct.get('username'), acct.get('id'))
want = os.environ.get('EXPECTED_IG_USERNAME', '').strip().lstrip('@').lower()
if want and (acct.get('username') or '').lower() != want:
    sys.exit(f"Refusing to post: token is for @{acct.get('username')}, expected @{want}")

# Caption: title (without #shorts) + description, YouTube-only wording swapped for Instagram; max 2,200 chars
title = re.sub(r'\s*#shorts\b', '', meta['title'], flags=re.I).strip()
desc = meta.get('description', '').replace('#shorts', '#reels').replace('#Shorts', '#reels')
desc = desc.replace('Subscribe for a new one every day.', 'Follow for a new one every day.')
caption = f'{title}\n\n{desc}'.strip()[:2200]

# 1 · create a resumable Reels container
c = call('POST', f'{G}/{uid}/media', {'media_type': 'REELS', 'upload_type': 'resumable', 'caption': caption, 'share_to_feed': 'true'})
cid, uri = c['id'], c.get('uri') or f'https://rupload.facebook.com/ig-api-upload/{V}/{c["id"]}'
print('container:', cid)
# 2 · upload the file bytes
with open(video, 'rb') as f: data = f.read()
up = call('POST', uri, data=data, headers={'Authorization': f'OAuth {tok}', 'offset': '0', 'file_size': str(size), 'Content-Type': 'application/octet-stream'})
print('upload:', up)
# 3 · wait for Instagram to process it
for i in range(60):
    s = call('GET', f'{G}/{cid}', {'fields': 'status_code,status'})
    print('status:', s.get('status_code'), s.get('status', ''))
    if s.get('status_code') == 'FINISHED': break
    if s.get('status_code') in ('ERROR', 'EXPIRED'): sys.exit(f'Instagram processing failed: {s}')
    time.sleep(10)
else:
    sys.exit('Instagram processing timed out (10 min)')
# 4 · publish + get the link
pub = call('POST', f'{G}/{uid}/media_publish', {'creation_id': cid})
mid = pub['id']
link = call('GET', f'{G}/{mid}', {'fields': 'permalink'}).get('permalink') or f'https://www.instagram.com/{acct.get("username", "")}/'
print('Reel published:', link)
if os.environ.get('GITHUB_OUTPUT'):
    with open(os.environ['GITHUB_OUTPUT'], 'a') as f: f.write(f'ig_url={link}\n')
