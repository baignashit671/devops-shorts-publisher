"""Pacing lint for a faceless-shorts project (rules from kit/CRAFT.md).
  node tools/capture.mjs check > check.txt  &&  python3 REPO/kit/lint.py <project> check.txt
Fails (exit 1) on: a shot longer than 3.0 s, more than 2.5 s with no new shot or sound cue, the first caption starting
after 0.1 s, duration outside 18-40 s, narration faster than 3.3 words/s. Warns on push-in budget (shot notes).
"""
import json, re, sys
from pathlib import Path

P, chk = Path(sys.argv[1]), Path(sys.argv[2]).read_text()
dur = float(re.search(r'duration ([\d.]+) s', chk).group(1))
shots = [(m.group(1), float(m.group(2)), float(m.group(3)), m.group(4)) for m in re.finditer(r'^(\S+)\s+([\d.]+) → \s*([\d.]+)\s+\([\d.]+ s\)\s*(.*)$', chk, re.M)]
caps = [float(m.group(1)) for m in re.finditer(r'^\s+([\d.]+)[–-]', chk.split('captions:')[1], re.M)] if 'captions:' in chk else []
cues = sorted(c['t'] for c in json.loads((P / 'data/cues.json').read_text())['cues'])
lines = json.loads((P / 'data/lines.json').read_text())['lines']
errs, warns = [], []
for sid, a, b, note in shots:
    if b - a > 3.0: errs.append(f'{sid} lasts {b - a:.2f} s (> 3.0 s): split it with a cut-in on a word')
events = sorted(set([0.0] + [s[1] for s in shots] + cues + [dur]))
for a, b in zip(events, events[1:]):
    if b - a > 2.5: errs.append(f'{a:.2f}-{b:.2f} s: {b - a:.2f} s with no new shot or cue')
if not caps or caps[0] > 0.1: errs.append(f'first caption starts at {caps[0] if caps else "never"} s: it must be on screen from frame 1')
if not 18 <= dur <= 40: errs.append(f'duration {dur:.1f} s (want 18-40, ideally 20-30)')
words = sum(len(l['text'].split()) for l in lines); speech = sum(l['end'] - l['start'] for l in lines)
if speech and words / speech > 3.3: errs.append(f'{words / speech:.2f} words/s: too fast to follow (max 3.3)')
push = [bool(re.search(r'push|dolly in|zoom in', n, re.I)) for *_, n in shots]
if shots and sum(push) > len(shots) / 3 + 0.5: warns.append(f'{sum(push)}/{len(shots)} shots are push-ins (budget: 1/3)')
for i in range(len(push) - 2):
    if all(push[i:i + 3]): warns.append(f'three push-ins in a row from {shots[i][0]}')
print(f'{len(shots)} shots, avg {dur / max(1, len(shots)):.2f} s, {len(cues)} cues, {words} words in {dur:.1f} s')
for w in warns: print('WARN', w)
for e in errs: print('FAIL', e)
print('LINT OK' if not errs else 'LINT FAILED'); sys.exit(1 if errs else 0)
