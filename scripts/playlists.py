"""Topic playlists for the science Shorts (US SEO: playlists rank in search, and viewers binge a series).
  python scripts/playlists.py add <video_id> <playlist key>   # one new Short (publish workflow)
  python scripts/playlists.py backfill [--dry-run]           # every published science Short (manual workflow)
Playlists are found by title on the channel and created (public) the first time they are needed.
Adding is idempotent: a video already in its playlist is skipped. Stops cleanly on quotaExceeded (re-run later).
Env: YT_CLIENT_ID, YT_CLIENT_SECRET, YT_REFRESH_TOKEN (scope youtube.force-ssl).
"""
import glob, json, os, re, sys

PLAYLISTS = {
    'space': ('Space Facts: What Happens in Space?',
              'What happens to your body in space, black holes, the Moon, NASA astronauts and more. Short, true and '
              'surprising space facts explained in under 30 seconds. A new science Short every day.'),
    'body': ('Human Body Facts: What Happens If...?',
             'Weird and surprising facts about the human body: sleep, sneezing, your stomach, knuckles, swallowing gum '
             'and more. Real science explained in under 30 seconds. A new science Short every day.'),
    'survival': ('What If? Survival Science',
                 'Could you survive it? Lightning, avalanches, quicksand, lava, falling out of a plane and other '
                 '"what would happen if" survival questions, answered with real science in under 30 seconds.'),
    'nature': ('Animals & Nature: Wild Science Facts',
               'Bears, alligators, rattlesnakes, whales, the deep ocean and planet Earth: wild animal and nature facts '
               'explained with real science in under 30 seconds. A new science Short every day.'),
    'engineering': ('Engineering Marvels & History Facts',
                    'Hoover Dam, the deepest hole in the world, GPS, undersea internet cables and other engineering '
                    'marvels and history facts, explained in under 30 seconds. A new science Short every day.'),
}

# Ordered: the first matching rule wins.
RULES = [
    ('space', r'\bspace|nasa|astronaut|black hole|moon|solar|mars|planet|galaxy|spacesuit|orbit|asteroid|\bsun\b|zero g'),
    ('engineering', r'\bdam\b|deepest hole|borehole|gps|cable|bridge|tunnel|skyscraper|engineer|history|ancient|titanic|pyramid|satellite'),
    ('nature', r'bear|alligator|crocodile|snake|rattlesnake|shark|whale|animal|spider|wolf|ocean|trench|deep sea|volcano|earthquake|tornado|hurricane|earth stopped'),
    ('body', r'body|sleep|sneeze|stomach|knuckle|gum|brain|heart|blood|tongue|eye|bone|hiccup|tryptophan|taller|skin|muscle'),
    ('survival', r'surviv|what if|fell|fall|lightning|avalanche|quicksand|lava|ice|plane|fire|water|stranded|buried'),
]


def classify(text):
    t = text.lower()
    for key, rx in RULES:
        if re.search(rx, t):
            return key
    return 'survival'


def yt():
    from google.oauth2.credentials import Credentials
    from googleapiclient.discovery import build
    c = Credentials(None, refresh_token=os.environ['YT_REFRESH_TOKEN'], token_uri='https://oauth2.googleapis.com/token',
                    client_id=os.environ['YT_CLIENT_ID'], client_secret=os.environ['YT_CLIENT_SECRET'])
    return build('youtube', 'v3', credentials=c, cache_discovery=False)


def playlist_ids(api, create=True):
    have, tok = {}, None
    while True:
        r = api.playlists().list(part='snippet', mine=True, maxResults=50, pageToken=tok).execute()
        for it in r.get('items', []):
            have[it['snippet']['title']] = it['id']
        tok = r.get('nextPageToken')
        if not tok:
            break
    ids = {}
    for key, (title, desc) in PLAYLISTS.items():
        if title in have:
            ids[key] = have[title]
        elif create:
            r = api.playlists().insert(part='snippet,status', body={
                'snippet': {'title': title, 'description': desc, 'defaultLanguage': 'en-US'},
                'status': {'privacyStatus': 'public'}}).execute()
            ids[key] = r['id']; print('created playlist', title, r['id'])
    return ids


def items(api, pid):
    out, tok = set(), None
    while True:
        r = api.playlistItems().list(part='contentDetails', playlistId=pid, maxResults=50, pageToken=tok).execute()
        out |= {i['contentDetails']['videoId'] for i in r.get('items', [])}
        tok = r.get('nextPageToken')
        if not tok:
            return out


def add(api, pid, vid, present=None):
    if present is None:
        present = items(api, pid)
    if vid in present:
        print(vid, 'already in', pid); return False
    api.playlistItems().insert(part='snippet', body={'snippet': {
        'playlistId': pid, 'position': 0, 'resourceId': {'kind': 'youtube#video', 'videoId': vid}}}).execute()
    present.add(vid); print('added', vid, '->', pid); return True


def science_videos():
    """(video_id, text) for every public science Short: _published.md lines that are not interview/tech."""
    tech = re.compile(r'\b(aws|github|kubernetes|docker|devops|framework|knight capital|deploy|s3|server|interview)\b', re.I)
    out = []
    for line in open('_published.md', encoding='utf-8'):
        mm = re.match(r'- (\S+) \| (.*?) \| (.*?) \| (.*?) \| \S+v=(\S+)', line.strip())
        if not mm or mm.group(3) == 'interview' or tech.search(mm.group(2) + ' ' + mm.group(4)):
            continue
        out.append((mm.group(5), mm.group(2) + ' ' + mm.group(4)))
    return out


def main():
    from googleapiclient.errors import HttpError
    cmd = sys.argv[1]
    api = yt()
    try:
        if cmd == 'add':
            vid, key = sys.argv[2], sys.argv[3]
            add(api, playlist_ids(api)[key], vid)
        elif cmd == 'backfill':
            vids = science_videos()
            plan = [(v, classify(t)) for v, t in vids]
            for v, k in plan:
                print(k.ljust(12), v)
            if '--dry-run' in sys.argv:
                return
            ids = playlist_ids(api); cache = {}
            for v, k in reversed(plan):  # oldest first, so the newest ends up on top (position 0)
                cache.setdefault(k, items(api, ids[k]))
                add(api, ids[k], v, cache[k])
    except HttpError as e:
        if 'quota' in str(e).lower():
            print('::warning::YouTube API quota used up for today; run again tomorrow (adding is idempotent).'); return
        raise


if __name__ == '__main__':
    main()
