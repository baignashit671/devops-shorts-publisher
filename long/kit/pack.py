#!/usr/bin/env python3
"""Pack finished 16:9 chapter projects into REPO/long_job/ for the publish-long workflow.
usage: python3 pack.py <REPO>/long_job <chapter title 1>=<project dir 1> <chapter title 2>=<project dir 2> ...
Each project must already have run: capture.mjs cues (data/cues.json) and tools/mix.py + mix_pro.py (data/mix.wav).
Writes long_job/job.json, long_job/shared/{vendor,fonts}, long_job/chNN/ (no renders, review, vendor, fonts; mix as FLAC).
You still write long_job/metadata.json and long_job/thumbnail.jpg yourself."""
import json, os, shutil, subprocess, sys, pathlib
out = pathlib.Path(sys.argv[1]); out.mkdir(parents=True, exist_ok=True)
pairs = [a.split('=', 1) for a in sys.argv[2:]]
if len(pairs) < 3: sys.exit('pack: need at least 3 chapters (YouTube chapters need 3+)')
SKIP = {'renders', 'review', 'vendor', 'fonts', 'node_modules', '.git'}
chapters, total = [], 0.0
for i, (title, src) in enumerate(pairs, 1):
    src = pathlib.Path(src).expanduser()
    if (src / '.format').read_text().strip() != '16x9': sys.exit(f'pack: {src} is not 16:9 (run to16x9.py)')
    cues = json.load(open(src / 'data/cues.json')); dur = float(cues['duration'])
    if not (src / 'data/mix.wav').exists(): sys.exit(f'pack: {src}/data/mix.wav missing (run mix.py + mix_pro.py)')
    d = out / f'ch{i:02d}'
    if d.exists(): shutil.rmtree(d)
    shutil.copytree(src, d, ignore=lambda p, names: [n for n in names if n in SKIP or n.endswith(('.mp4', '.wav'))])
    subprocess.run(['ffmpeg', '-v', 'error', '-y', '-i', str(src / 'data/mix.wav'), '-c:a', 'flac', str(d / 'data/mix.flac')], check=True)
    chapters.append({'dir': d.name, 'title': title.strip(), 'duration': round(dur, 3)}); total += dur
    if i == 1:
        for sub in ('vendor', 'fonts'):
            if (out / 'shared' / sub).exists(): shutil.rmtree(out / 'shared' / sub)
            shutil.copytree(src / sub, out / 'shared' / sub)
job = {'fps': 24, 'res': 0.85, 'part_sec': 60, 'chapters': chapters, 'total': round(total, 2)}
old = out / 'job.json'
if old.exists():  # keep run options such as dry_run
    for k, v in json.load(open(old)).items():
        if k not in ('chapters', 'total'): job[k] = v
json.dump(job, open(old, 'w'), indent=1)
mb = sum(f.stat().st_size for f in out.rglob('*') if f.is_file()) / 1e6
print(f'pack: {len(chapters)} chapters, {total/60:.2f} min, {mb:.1f} MB in {out}')
if total < 480: print('pack: WARNING total is under 8:00, so mid-roll ads will not be available')
