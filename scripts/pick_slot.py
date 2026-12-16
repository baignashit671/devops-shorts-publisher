"""Pick the next free US-prime-time publish slot for a GitHub-made Short and write it into metadata.json.

  python scripts/pick_slot.py <pub dir> <config.json> <results dir>

Why: GitHub's scheduled crons fire hours late (6-16 h in Dec 2026), so Shorts were going public at 1-7 AM US
Eastern. Now the render can run whenever GitHub gets to it: the video is uploaded PRIVATE with YouTube's
publishAt set to a fixed US time, and YouTube flips it public exactly on time.

config.json "slots_et": US Eastern times ("HH:MM") in priority order. On a given day only the first N are used,
where N comes from the config's ramp. The run takes the EARLIEST unclaimed active slot that is at least 30 min
away (today or the next days). Claimed = "publish_at" in any results/*.json. Eastern time handles DST itself.
If nothing is free in the next 4 days the Short publishes immediately (old behaviour).
"""
import datetime as dt, glob, json, os, sys
from zoneinfo import ZoneInfo

ET = ZoneInfo('America/New_York')
pub, cfg_path, res_dir = sys.argv[1:4]
meta_path = os.path.join(pub, 'metadata.json')
m = json.load(open(meta_path, encoding='utf-8'))
cfg = json.load(open(cfg_path))
slots = cfg.get('slots_et') or []
if m.get('privacy') != 'public' or not slots:
    print('no scheduling (privacy', m.get('privacy'), ')'); raise SystemExit

claimed = set()
for f in glob.glob(os.path.join(res_dir, '*.json')):
    try:
        a = json.load(open(f)).get('publish_at')
        if a: claimed.add(a)
    except Exception:
        pass

def allowed(day):
    n = len(slots)
    if 'ramp' in cfg and 'start' in cfg:
        days, n = (day - dt.date.fromisoformat(cfg['start'])).days, 0
        for d, k in cfg['ramp']:
            if days >= d: n = k
    return min(n, len(slots))

now = dt.datetime.now(dt.timezone.utc)
earliest = now + dt.timedelta(minutes=30)
today_et = now.astimezone(ET).date()
pick = None
for i in range(4):
    day = today_et + dt.timedelta(days=i)
    for hm in sorted(slots[:max(allowed(day), 1)]):
        h, mi = map(int, hm.split(':'))
        t = dt.datetime(day.year, day.month, day.day, h, mi, tzinfo=ET).astimezone(dt.timezone.utc)
        key = t.strftime('%Y-%m-%dT%H:%M:%SZ')
        if t >= earliest and key not in claimed:
            pick = (key, t); break
    if pick: break

if pick:
    m['publish_at'] = pick[0]
    print('scheduled for', pick[0], '=', pick[1].astimezone(ET).strftime('%a %b %d %I:%M %p ET'))
else:
    print('no free slot in 4 days -> publish now')
json.dump(m, open(meta_path, 'w', encoding='utf-8'), indent=1, ensure_ascii=False)
