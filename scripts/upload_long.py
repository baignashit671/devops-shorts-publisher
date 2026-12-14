"""Upload a LONG (16:9) video to How Things Run with its custom thumbnail. Used by .github/workflows/publish-long.yml.
  python scripts/upload_long.py <dir with final.mp4, metadata.json, thumbnail.jpg>
Timing (US audience): finishing between 11 AM and 9 PM US Eastern -> public right away; otherwise it is uploaded
private and scheduled (publishAt) for 12:00 PM ET, so it never goes live in the middle of the US night.
Env: YT_CLIENT_ID, YT_CLIENT_SECRET, YT_REFRESH_TOKEN, EXPECTED_CHANNEL_ID. Writes url=, id=, live= to $GITHUB_OUTPUT.
"""
import datetime, json, os, sys, time
from zoneinfo import ZoneInfo
from google.oauth2.credentials import Credentials
from googleapiclient.discovery import build
from googleapiclient.errors import HttpError
from googleapiclient.http import MediaFileUpload

d = sys.argv[1]
meta = json.load(open(os.path.join(d, 'metadata.json')))
creds = Credentials(None, refresh_token=os.environ['YT_REFRESH_TOKEN'], token_uri='https://oauth2.googleapis.com/token',
                    client_id=os.environ['YT_CLIENT_ID'], client_secret=os.environ['YT_CLIENT_SECRET'])
yt = build('youtube', 'v3', credentials=creds, cache_discovery=False)
want = os.environ.get('EXPECTED_CHANNEL_ID')
if want:
    try:
        ids = [c['id'] for c in yt.channels().list(part='id', mine=True).execute().get('items', [])]
        if ids and want not in ids: sys.exit(f'Refusing to upload: token is for {ids}, expected {want}')
    except HttpError as e:
        print('channel check skipped (scope):', e.resp.status)

title = meta['title'].replace('#shorts', '').strip()[:100]
status = {'selfDeclaredMadeForKids': False, 'embeddable': True, 'license': 'youtube'}
want_priv = meta.get('privacy', 'public')
et = ZoneInfo('America/New_York'); now = datetime.datetime.now(et); live = 'now'
if want_priv == 'public' and not (11 <= now.hour < 21):
    day = now.date() if now.hour < 11 else now.date() + datetime.timedelta(days=1)
    at = datetime.datetime(day.year, day.month, day.day, 12, 0, tzinfo=et)
    status.update(privacyStatus='private', publishAt=at.astimezone(datetime.timezone.utc).strftime('%Y-%m-%dT%H:%M:%SZ'))
    live = at.strftime('%Y-%m-%d %I:%M %p ET')
else:
    status['privacyStatus'] = want_priv
body = {'snippet': {'title': title, 'description': meta.get('description', ''), 'tags': meta.get('tags', [])[:20],
                    'categoryId': str(meta.get('category_id', '28')), 'defaultLanguage': 'en',
                    'defaultAudioLanguage': 'en'}, 'status': status}
req = yt.videos().insert(part='snippet,status', body=body, notifySubscribers=True,
                         media_body=MediaFileUpload(os.path.join(d, 'final.mp4'), mimetype='video/mp4',
                                                    chunksize=16 * 1024 * 1024, resumable=True))
resp, tries = None, 0
while resp is None:
    try:
        st, resp = req.next_chunk()
        if st: print(f'uploaded {int(st.progress() * 100)}%')
    except HttpError as e:
        if e.resp.status in (500, 502, 503, 504) and tries < 6:
            tries += 1; time.sleep(2 ** tries); continue
        raise
vid = resp['id']; url = f'https://www.youtube.com/watch?v={vid}'
print('uploaded', url, 'live:', live)
thumb = os.path.join(d, 'thumbnail.jpg')
if os.path.exists(thumb):
    try:
        yt.thumbnails().set(videoId=vid, media_body=MediaFileUpload(thumb, mimetype='image/jpeg')).execute(); print('thumbnail set')
    except HttpError as e:
        print('THUMBNAIL FAILED (set it in Studio):', e)
with open(os.environ.get('GITHUB_OUTPUT', '/dev/null'), 'a') as f:
    f.write(f'url={url}\nid={vid}\nlive={live}\n')
