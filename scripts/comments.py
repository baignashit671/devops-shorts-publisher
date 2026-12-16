"""Read or answer YouTube comments on this channel.
  python scripts/comments.py fetch                 -> prints every top-level comment thread as JSON (between COMMENTS_JSON markers)
  python scripts/comments.py reply comments/replies.json
     replies.json = [{"parent_id": "<top-level comment id>", "text": "..."}]  (only ids that have no reply from the channel yet are answered)
Env: YT_CLIENT_ID, YT_CLIENT_SECRET, YT_REFRESH_TOKEN (scope youtube.force-ssl), EXPECTED_CHANNEL_ID (guard).
"""
import json, os, sys
from google.oauth2.credentials import Credentials
from googleapiclient.discovery import build

creds = Credentials(None, refresh_token=os.environ['YT_REFRESH_TOKEN'], token_uri='https://oauth2.googleapis.com/token',
                    client_id=os.environ['YT_CLIENT_ID'], client_secret=os.environ['YT_CLIENT_SECRET'])
yt = build('youtube', 'v3', credentials=creds, cache_discovery=False)
CH = os.environ['EXPECTED_CHANNEL_ID']
me = yt.channels().list(part='id', mine=True).execute()['items'][0]['id']
if me != CH: sys.exit(f'token belongs to {me}, expected {CH}: refusing')

def threads():
    out, tok = [], None
    while True:
        r = yt.commentThreads().list(part='snippet,replies', allThreadsRelatedToChannelId=CH, maxResults=100, pageToken=tok, textFormat='plainText').execute()
        for it in r.get('items', []):
            top = it['snippet']['topLevelComment']; s = top['snippet']
            reps = [x['snippet'] for x in it.get('replies', {}).get('comments', [])]
            out.append({'parent_id': top['id'], 'video_id': it['snippet']['videoId'], 'author': s['authorDisplayName'], 'text': s['textDisplay'],
                        'likes': s['likeCount'], 'published': s['publishedAt'], 'channel_replied': any(x.get('authorChannelId', {}).get('value') == CH for x in reps),
                        'replies': [{'author': x['authorDisplayName'], 'text': x['textDisplay']} for x in reps]})
        tok = r.get('nextPageToken')
        if not tok: return out

mode = sys.argv[1]
if mode == 'fetch':
    t = threads(); print(f'{len(t)} threads'); print('COMMENTS_JSON_START'); print(json.dumps(t, ensure_ascii=False)); print('COMMENTS_JSON_END')
elif mode == 'reply':
    todo = json.load(open(sys.argv[2])); done = {x['parent_id'] for x in threads() if x['channel_replied']}
    for r in todo:
        if r['parent_id'] in done: print('skip (already answered):', r['parent_id']); continue
        yt.comments().insert(part='snippet', body={'snippet': {'parentId': r['parent_id'], 'textOriginal': r['text']}}).execute()
        print('replied:', r['parent_id'])
