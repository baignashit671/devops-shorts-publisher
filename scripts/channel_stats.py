"""Snapshot the channel's public numbers so each daily Claude run can learn what works.
  python scripts/channel_stats.py   (run from the repo root; env YT_CLIENT_ID, YT_CLIENT_SECRET, YT_REFRESH_TOKEN)
Writes stats/latest.json: channel subscribers/views + every published Short (from results/*.json) with
views, likes, comments, hours since upload, views per hour, and the style/topic from _published.md.
Also "long_videos": every published long video (from results/long/*.json + long/_published.md) with the same
numbers, plus average view duration / % watched / watch minutes from YouTube Analytics when the token allows it.
Long videos are kept in their own list so the Shorts ranking in "videos" is unchanged.
"""
import datetime, glob, json, os, re
from google.oauth2.credentials import Credentials
from googleapiclient.discovery import build

creds = Credentials(None, refresh_token=os.environ['YT_REFRESH_TOKEN'], token_uri='https://oauth2.googleapis.com/token',
                    client_id=os.environ['YT_CLIENT_ID'], client_secret=os.environ['YT_CLIENT_SECRET'])
yt = build('youtube', 'v3', credentials=creds, cache_discovery=False)

log = {}
for line in open('_published.md', encoding='utf-8'):
    m = re.match(r'- (\S+) \| (.*?) \| (.*?) \| (.*?) \| (\S+)', line.strip())
    if m: log[m.group(5).split('v=')[-1]] = {'date': m.group(1), 'topic': m.group(2), 'style': m.group(3)}

ids = []
for f in sorted(glob.glob('results/*.json')):
    r = json.load(open(f)); vid = (r.get('url') or '').split('v=')[-1]
    if vid and r.get('privacy', 'public') == 'public' and vid not in ids: ids.append(vid)
for vid in log:
    if vid not in ids: ids.append(vid)

now = datetime.datetime.now(datetime.timezone.utc); videos = []
for i in range(0, len(ids), 50):
    for it in yt.videos().list(part='snippet,statistics,contentDetails', id=','.join(ids[i:i + 50])).execute().get('items', []):
        s, sn = it['statistics'], it['snippet']
        pub = datetime.datetime.fromisoformat(sn['publishedAt'].replace('Z', '+00:00')); hrs = max(1, (now - pub).total_seconds() / 3600)
        v = int(s.get('viewCount', 0))
        videos.append({'id': it['id'], 'url': f"https://www.youtube.com/watch?v={it['id']}", 'title': sn['title'], 'published': sn['publishedAt'],
                       'duration': it['contentDetails']['duration'], 'category_id': sn.get('categoryId'),
                       'views': v, 'likes': int(s.get('likeCount', 0)), 'comments': int(s.get('commentCount', 0)),
                       'hours_live': round(hrs, 1), 'views_per_hour': round(v / hrs, 1), **log.get(it['id'], {})})
videos.sort(key=lambda x: x['published'], reverse=True)

# ---- long videos (separate list) ----
long_log = {}
if os.path.exists('long/_published.md'):
    for line in open('long/_published.md', encoding='utf-8'):
        m = re.match(r'- (\S+) \| (.*?) \| (.*?) \| (.*?) \| (\S+)', line.strip())
        if m: long_log[m.group(5).split('v=')[-1]] = {'date': m.group(1), 'topic': m.group(2)}
long_ids = []
for f in sorted(glob.glob('results/long/*.json')):
    try: r = json.load(open(f))
    except Exception: continue
    vid = (r.get('url') or '').split('v=')[-1]
    if vid and not r.get('dry_run') and vid not in long_ids: long_ids.append(vid)
for vid in long_log:
    if vid not in long_ids: long_ids.append(vid)
long_videos = []
for i in range(0, len(long_ids), 50):
    for it in yt.videos().list(part='snippet,statistics,contentDetails,status', id=','.join(long_ids[i:i + 50])).execute().get('items', []):
        s, sn = it['statistics'], it['snippet']
        pub = datetime.datetime.fromisoformat(sn['publishedAt'].replace('Z', '+00:00')); hrs = max(1, (now - pub).total_seconds() / 3600)
        v = int(s.get('viewCount', 0))
        long_videos.append({'id': it['id'], 'url': f"https://www.youtube.com/watch?v={it['id']}", 'title': sn['title'], 'published': sn['publishedAt'],
                            'privacy': it.get('status', {}).get('privacyStatus'), 'duration': it['contentDetails']['duration'],
                            'views': v, 'likes': int(s.get('likeCount', 0)), 'comments': int(s.get('commentCount', 0)),
                            'hours_live': round(hrs, 1), 'views_per_hour': round(v / hrs, 1), **long_log.get(it['id'], {})})
long_videos.sort(key=lambda x: x['published'], reverse=True)
analytics_note = 'ok'
if long_videos:
    try:  # needs the yt-analytics.readonly scope on the token; skipped quietly if missing
        ya = build('youtubeAnalytics', 'v2', credentials=creds, cache_discovery=False)
        start = min(x['published'][:10] for x in long_videos)
        rep = ya.reports().query(ids='channel==MINE', startDate=start, endDate=now.strftime('%Y-%m-%d'), dimensions='video',
                                 metrics='views,estimatedMinutesWatched,averageViewDuration,averageViewPercentage,subscribersGained',
                                 filters='video==' + ','.join(x['id'] for x in long_videos)).execute()
        cols = [c['name'] for c in rep.get('columnHeaders', [])]
        by = {row[0]: dict(zip(cols, row)) for row in rep.get('rows', [])}
        for x in long_videos:
            a = by.get(x['id'])
            if a: x.update({'watch_minutes': a.get('estimatedMinutesWatched'), 'avg_view_sec': a.get('averageViewDuration'),
                            'avg_view_pct': round(a.get('averageViewPercentage') or 0, 1), 'subs_gained': a.get('subscribersGained')})
        # audience retention curve (share of viewers still watching at 0%, 10%, ... 100% of the video)
        for x in long_videos:
            try:
                rr = ya.reports().query(ids='channel==MINE', startDate=start, endDate=now.strftime('%Y-%m-%d'),
                                        dimensions='elapsedVideoTimeRatio', metrics='audienceWatchRatio',
                                        filters='video==' + x['id']).execute().get('rows', [])
                curve = {round(r[0], 2): r[1] for r in rr}
                x['retention'] = {f"{int(k*100)}%": round(curve[min(curve, key=lambda c: abs(c - k))] * 100) for k in [i / 10 for i in range(11)]} if curve else None
            except Exception:
                x['retention'] = None
    except Exception as e:
        analytics_note = 'analytics unavailable: ' + str(e)[:160]
        print(analytics_note)
ch = yt.channels().list(part='statistics', mine=True).execute()['items'][0]['statistics']
out = {'updated': now.strftime('%Y-%m-%dT%H:%MZ'), 'channel': {k: int(v) for k, v in ch.items() if str(v).isdigit()}, 'videos': videos,
       'long_videos': long_videos, 'long_analytics': analytics_note}
os.makedirs('stats', exist_ok=True); json.dump(out, open('stats/latest.json', 'w'), indent=1)
print(json.dumps(out['channel']), len(videos), 'videos,', len(long_videos), 'long videos')
