"""Post the Short as an Instagram Reel. Used by .github/workflows/publish-short.yml after the YouTube upload.
  python scripts/upload_instagram.py <dir with *.mp4 and metadata.json>

Works with an Instagram professional (Creator/Business) account through "Instagram API with Instagram Login"
(graph.instagram.com): no Facebook Page needed. Resumable upload, so no public video URL is needed either.
(A Facebook-Login Page token, which doesn't start with "IG", is also accepted: then graph.facebook.com is used.)

Env:
  IG_ACCESS_TOKEN       long-lived Instagram user token (starts with "IG", valid 60 days, refreshed on every run)
  IG_USER_ID            optional: the Instagram account id (read from the token when missing)
  EXPECTED_IG_USERNAME  optional guard: refuse to post to any other account
  GH_SECRETS_PAT        optional: a fine-grained GitHub token with "Secrets: read and write" on this repo; when set,
                        a refreshed token that differs from the stored one is saved back to the IG_ACCESS_TOKEN secret
  GITHUB_REPOSITORY     set by Actions
Writes ig_url=<permalink> and ig_token_days=<days left> to $GITHUB_OUTPUT. Exits 0 without posting when no token is set.
"""
import base64, glob, json, os, re, sys, time
import urllib.parse, urllib.request, urllib.error

V = os.environ.get('GRAPH_VERSION', 'v21.0')
tok = os.environ.get('IG_ACCESS_TOKEN', '').strip()
if not tok:
    print('Instagram not set up (no IG_ACCESS_TOKEN secret): skipping the Reel.'); sys.exit(0)
IG_LOGIN = tok.startswith('IG')
G = f'https://graph.instagram.com/{V}' if IG_LOGIN else f'https://graph.facebook.com/{V}'
out = os.environ.get('GITHUB_OUTPUT')


def emit(k, v):
    if out:
        with open(out, 'a') as f: f.write(f'{k}={v}\n')


def call(method, url, params=None, data=None, headers=None, fatal=True):
    params = dict(params or {})
    if data is None: params.setdefault('access_token', tok)
    if method == 'GET':
        req = urllib.request.Request(url + '?' + urllib.parse.urlencode(params))
    elif data is not None:   # raw upload: auth goes in the header
        req = urllib.request.Request(url, data=data, method='POST', headers=headers or {})
    else:
        req = urllib.request.Request(url, data=urllib.parse.urlencode(params).encode(), method='POST')
    try:
        with urllib.request.urlopen(req, timeout=300) as r: return json.loads(r.read() or b'{}')
    except urllib.error.HTTPError as e:
        body = e.read().decode(errors='replace').replace(tok, '***')
        msg = f'Instagram API error {e.code} on {url.split("?")[0]}: {body}'
        if fatal: sys.exit(msg)
        print(msg); return None


# ── keep the 60-day token alive: refresh it on every run (allowed once it is 24 h old)
if IG_LOGIN:
    r = call('GET', 'https://graph.instagram.com/refresh_access_token', {'grant_type': 'ig_refresh_token'}, fatal=False)
    if r and r.get('access_token'):
        days = int(r.get('expires_in', 0)) // 86400
        print(f'token refreshed: valid for {days} more days'); emit('ig_token_days', days)
        new = r['access_token']
        if new != tok:
            pat, repo = os.environ.get('GH_SECRETS_PAT', '').strip(), os.environ.get('GITHUB_REPOSITORY', '')
            if pat and repo:
                try:
                    from nacl import encoding, public
                    gh = lambda u, d=None, m='GET': json.loads(urllib.request.urlopen(urllib.request.Request(
                        f'https://api.github.com/repos/{repo}/actions/secrets/{u}', data=json.dumps(d).encode() if d else None, method=m,
                        headers={'Authorization': f'Bearer {pat}', 'Accept': 'application/vnd.github+json'})).read() or b'{}')
                    k = gh('public-key')
                    box = public.SealedBox(public.PublicKey(k['key'].encode(), encoding.Base64Encoder()))
                    gh('IG_ACCESS_TOKEN', {'encrypted_value': base64.b64encode(box.encrypt(new.encode())).decode(), 'key_id': k['key_id']}, 'PUT')
                    print('refreshed token saved to the IG_ACCESS_TOKEN secret')
                except Exception as e:
                    print('could not save the refreshed token:', type(e).__name__, e)
            else:
                print('WARNING: the refreshed token differs from the stored one and GH_SECRETS_PAT is not set; '
                      'update the IG_ACCESS_TOKEN secret before it expires')
            tok = new

# ── which account?
if IG_LOGIN:
    me = call('GET', f'{G}/me', {'fields': 'user_id,username'})
    uid = os.environ.get('IG_USER_ID', '').strip() or str(me.get('user_id') or me.get('id'))
    uname = me.get('username', '')
else:
    uid = os.environ.get('IG_USER_ID', '').strip()
    if not uid: sys.exit('IG_USER_ID is required with a Facebook-Login (Page) token')
    uname = call('GET', f'{G}/{uid}', {'fields': 'username'}).get('username', '')
print('instagram account:', uname, uid)
want = os.environ.get('EXPECTED_IG_USERNAME', '').strip().lstrip('@').lower()
if want and uname.lower() != want:
    sys.exit(f'Refusing to post: token is for @{uname}, expected @{want}')

d = sys.argv[1]
meta = json.load(open(os.path.join(d, 'metadata.json')))
video = glob.glob(os.path.join(d, '*.mp4'))[0]

# Caption: title (without #shorts) + description, YouTube-only wording swapped for Instagram; max 2,200 chars
title = re.sub(r'\s*#shorts\b', '', meta['title'], flags=re.I).strip()
desc = re.sub(r'#shorts\b', '#reels', meta.get('description', ''), flags=re.I)
desc = desc.replace('Subscribe for a new one every day.', 'Follow for a new one every day.')
caption = f'{title}\n\n{desc}'.strip()[:2200]

# 1 · create a resumable Reels container
c = call('POST', f'{G}/{uid}/media', {'media_type': 'REELS', 'upload_type': 'resumable', 'caption': caption, 'share_to_feed': 'true'})
cid = c['id']; uri = c.get('uri') or f'https://rupload.facebook.com/ig-api-upload/{V}/{cid}'
print('container:', cid)
# 2 · upload the file bytes
with open(video, 'rb') as f: data = f.read()
up = call('POST', uri, data=data, headers={'Authorization': f'OAuth {tok}', 'offset': '0', 'file_size': str(len(data)), 'Content-Type': 'application/octet-stream'})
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
mid = call('POST', f'{G}/{uid}/media_publish', {'creation_id': cid})['id']
link = (call('GET', f'{G}/{mid}', {'fields': 'permalink'}, fatal=False) or {}).get('permalink') or f'https://www.instagram.com/{uname}/'
print('Reel published:', link)
emit('ig_url', link)
