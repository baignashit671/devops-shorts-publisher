"""Update the title / description / tags of already-published Shorts (SEO refresh).
  python scripts/update_metadata.py seo/updates.json [--dry-run]
seo/updates.json = [{"id": "<videoId>", "title": "...", "description": "...", "tags": [...], "category_id": "27"}, ...]
Only the fields given are changed; everything else in the video's snippet is kept.
Env: YT_CLIENT_ID, YT_CLIENT_SECRET, YT_REFRESH_TOKEN, EXPECTED_CHANNEL_ID (guard).
Needs a token with the youtube or youtube.force-ssl scope (videos.update); an upload-only token gets a 403.
"""
import json, os, sys
from google.oauth2.credentials import Credentials
from googleapiclient.discovery import build
from googleapiclient.errors import HttpError

path, dry = sys.argv[1], '--dry-run' in sys.argv
updates = json.load(open(path))
creds = Credentials(None, refresh_token=os.environ['YT_REFRESH_TOKEN'], token_uri='https://oauth2.googleapis.com/token',
                    client_id=os.environ['YT_CLIENT_ID'], client_secret=os.environ['YT_CLIENT_SECRET'])
yt = build('youtube', 'v3', credentials=creds, cache_discovery=False)
want = os.environ.get('EXPECTED_CHANNEL_ID')

ok, failed = 0, []
for u in updates:
    vid = u['id']
    try:
        items = yt.videos().list(part='snippet', id=vid).execute().get('items', [])
        if not items: failed.append((vid, 'not found')); print(f'{vid}: NOT FOUND'); continue
        sn = items[0]['snippet']
        if want and sn.get('channelId') != want:
            failed.append((vid, f"other channel {sn.get('channelId')}")); print(f'{vid}: SKIPPED, belongs to {sn.get("channelId")}'); continue
        new = {'title': u.get('title', sn['title'])[:100], 'description': u.get('description', sn.get('description', ''))[:5000],
               'tags': u.get('tags', sn.get('tags', [])), 'categoryId': str(u.get('category_id', sn.get('categoryId', '27'))),
               'defaultLanguage': u.get('language', sn.get('defaultLanguage', 'en')),
               'defaultAudioLanguage': u.get('language', sn.get('defaultAudioLanguage', 'en'))}
        if len(','.join(new['tags'])) > 480: sys.exit(f'{vid}: tags too long')
        print(f"{vid}: '{sn['title']}' -> '{new['title']}' ({len(new['tags'])} tags)")
        if dry: continue
        yt.videos().update(part='snippet', body={'id': vid, 'snippet': new}).execute()
        ok += 1
    except HttpError as e:
        failed.append((vid, f'HTTP {e.resp.status}: {e.reason}')); print(f'{vid}: FAILED HTTP {e.resp.status} {e.reason}')

print(f'updated {ok}/{len(updates)}' + (' (dry run)' if dry else ''))
if failed:
    print('failed:', failed); sys.exit(1)
